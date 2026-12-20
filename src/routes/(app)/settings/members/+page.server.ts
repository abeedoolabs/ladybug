/**
 * Organisation members, for org admins.
 *
 * Users and invitations are not partitioned by organisation, and an ORG_ADMIN holds no
 * user permissions, so these reads and writes run as the system — narrowed by hand to
 * the caller's active organisation. Every action re-checks three things itself:
 *   1. the caller is an org admin (requireOrgAdmin), in
 *   2. an organisation they belong to (activeOrgId comes from verified membership), and
 *   3. the target user or invitation belongs to that same organisation.
 * Roles granted are limited to ORG_ROLES: an org admin can never mint a platform ADMIN.
 *
 * Why not AuthService.createInvitation's own narrowing: it only lets an inviter grant
 * roles they personally hold, so an ORG_ADMIN could not invite a MEMBER or VIEWER. The
 * rule here is the one this app wants instead: org admins hand out org roles in their org.
 */
import type { Actions, PageServerLoad } from './$types';
import { error, fail } from '@sveltejs/kit';
import { AuthService, InvitationService, OrgService, UserService, systemAuth } from '@generated/datalayer/services';
import { deliverInvitation, invitationDeliveryMessage } from '@core/invitations/index';
import { ORG_ROLES, ROLE_LABELS, activeOrgId, errorMessage, requireOrgAdmin, type OrgRole } from '$lib/server/portal';

const isOrgRole = (r: string): r is OrgRole => (ORG_ROLES as readonly string[]).includes(r);

function orgOf(locals: App.Locals) {
  const orgId = activeOrgId(locals);
  if (!orgId) throw error(400, 'You are not in an organisation.');
  return orgId;
}

async function membersOf(orgId: string) {
  // UserService has no listAll(); page through list() at its 200-row ceiling.
  const svc = new UserService(systemAuth());
  const users: any[] = [];
  for (let page = 1; page <= 50; page++) {
    const r: any = await svc.list({ orgIds: [orgId], limit: 200, page });
    users.push(...r.items);
    if (r.items.length < 200) break;
  }
  return users.filter((u) => (u.orgIds ?? []).map(String).includes(orgId));
}

/** A user in the caller's org, or 404 — never a user from elsewhere. */
async function memberInOrg(orgId: string, userId: string) {
  const user: any = await new UserService(systemAuth()).get(userId).catch(() => null);
  if (!user || !(user.orgIds ?? []).map(String).includes(orgId)) throw error(404, 'Member not found');
  return user;
}

export const load: PageServerLoad = async ({ locals }) => {
  requireOrgAdmin(locals);
  const orgId = orgOf(locals);

  const [members, invites] = await Promise.all([
    membersOf(orgId),
    new InvitationService(systemAuth()).listAll({}).then((r) => r.items).catch(() => [])
  ]);

  const now = Date.now();
  return {
    me: locals.auth.principal!.id,
    roleOptions: ORG_ROLES.map((r) => ({ key: r, label: ROLE_LABELS[r] })),
    members: members
      .map((u) => ({
        id: String(u.id),
        name: (u.displayName as string) || '',
        email: u.email as string,
        roles: (u.roles ?? []) as string[],
        active: u.isActive !== false,
        lastLoginAt: (u.lastLoginAt as string) ?? null
      }))
      .sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email)),
    invites: (invites as any[])
      .filter(
        (i) =>
          (i.tenantIds ?? []).map(String).includes(orgId) &&
          !i.acceptedAt &&
          !i.revokedAt &&
          new Date(i.expiresAt).getTime() > now
      )
      .map((i) => ({ id: String(i.id), email: i.email as string, roles: (i.roles ?? []) as string[], expiresAt: i.expiresAt as string }))
  };
};

export const actions: Actions = {
  invite: async ({ locals, request, url }) => {
    const auth = requireOrgAdmin(locals);
    const orgId = orgOf(locals);
    const form = await request.formData();
    const email = String(form.get('email') ?? '').trim();
    const role = String(form.get('role') ?? 'MEMBER');
    const echo = { inviteEmail: email, inviteRole: role };

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, { ...echo, error: 'Enter a valid email address.' });
    if (!isOrgRole(role)) return fail(400, { ...echo, error: 'Pick a role.' });

    let token: string;
    let expiresAt: string | Date;
    try {
      const result = await new AuthService().createInvitation({
        email,
        roles: [role],
        tenantIds: [orgId],
        invitedBy: auth.userId,
        // 'platform' skips the service's own narrowing; the equivalent rule for this
        // app (org roles only, own org only) was enforced above. See the file header.
        inviter: 'platform'
      });
      token = result.token;
      expiresAt = result.invitation?.expiresAt;
    } catch (err: any) {
      if (err?.message === 'USER_EXISTS') {
        return fail(400, {
          ...echo,
          error: 'An account already exists for that address. A platform admin can add it to this organisation.'
        });
      }
      return fail(400, { ...echo, error: errorMessage(err, 'Could not create the invitation.') });
    }

    const [org, me] = await Promise.all([
      new OrgService(auth).get(orgId).catch(() => null),
      new UserService(systemAuth()).get(auth.userId!).catch(() => null)
    ]);
    const delivery = await deliverInvitation({
      token,
      email,
      expiresAt,
      requestOrigin: url.origin,
      siteName: 'Ladybug',
      orgName: (org as any)?.name,
      inviterName: (me as any)?.displayName || (me as any)?.email
    });
    return { invited: { email, link: delivery.link, outcome: delivery.outcome, message: invitationDeliveryMessage(email, delivery) } };
  },

  revokeInvite: async ({ locals, request }) => {
    requireOrgAdmin(locals);
    const orgId = orgOf(locals);
    const id = String((await request.formData()).get('id') ?? '');
    const svc = new InvitationService(systemAuth());
    const invite: any = await svc.get(id).catch(() => null);
    if (!invite || !(invite.tenantIds ?? []).map(String).includes(orgId)) throw error(404, 'Invitation not found');
    await svc.update(id, { revokedAt: new Date().toISOString() });
    return { revoked: true };
  },

  setRole: async ({ locals, request }) => {
    const auth = requireOrgAdmin(locals);
    const orgId = orgOf(locals);
    const form = await request.formData();
    const userId = String(form.get('userId') ?? '');
    const role = String(form.get('role') ?? '');
    if (!isOrgRole(role)) return fail(400, { error: 'Pick a role.' });
    if (userId === auth.userId) return fail(400, { error: 'You cannot change your own role.' });

    const user = await memberInOrg(orgId, userId);
    const current: string[] = user.roles ?? [];
    // A platform admin is managed in /admin, not by an organisation.
    if (current.includes('ADMIN')) return fail(403, { error: 'Platform admins are managed in the admin panel.' });

    // Roles are one flat list per user (not per organisation), so this replaces the org
    // role and keeps anything else the account holds.
    const roles = [...current.filter((r) => !isOrgRole(r)), role];
    await new UserService(systemAuth()).update(userId, { roles });
    return { roleChanged: true };
  },

  remove: async ({ locals, request }) => {
    const auth = requireOrgAdmin(locals);
    const orgId = orgOf(locals);
    const userId = String((await request.formData()).get('userId') ?? '');
    if (userId === auth.userId) return fail(400, { error: 'You cannot remove yourself.' });

    const user = await memberInOrg(orgId, userId);
    if ((user.roles ?? []).includes('ADMIN')) return fail(403, { error: 'Platform admins are managed in the admin panel.' });

    const orgIds = (user.orgIds ?? []).map(String).filter((id: string) => id !== orgId);
    await new UserService(systemAuth()).update(userId, { orgIds });
    return { removed: true };
  }
};

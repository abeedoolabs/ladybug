import type { PageServerLoad, Actions } from './$types';
import { fromLocals } from '@core/auth/guard';
import { isPlatformAdmin } from '@core/auth/route-guards';
import { deliverInvitation, invitationDeliveryMessage } from '@core/invitations/index';
import { fail } from '@sveltejs/kit';
import { UserService, RoleService, AuthService, InvitationService, OrgService } from '@generated/datalayer/services';

export const load: PageServerLoad = async ({ locals, url }) => {
  try {
    const auth = fromLocals(locals);

    const search = url.searchParams.get('search') || '';
    const role = url.searchParams.get('role') || '';

    const criteria: Record<string, any> = { limit: 50 };
    if (search) criteria.q = search;
    if (role) criteria.roles = [role];

    const [usersResult, rolesResult, invitesResult, tenantsResult] = await Promise.all([
      new UserService(auth).list(criteria),
      new RoleService(auth).list({}),
      // Pending invitations, shown alongside real accounts. An invited colleague is
      // someone the admin has already acted on, and a Users page that omits them makes
      // the same person look un-invited — so they get re-invited, or chased.
      new InvitationService(auth).list({ limit: 50 }).catch(() => ({ items: [] })),
      // Organisations for the invite picker. 200 is the criteria schema's
      // ceiling, and `truncated` is surfaced rather than swallowed: a picker listing the
      // first 200 of more looks like the whole set, which is the mistake this flag exists
      // to prevent.
      new OrgService(auth).list({ limit: 200 }).catch(() => ({ items: [], truncated: false }))
    ]);

    // Only ones still outstanding. Accepted invitations are represented by the real
    // account they produced, so showing both would double-count the person.
    const pending = (invitesResult.items || []).filter(
      (i: any) => !i.acceptedAt && !i.revokedAt && new Date(i.expiresAt) > new Date()
    );

    return {
      users: usersResult.items || [],
      roles: rolesResult.items || [],
      pendingInvitations: pending,
      tenants: tenantsResult.items || [],
      tenantsTruncated: !!tenantsResult.truncated,
      filters: { search, role }
    };
  } catch (err: any) {
    return {
      users: [],
      roles: [],
      pendingInvitations: [],
      tenants: [],
      tenantsTruncated: false,
      filters: { search: '', role: '' },
      error: err.message || 'Failed to load users.'
    };
  }
};

export const actions: Actions = {
  inviteUser: async ({ request, locals, url }) => {
    // Same reasoning as createUser below: a POST runs the action before any load, so the
    // (admin) layout guard never sees it. An unguarded invite action is an anonymous
    // route to a pre-authorised account.
    //
    // Deliberately the ADMIN ROLE and not isPlatformAdmin(), unlike backup, the roles
    // editor and the deployment panes. Inviting a colleague into the organisation you
    // administer is a tenant admin's job, and requiring platform authority here would
    // break the main thing tenant-scoped roles exist for.
    //
    // What an org admin may GRANT is constrained instead, one layer down: the inviter is
    // passed to createInvitation, which refuses a role the inviter does not hold or a
    // tenant they do not belong to. A narrowing of the payload, not a different gate.
    const auth = fromLocals(locals);
    if (!(auth?.roles ?? []).includes('ADMIN')) {
      return fail(403, { error: 'Inviting users requires the ADMIN role.' });
    }

    const form = await request.formData();
    const email = String(form.get('email') || '').trim();

    // getAll, because the form posts one value per checked role. `get` would take the
    // first and discard the rest, which is the defect this pair of forms is fixing.
    const roles = form.getAll('roles').map((r) => String(r).trim()).filter(Boolean);
    // Nothing checked means a standard account, not an account with no roles: a user with
    // an empty role array resolves no permissions at all and can do nothing once in.
    const tenantIds = form.getAll('tenantIds').map((t) => String(t).trim()).filter(Boolean);

    if (!email) return fail(400, { error: 'Email is required.' });

    let token: string;
    // The record's own expiry, so the mail's "expires on" sentence cannot drift from it.
    let expiresAt: string | Date;
    try {
      const result = await new AuthService().createInvitation({
        email,
        roles: roles.length ? roles : ['USER'],
        tenantIds,
        invitedBy: auth?.userId,
        // The inviter, so the service can refuse grants this principal may not confer.
        // Not 'platform': this action runs for a signed-in administrator, and an admin of
        // one organisation must not be able to hand-post roles=ADMIN and have the invitee
        // redeem into admin of every organisation. See narrowInvitationGrants().
        inviter: auth
      });
      token = result.token;
      expiresAt = result.invitation?.expiresAt;
    } catch (e: any) {
      if (e?.message === 'USER_EXISTS') {
        return fail(400, { error: 'An account already exists for that address.' });
      }
      // Named rather than shown raw: the service reports WHICH grants it refused, and an
      // admin who ticked a box they may not grant needs to know which one.
      if (e?.message?.startsWith('CANNOT_GRANT_ROLES:')) {
        return fail(403, {
          error: 'You cannot grant a role you do not hold yourself: ' +
            e.message.slice('CANNOT_GRANT_ROLES:'.length) + '.'
        });
      }
      if (e?.message?.startsWith('CANNOT_GRANT_TENANTS:')) {
        return fail(403, { error: 'You can only invite into organisations you belong to.' });
      }
      if (e?.message === 'INVITER_TENANCY_UNKNOWN') {
        return fail(500, {
          error: 'Your account carries no membership information, so this invitation cannot be scoped.'
        });
      }

      return fail(500, { error: e?.message || 'Could not create the invitation.' });
    }

    // Everything from here on is the same job on every invite surface — build the accept
    // link, attempt delivery, report what happened without ever losing the link — so it
    // lives in the data layer beside the mailer rather than being written once per page.
    // An app with its own organisation-admin invite page imports the same function; it
    // used to copy these twenty lines, and could not fix them here, because this file is
    // regenerated.
    //
    // The link is returned however delivery went: the invitation exists from this point,
    // and email is a separate failable step that must never undo it. An admin who sees
    // "failed" and clicks again would otherwise hit "an account already exists".
    // The Organisation's NAME, for the opening line of the mail. The invitation
    // itself carries ids, and "you have been invited to join 6af79af5a40ba334a5700e3e"
    // is worse than a message that names nothing at all.
    //
    // Best effort on purpose: a lookup that fails drops the clause, never the invitation.
    // Naming it is a courtesy; delivering the link is the job.
    let orgName: string | undefined;
    if (tenantIds.length) {
      try {
        const t: any = await new OrgService(auth).getById(tenantIds[0]);
        const named = t?.name;
        if (named) orgName = String(named);
      } catch {
        // Unreadable or deleted between the form and here.
      }
    }

    const delivery = await deliverInvitation({
      email,
      token,
      expiresAt,
      orgName,
      // Required, and the reason this cannot move into AuthService: the link prefers the
      // declared ORIGIN and falls back to this request, which is safe only because
      // reaching here means being the authenticated admin who is creating the invitation.
      requestOrigin: url.origin
    });

    return {
      success: true,
      ...delivery,
      // `emailed` and `inviteLink` are the pre-`outcome` shape, kept deliberately. This
      // page is TWO files with independent preservation — an app that edited
      // +page.svelte keeps its copy while +page.server.ts regenerates — so a page reading
      // `result.data.inviteLink` against a payload that only had `link` would show a
      // permanently amber alert with no link in it, and say nothing about why.
      emailed: delivery.outcome === 'sent',
      inviteLink: delivery.link,
      message: invitationDeliveryMessage(email, delivery)
    };
  },

  revokeInvitation: async ({ request, locals }) => {
    const auth = fromLocals(locals);
    if (!(auth?.roles ?? []).includes('ADMIN')) {
      return fail(403, { error: 'Revoking invitations requires the ADMIN role.' });
    }
    const form = await request.formData();
    const id = String(form.get('id') || '');
    if (!id) return fail(400, { error: 'Missing invitation id.' });
    try {
      // Revoked rather than deleted: the row is the record that someone was invited and
      // by whom, which is worth keeping after the link is dead.
      await new InvitationService(auth).update(id, { revokedAt: new Date().toISOString() });
      return { success: true, message: 'Invitation revoked.' };
    } catch (e: any) {
      return fail(500, { error: e?.message || 'Could not revoke the invitation.' });
    }
  },

  createUser: async ({ request, locals }) => {
    // Guarded here, not by the layout. A POST runs the action before any load function,
    // so (admin)/+layout.server.ts never refuses it — and this action takes no auth and
    // calls AuthService with none, so nothing downstream enforces either. Unguarded, an
    // anonymous POST to /admin/users?/createUser creates an account, bypassing whatever
    // registration policy the app has.
    const auth = fromLocals(locals);
    if (!(auth?.roles ?? []).includes('ADMIN')) {
      return fail(403, { error: 'Creating users requires the ADMIN role.' });
    }

    const form = await request.formData();
    const email = form.get('email') as string;
    const password = form.get('password') as string;
    const name = form.get('name') as string;

    // Narrowed to the acting admin's OWN memberships, not taken from the post.
    //
    // inviteUser gets this one layer down: createInvitation is handed the inviter and
    // refuses a tenant they do not belong to (CANNOT_GRANT_TENANTS above). register() has
    // no inviter to narrow against, so it happens here — otherwise an admin of one
    // Organisation could hand-post another and place an account inside it.
    const posted = form.getAll('tenantIds').map((t) => String(t).trim()).filter(Boolean);
    const mine = ((auth?.principal as any)?.tenants ?? []).map(String);
    const tenantIds = isPlatformAdmin(locals) ? posted : posted.filter((t) => mine.includes(t));

    if (!email || !password) return fail(400, { error: 'Email and password are required.' });

    // Refused, not defaulted. An account with no Organisation is refused by every
    // partitioned entity, so creating one silently hands the operator an account that can
    // read nothing and says nothing about why. The datalayer run warns about this too.
    if (!tenantIds.length) {
      return fail(400, { error: 'Choose at least one organisation for this account.' });
    }

    try {
      await new AuthService().register({ email, password, name, tenantIds });
      return { success: true };
    } catch (err: any) {
      return fail(400, { error: err.message || 'Failed to create user.' });
    }
  },

  updateUser: async ({ request, locals }) => {
    // Deliberately NOT guarded on the literal ADMIN role, unlike the three actions above.
    // Those call AuthService with no principal, so nothing downstream enforces anything.
    // This one passes `auth` to UserService.update(), which requires `user:edit:all` —
    // a permission the builtin USER role does not hold. Adding an ADMIN check here would
    // NARROW that: an app granting `user:edit:all` to a custom role is meant to be able
    // to use this page, which is the same reasoning as canAdminister().
    const auth = fromLocals(locals);
    const form = await request.formData();
    const userId = form.get('userId') as string;
    const displayName = form.get('displayName') as string;
    // One value per checked box. The form always renders the group, so an empty result
    // means "no roles" deliberately rather than "field absent" — which is why the
    // self-lockout check below is needed and was not before.
    const roles = form.getAll('roles').map((r) => String(r).trim()).filter(Boolean);
    const isActive = form.has('isActive');

    // Taking ADMIN off your own account logs you out of this page, and if you are the
    // only administrator there is no way back in short of the database. Unchecking every
    // box was not expressible while this was a single select, so the risk arrives with
    // the fix. Someone ELSE's ADMIN is fair game — that is a legitimate thing to do.
    if (
      userId && userId === auth?.userId &&
      (auth?.roles ?? []).includes('ADMIN') && !roles.includes('ADMIN')
    ) {
      return fail(400, {
        error: 'You cannot remove your own ADMIN role. Ask another administrator to do it.'
      });
    }

    const update: Record<string, any> = {};
    if (displayName) update.displayName = displayName;
    // Flat, and therefore global — "these roles in every tenant". To scope them, write
    // `{ [tenantId]: roles }` instead, but only once hooks.server.ts resolves an
    // active tenant: without one, resolveRoles() matches nothing and the account ends up
    // with no roles at all. Same seam as AuthService.acceptInvitation; see
    // docs/datalayer/access-control.md, "Tenant-scoped roles".
    update.roles = roles;
    update.isActive = isActive;

    try {
      await new UserService(auth).update(userId, update);
      return { success: true };
    } catch (err: any) {
      return fail(400, { error: err.message || 'Failed to update user.' });
    }
  }
};

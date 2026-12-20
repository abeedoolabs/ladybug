// Generated ONCE by `radish create app`, then yours.
// Regeneration preserves this file — your edits are safe here.
//
// The portal shell. Guards the PAGES under (app); every form action still guards itself,
// because SvelteKit runs actions before any load.
import type { LayoutServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { loginUrlFor } from '@core/auth/route-guards';
import { fromLocals } from '@core/auth/guard';
import { OrgService, ProjectService, UserService, systemAuth } from '@generated/datalayer/services';
import { activeOrgId, canAdmin, canWrite, memberOrgIds, rolesOf, ROLE_LABELS } from '$lib/server/portal';

export const load: LayoutServerLoad = async ({ locals, url }) => {
  const auth = fromLocals(locals);
  if (auth.principalType !== 'user') {
    throw redirect(302, loginUrlFor(url));
  }

  const userId = locals.auth.principal!.id;
  const [orgs, projects, me] = await Promise.all([
    // Org is scoped to `_id ∈ user.orgIds`, so this lists exactly the caller's orgs.
    new OrgService(auth).listAll({}).then((r) => r.items).catch(() => []),
    new ProjectService(auth).listAll({}).then((r) => r.items).catch(() => []),
    // The caller's own name and address. Members hold no user permissions, so this is
    // read as the system — for the signed-in user's own record and nothing else.
    new UserService(systemAuth()).get(userId).catch(() => null)
  ]);

  const memberOf = new Set(memberOrgIds(locals));
  const myOrgs = orgs
    .filter((o: any) => memberOf.has(String(o.id)))
    .map((o: any) => ({ id: String(o.id), name: o.name as string }));
  const activeId = activeOrgId(locals);
  const roles = rolesOf(locals);

  return {
    user: {
      id: userId,
      name: (me as any)?.displayName || (me as any)?.email || 'Signed in',
      email: (me as any)?.email ?? '',
      roleLabel: ROLE_LABELS[roles.find((r) => ROLE_LABELS[r]) ?? ''] ?? roles.join(', '),
      isPlatformAdmin: roles.includes('ADMIN')
    },
    orgs: myOrgs,
    activeOrg: myOrgs.find((o) => o.id === activeId) ?? null,
    projects: projects
      .map((p: any) => ({ id: String(p.id), name: p.name as string, slug: p.slug as string, active: p.active !== false }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    can: { write: canWrite(locals), admin: canAdmin(locals) }
  };
};

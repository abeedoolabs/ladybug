// The organisation switcher's target. Sets the active-org cookie that hooks.server.ts
// reads. Choosing an org you are not a member of is refused here, and would be refused
// again by hooks and by every service: the cookie narrows membership, it never grants.
import type { Actions, PageServerLoad } from './$types';
import { error, redirect } from '@sveltejs/kit';
import { requireUser } from '@core/auth/route-guards';
import { ORG_COOKIE, memberOrgIds } from '$lib/server/portal';

export const load: PageServerLoad = async () => {
  throw redirect(302, '/overview');
};

export const actions: Actions = {
  default: async ({ locals, request, cookies, url }) => {
    requireUser(locals);
    const form = await request.formData();
    const orgId = String(form.get('orgId') ?? '');
    if (!memberOrgIds(locals).includes(orgId)) throw error(403, 'Not a member of that organisation.');

    cookies.set(ORG_COOKIE, orgId, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: url.protocol === 'https:',
      maxAge: 60 * 60 * 24 * 365
    });

    // Project slugs are per organisation, so a project page would 404 in the new one.
    const back = String(form.get('redirectTo') ?? '');
    const safe = back.startsWith('/') && !back.startsWith('//') && !back.startsWith('/projects/') ? back : '/overview';
    throw redirect(303, safe);
  }
};

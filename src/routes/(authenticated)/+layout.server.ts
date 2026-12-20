import type { LayoutServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { loginUrlFor } from '@core/auth/route-guards';

export const load: LayoutServerLoad = async ({ locals, url }) => {
  const principal = locals.auth?.principal;
  if (!principal || principal.type !== 'user') {
    throw redirect(302, loginUrlFor(url));
  }

  return {
    user: {
      id: principal.id,
      roles: principal.roles || []
    }
  };
};

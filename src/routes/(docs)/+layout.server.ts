/**
 * Generated once by `radish create admin`. Safe to edit — nothing overwrites it.
 *
 * The same ADMIN gate as /admin, deliberately: the generated reference describes the data
 * model, the role matrix and the full API surface. Only the chrome differs, not the
 * audience.
 */
import type { LayoutServerLoad } from './$types';
import { redirect, error } from '@sveltejs/kit';
import { fromLocals } from '@core/auth/guard';
import { loginUrlFor } from '@core/auth/route-guards';

export const load: LayoutServerLoad = async ({ locals, url }) => {
  const auth = fromLocals(locals);
  if (auth.principalType === 'anonymous') {
    throw redirect(302, loginUrlFor(url));
  }
  if (!auth.roles.includes('ADMIN')) throw error(403, 'Admin access required');
  return { auth };
};

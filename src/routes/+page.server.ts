import type { PageServerLoad } from './$types';
import { isAuthenticated } from '@core/auth/route-guards';

export const load: PageServerLoad = async ({ locals }) => {
  return { signedIn: isAuthenticated(locals) && locals.auth?.principal?.type === 'user' };
};

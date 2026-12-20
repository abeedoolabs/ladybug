import type { PageServerLoad } from './$types';
import { isAuthenticated } from '@core/auth/route-guards';
import { GITHUB_URL, installGuideHtml } from '$lib/server/install-doc';

export const load: PageServerLoad = async ({ locals }) => ({
  html: installGuideHtml(),
  githubUrl: GITHUB_URL,
  signedIn: isAuthenticated(locals) && locals.auth?.principal?.type === 'user'
});

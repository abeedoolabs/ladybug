import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';

const COOKIE = process.env.AUTH_USER_COOKIE || 'ladybug_uid';

export const load: PageServerLoad = async ({ cookies }) => {
  cookies.delete(COOKIE, { path: '/' });
  throw redirect(302, '/login');
};

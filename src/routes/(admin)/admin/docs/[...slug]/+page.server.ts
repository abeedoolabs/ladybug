/**
 * Redirect: the docs live at /docs, which gives the viewer a full-width shell instead of
 * making it a third column inside the admin layout.
 */
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
  const slug = params.slug ? `/${params.slug}` : '';
  throw redirect(301, `/docs${slug}`);
};

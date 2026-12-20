// The tracker and channels share one page now: Destinations. Kept so old links still land.
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params, url }) => {
  throw redirect(301, `/projects/${params.slug}/destinations${url.search}`);
};

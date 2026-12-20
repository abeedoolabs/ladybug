import type { LayoutServerLoad } from './$types';
import { requireUser } from '@core/auth/route-guards';
import { projectBySlug } from '$lib/server/portal';

export const load: LayoutServerLoad = async ({ locals, params }) => {
  const auth = requireUser(locals);
  const project = await projectBySlug(auth, params.slug);
  return {
    project: {
      id: String(project.id),
      name: project.name as string,
      slug: project.slug as string,
      description: (project.description as string) ?? '',
      active: project.active !== false
    }
  };
};

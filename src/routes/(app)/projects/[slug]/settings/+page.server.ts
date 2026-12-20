import type { Actions } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { ProjectService } from '@generated/datalayer/services';
import { errorMessage, projectBySlug, requireWriter, slugify } from '$lib/server/portal';

export const actions: Actions = {
  default: async ({ locals, request, params }) => {
    const auth = requireWriter(locals);
    const project = await projectBySlug(auth, params.slug);
    const form = await request.formData();
    const values = {
      name: String(form.get('name') ?? '').trim(),
      slug: slugify(String(form.get('slug') ?? '')),
      description: String(form.get('description') ?? '').trim(),
      active: form.get('active') === 'on'
    };
    if (!values.name) return fail(400, { ...values, error: 'Name is required.' });
    if (!values.slug || values.slug === 'new') return fail(400, { ...values, error: 'Choose another slug.' });

    try {
      await new ProjectService(auth).update(String(project.id), values);
    } catch (err: any) {
      const msg = errorMessage(err);
      return fail(400, {
        ...values,
        error: msg === 'That value is already in use.' ? `A project with slug "${values.slug}" already exists.` : msg
      });
    }
    if (values.slug !== params.slug) throw redirect(303, `/projects/${values.slug}/settings?saved=1`);
    return { saved: true };
  }
};

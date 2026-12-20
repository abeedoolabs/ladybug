import type { Actions, PageServerLoad } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { ProjectService } from '@generated/datalayer/services';
import { errorMessage, optional, requireWriter, slugify } from '$lib/server/portal';

export const load: PageServerLoad = async ({ locals }) => {
  requireWriter(locals);
};

export const actions: Actions = {
  default: async ({ locals, request }) => {
    const auth = requireWriter(locals); // guards THIS action; the layout guard does not

    const form = await request.formData();
    const values = {
      name: String(form.get('name') ?? '').trim(),
      slug: slugify(String(form.get('slug') || form.get('name') || '')),
      description: String(form.get('description') ?? '').trim()
    };
    if (!values.name) return fail(400, { ...values, error: 'Name is required.' });
    if (!values.slug) return fail(400, { ...values, error: 'Slug must contain letters or digits.' });
    // /projects/new is this page, so a project slugged "new" would be unreachable.
    if (values.slug === 'new') return fail(400, { ...values, error: 'Choose another slug.' });

    try {
      await new ProjectService(auth).create({
        name: values.name,
        slug: values.slug,
        description: optional(values.description),
        active: true
      });
    } catch (err: any) {
      const msg = errorMessage(err);
      return fail(400, {
        ...values,
        error: msg === 'That value is already in use.' ? `A project with slug "${values.slug}" already exists.` : msg
      });
    }
    // Straight to the backend tab: a project without a tracker cannot deliver anything.
    throw redirect(303, `/projects/${values.slug}/destinations?created=1`);
  }
};

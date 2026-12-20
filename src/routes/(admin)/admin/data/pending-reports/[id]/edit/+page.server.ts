import type { PageServerLoad, Actions } from './$types';
import { fromLocals } from '@core/auth/guard';
import { PendingReportService } from '@generated/datalayer/services';
import { error, fail, redirect } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ locals, params }) => {
  const auth = fromLocals(locals);

  try {
    const item = await new PendingReportService(auth).getById(params.id);
    if (!item) throw error(404, 'Pending report not found');
    return { item };
  } catch (err: any) {
    if (err.status) throw err;
    throw error(500, err.message || 'Failed to load pending report.');
  }
};

export const actions: Actions = {
  default: async ({ request, locals, params }) => {
    const auth = fromLocals(locals);
    const form = await request.formData();

    const data: Record<string, any> = {};
    for (const [key, value] of form.entries()) {
      if (key.startsWith('_')) continue;
      try {
        data[key] = JSON.parse(value as string);
      } catch {
        data[key] = value;
      }
    }

    try {
      await new PendingReportService(auth).update(params.id, data);
      throw redirect(303, '/admin/data/pending-reports/' + params.id);
    } catch (err: any) {
      if (err.status === 303) throw err;
      return fail(400, { error: err.message || 'Failed to update pending report.', values: data });
    }
  }
};

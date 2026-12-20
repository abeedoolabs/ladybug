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
  // This entity is system-owned, so it has no archive() or restore() — only permanent
  // removal. The action is still called destroy so both shapes of this page post to the
  // same place.
  destroy: async ({ locals, params }) => {
    const auth = fromLocals(locals);
    try {
      await new PendingReportService(auth).delete(params.id);
      throw redirect(303, '/admin/data/pending-reports');
    } catch (err: any) {
      if (err.status === 303) throw err;
      return fail(400, { error: err.message || 'Failed to delete this pending report.' });
    }
  }
};

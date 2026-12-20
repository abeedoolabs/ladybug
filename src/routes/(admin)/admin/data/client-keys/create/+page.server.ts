import type { Actions } from './$types';
import { fromLocals } from '@core/auth/guard';
import { ClientKeyService } from '@generated/datalayer/services';
import { fail, redirect } from '@sveltejs/kit';

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const auth = fromLocals(locals);
    const form = await request.formData();

    const data: Record<string, any> = {};
    for (const [key, value] of form.entries()) {
      if (key.startsWith('_')) continue;
      // Parse JSON for complex fields, handle booleans
      try {
        data[key] = JSON.parse(value as string);
      } catch {
        data[key] = value;
      }
    }

    try {
      const result = await new ClientKeyService(auth).create(data);
      throw redirect(303, '/admin/data/client-keys/' + result.id);
    } catch (err: any) {
      if (err.status === 303) throw err;
      return fail(400, { error: err.message || 'Failed to create client key.', values: data });
    }
  }
};

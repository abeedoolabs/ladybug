import type { PageServerLoad, Actions } from './$types';
import { fromLocals } from '@core/auth/guard';
import { fail } from '@sveltejs/kit';
import { SettingService } from '@generated/datalayer/services';

export const load: PageServerLoad = async ({ locals }) => {
  const auth = fromLocals(locals);

  try {
    const result = await new SettingService(auth).list({});
    const items = result.items || [];

    // The LDAP and SMTP status this used to compute moved to /admin/integrations with the
    // cards that read it. Left behind it would be four fields nothing renders — which is
    // the shape of half the defects fixed in this generator, so it goes with them.
    return { settings: items };
  } catch {
    return { settings: [] };
  }
};

export const actions: Actions = {
  setSetting: async ({ request, locals }) => {
    const auth = fromLocals(locals);
    const form = await request.formData();
    const key = form.get('key') as string;
    const value = form.get('value') as string;
    const description = form.get('description') as string;

    if (!key) return fail(400, { error: 'Setting key is required.' });

    try {
      const service = new SettingService(auth);

      // Check if a setting with this key already exists
      const existing = await service.list({ key });
      if (existing.items && existing.items.length > 0) {
        await service.update(existing.items[0].id, { value, description });
      } else {
        await service.create({ key, value, description });
      }

      return { success: true };
    } catch (err: any) {
      return fail(400, { error: err.message || 'Failed to save setting.' });
    }
  },

  deleteSetting: async ({ request, locals }) => {
    const auth = fromLocals(locals);
    const form = await request.formData();
    const id = form.get('id') as string;

    try {
      await new SettingService(auth).delete(id);
      return { success: true };
    } catch (err: any) {
      return fail(400, { error: err.message || 'Failed to delete setting.' });
    }
  }
};

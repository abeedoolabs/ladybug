import type { PageServerLoad } from './$types';
import { fromLocals } from '@core/auth/guard';
import { LogMessageService } from '@generated/datalayer/services';

export const load: PageServerLoad = async ({ locals }) => {
  const auth = fromLocals(locals);

  try {
    const result = await new LogMessageService(auth).list({ limit: 50 });
    return { logs: result.items || [] };
  } catch (err: any) {
    console.error('[admin logs] Failed to load log entries:', err.message);
    return { logs: [] };
  }
};

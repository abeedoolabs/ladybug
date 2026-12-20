// Generated ONCE by `radish create app`, then yours.
// Regeneration preserves this file — your edits are safe here.
import type { LayoutServerLoad } from './$types';
import { fromLocals } from '@core/auth/guard';

export const load: LayoutServerLoad = async ({ locals }) => {
  // Auth is available but not required — anonymous users see public content
  const auth = fromLocals(locals);
  return { auth };
};

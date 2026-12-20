import type { LayoutServerLoad } from './$types';
import { redirect, error } from '@sveltejs/kit';
import { fromLocals } from '@core/auth/guard';
import { loginUrlFor } from '@core/auth/route-guards';

export const load: LayoutServerLoad = async ({ locals, url }) => {
  const auth = fromLocals(locals);
  // Carries where they were going, so a deep link into the panel survives signing in.
  if (auth.principalType === 'anonymous') throw redirect(302, loginUrlFor(url));
  if (!auth.roles.includes('ADMIN')) throw error(403, 'Admin access required');

  // Install steps that are outstanding and do NOT close the app: the optional ones, and
  // the ones a release added after this install was set up. Those used to hold the whole
  // app closed, which took a running site's public pages off the air on upgrade; they are
  // pending now, and pending means somebody has to be told. An admin is the only person
  // who can answer them, and this is the only page they all pass through.
  //
  // Read off `locals`, never imported: hooks.server.ts puts the accessor there because
  // this panel is generated separately from the skeleton and stays self-contained under
  // `$lib`. An app whose skeleton predates the key simply has nothing to show.
  const setupPending = (await (locals as any).getPendingSetupSteps?.()) ?? [];

  return { auth, setupPending };
};

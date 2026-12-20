// Generated ONCE by `radish create app`, then yours.
// Regeneration preserves this file — your edits are safe here.
/**
 * Your application's install onboarding, after the first admin exists.
 *
 * Yours to edit — seeded once and never overwritten. Radish owns the sequencing, the
 * completion state, the gate and the progress list; each step's page is yours.
 *
 * This is an APPLICATION INSTALL process, not a user onboarding one: the questions a
 * technician answers once when standing the site up. A step might ask whether this is a
 * cloud install serving many organisations or an internal one where everybody is in the
 * same organisation, or set up the plans the app will offer.
 *
 * Three rules worth knowing before adding one:
 *
 *   1. `path` must start with `/setup/`. `hooks.server.ts` passes `/setup*` through the
 *      redirect that is trying to reach your step; anywhere else is unreachable.
 *   2. Your step's action calls `markStepComplete(id)` from `$lib/server/setup` and then
 *      redirects to `/setup/_next`, which decides what comes next. Your page does not need
 *      to know where it sits in the sequence.
 *   3. Your step's `load` calls `await requireSetupStep(locals)` from `$lib/server/setup`.
 *      By the time steps run an admin exists, so they are gated on an authenticated ADMIN
 *      rather than on the 30-minute window the first form uses — that window would lock you
 *      out of your own onboarding half an hour after boot. `requireSetupStep` also sends a
 *      visitor with no session to /login rather than 403-ing them, which matters because
 *      while a required step is outstanding `hooks.server.ts` redirects every route here.
 *      Await it: it is async, and an un-awaited guard returns a promise instead of throwing.
 *      (`requireSetupAccess` is the sync ADMIN check inside it — only right for a request
 *      already known to have a session.)
 *   4. `required: true` closes the app only on an install it was part of setting up. Add a
 *      required step in a later release and the installs already running stay up and treat
 *      it as pending — deliberately, because a deploy must not take a serving site's public
 *      pages off the air. If a new step has to gate something, gate that thing on
 *      `isStepComplete(id)` in your own code.
 *
 * @example
 *   export const postSetupSteps: SetupStep[] = [
 *     { id: 'install-kind', path: '/setup/install-kind', title: 'Install type',
 *       description: 'Cloud, serving many organisations, or internal', required: true },
 *     { id: 'plans', path: '/setup/plans', title: 'Plans' }
 *   ];
 */
import type { SetupStep } from './setup-steps.types';

export const postSetupSteps: SetupStep[] = [];

/**
 * Where the installer lands once the base form and every step are done. Defaults to the
 * admin panel, which is where a fresh install has something to do.
 *
 * Separate from `postLoginRedirect` in `admin-config.ts` on purpose, and not because two
 * settings are nicer than one: this route is emitted by the skeleton and that file by the
 * admin-panel generator, so reading it here would make `create skeleton` on its own
 * produce a tree that cannot build. Set both if you want them to agree.
 */
export const afterSetupRedirect = '/overview';

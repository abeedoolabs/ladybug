// Generated ONCE by `radish create app`, then yours.
// Regeneration preserves this file — your edits are safe here.
import type { Handle } from '@sveltejs/kit';
import { connectMongo } from '@core/db/mongoose';
import { verifySessionCookie, verifyBearer, sessionCookieName, clearSessionCookie } from '@core/auth/verify';
import { toLocalsAuth } from '@core/auth/types';
import type { Principal } from '@core/auth/types';
import { needsSetup, pendingSetupSteps } from '$lib/server/setup';
import { startHubReporter } from '@datalayer/telemetry/hub-reporter';
import { warnIfPublicOriginUnset } from '@core/util/public-url';
import { ORG_COOKIE } from '$lib/server/portal';

// Push telemetry to Radish Hub (silently skips if RADISH_HUB_URL not set)
startHubReporter();

// Say, once, at boot, what this app believes its public URL is — or that nothing told it.
//
// A warning and not a throw. An app already deployed without ORIGIN is serving its public
// pages to real users right now; refusing to boot on upgrade would take those pages down
// in order to fix links that are merely wrong, which is the same failure as making a new
// required setup step block an existing install. The throw lives where a guessed value
// does more harm than no answer: absoluteUrl(), building an emailed link.
//
// Boot is also the only moment this is cheap to read. The symptoms otherwise surface as
// "every form says cross-site POST forbidden", "the reset email never came" and "the Slack
// unfurl is blank" — three unrelated-looking tickets, none naming the variable.
warnIfPublicOriginUnset();

/**
 * The report API authenticates its own client keys, which are not users or API keys, so
 * these paths skip the session and API-key handling below and the setup redirect.
 */
const isReportApi = (path: string) => path === '/healthz' || path.startsWith('/v1/');

export const handle: Handle = async ({ event, resolve }) => {
  await connectMongo();

  if (isReportApi(event.url.pathname)) {
    event.locals.auth = toLocalsAuth(undefined);
    return resolve(event);
  }

  // Setup redirect — force to /setup if first-time setup hasn't been completed
  const url = event.url;
  // /login and /logout are passed through, and that is not a convenience.
  //
  // needsSetup() stays true while a required install onboarding step that was part of
  // setting THIS install up is outstanding — not every required step, which is what took a
  // running site off the air on upgrade; see blockingSteps(). Unlike the first form — which
  // ends by signing the new admin in — such a step persists across sessions. A new browser, a cleared cookie or a second administrator
  // then hits this redirect, lands on /setup, is sent to /setup/_next, and is refused for
  // not being an admin — with no way to sign in, because /login was redirected too. The
  // app is bricked until somebody with a live session finishes the step.
  const setupPassthrough = url.pathname.startsWith('/setup') ||
    url.pathname === '/login' ||
    url.pathname === '/logout' ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/_app') ||
    url.pathname === '/favicon.ico';

  if (!setupPassthrough && await needsSetup()) {
    return new Response(null, { status: 302, headers: { location: '/setup' } });
  }

  let principal: Principal | undefined;

  // The tenant this request is acting in.
  //
  // Nothing is generated to resolve it, because where it lives is an application's
  // decision — a subdomain (acme.app.com), a path segment (/t/acme), a value stored on
  // the session at sign-in. Pick one and return its id here:
  //
  //   const slug = event.url.hostname.split('.')[0];
  //   const org  = await new OrgService(systemAuth({ allTenants: true })).getBySlug(slug);
  //   const activeTenant = org?.id;
  //
  // It does two things once set. It narrows the partition from "every tenant you belong
  // to" to the one you are in. And when `User.roles` is keyed by tenant it selects which
  // roles apply — so a user who is an admin of their own organisation is an ordinary
  // member of yours, instead of carrying their rank across the boundary.
  //
  // Left undefined, a flat `User.roles` behaves exactly as it always has.
  //
  // Ladybug keeps it in a cookie set by the portal's organisation switcher (/org/switch).
  // A cookie naming an org the user no longer belongs to is dropped below, rather than
  // left to make every service call 403.
  let activeTenant: string | undefined = event.cookies.get(ORG_COOKIE) || undefined;

  // 1. Try bearer token (API key)
  //
  // A key is NOT passed the active tenant: it carries its own. The tenant an API call
  // acts in is a property of the key, not of the request, which is why that path needs
  // no resolver at all.
  const authz = event.request.headers.get('authorization');
  principal = await verifyBearer(authz) ?? undefined;

  // 2. Try session cookie (signed token)
  if (!principal) {
    const hadSessionCookie = event.cookies.get(sessionCookieName()) !== undefined;
    principal = await verifySessionCookie(event, activeTenant) ?? undefined;

    // A cookie that is present but unverifiable — tampered with, signed with a
    // SESSION_SECRET that has since rotated, or belonging to a deleted user — used
    // to be left in place. The request proceeded as anonymous while the browser kept
    // resending the same dead cookie, so the user stayed silently logged out and saw
    // permission errors rather than a login prompt. Rotating SESSION_SECRET put every
    // signed-in user into that state at once.
    //
    // Only clear when a cookie was actually present and failed, so anonymous requests
    // do not get a pointless Set-Cookie on every response.
    if (!principal && hadSessionCookie) {
      clearSessionCookie(event.cookies);
    }

    // Membership is only known once the user is loaded, so the active org is settled
    // here: a stale cookie is cleared, and a user in several orgs with no choice yet
    // acts in their first one (creating a record needs exactly one tenant to stamp).
    if (principal?.type === 'user') {
      const tenants = (principal.tenants ?? []).map(String);
      let wanted = activeTenant && tenants.includes(activeTenant) ? activeTenant : undefined;
      if (activeTenant && !wanted) event.cookies.delete(ORG_COOKIE, { path: '/' });
      if (!wanted && tenants.length > 1) wanted = tenants[0];
      if (wanted !== principal.tenantId) {
        principal = (await verifySessionCookie(event, wanted)) ?? undefined;
      }
    }
  }

  event.locals.auth = toLocalsAuth(principal);

  // A lazy accessor, not a value, and not computed here.
  //
  // An install step that is outstanding without closing the app still has to be put in
  // front of an admin — a question the app silently stopped asking is the quiet version of
  // the outage that `blockingSteps()` exists to prevent. The admin layout is where that
  // belongs, but the admin panel is generated separately and is deliberately self-contained
  // under `$lib`, so it cannot import this module. Handing down the function rather than
  // its result keeps the cost at exactly zero for the public traffic that will never ask,
  // and leaves the panel working on an app whose skeleton predates this — the key is
  // optional, and absent reads as "nothing to report".
  event.locals.getPendingSetupSteps = pendingSetupSteps;

  return resolve(event);
};

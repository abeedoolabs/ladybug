/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

/**
 * Route guards for SvelteKit `load` functions and form actions.
 *
 * ## Why this exists
 *
 * A generated app offered five ways to read auth out of `locals` and **none of them
 * refused a request with a correct HTTP status from a page**:
 *
 * | api                         | on no principal                          |
 * |-----------------------------|------------------------------------------|
 * | createServiceAuthFromLocals | throws a plain Error -> 500              |
 * | fromLocals                  | returns an anonymous principal -> no refusal |
 * | toAuth / getAuth            | returns an anonymous ctx -> no refusal   |
 * | LocalsAuth.requireRole      | throws a raw Response (fine in hooks, not in a load) |
 * | requirePermission           | throws a plain Error -> 500              |
 *
 * With nothing to import, every app writes its own. One app in this fleet accumulated
 * **143 hand-written guards across 67 files in 15 shapes, 37 of which returned the wrong
 * status** — a generator gap, not an app mistake.
 *
 * ## Two traps these avoid
 *
 * **Read the principal BEFORE building ServiceAuth.** The documented idiom calls
 * `createServiceAuthFromLocals` first, which throws a plain Error — so the `throw
 * error(401)` written on the next line is unreachable and the user gets a 500.
 *
 * **Guards throw; predicates do not.** Roughly two thirds of the inline checks found in
 * the wild
 * deliberately *returned* — `return fail(403, …)` so a form re-renders with a message, or
 * `return { error }` so a load renders a banner. A module that only throws cannot replace
 * those without changing the UX, so they stay hand-written and the duplication returns.
 *
 * ## Note for form actions
 *
 * `throw error(403)` in an action produces an error page. Where you want the form to
 * re-render with a message, use the predicate and SvelteKit's own `fail`:
 *
 *   if (!hasRole(locals, 'ADMIN')) return fail(403, { error: 'Admins only.' });
 *
 * `return fail(...)`, never `throw fail(...)` — fail() builds a result object, and
 * throwing it yields a 500. That one mistake was found at 42 sites in a single app.
 */
import { error } from '@sveltejs/kit';
import type { ServiceAuth } from './guard';
import { createServiceAuthFromLocals } from './service-auth';
type Locals = {
  auth?: { principal?: { type?: string } | null; roles?: string[]; globalRoles?: string[] } | null;
};
/* ─── Predicates — never throw, for render decisions and `return fail()` paths ─── */
/** True when the request carries any authenticated principal. */
export function isAuthenticated(locals: Locals): boolean {
  return !!locals?.auth?.principal;
}
/** 'user' | 'api' | 'anonymous'. */
export function principalType(locals: Locals): string {
  return (locals?.auth?.principal as any)?.type ?? 'anonymous';
}
/** True when the principal carries this role. Anonymous is always false. */
export function hasRole(locals: Locals, role: string): boolean {
  return !!locals?.auth?.principal && (locals.auth.roles ?? []).includes(role);
}
/** True when the principal carries ANY of these roles. */
export function hasAnyRole(locals: Locals, roles: string[]): boolean {
  if (!locals?.auth?.principal) return false;
  const held = locals.auth.roles ?? [];
  return roles.some((r) => held.includes(r));
}
/**
 * True when the caller administers the PLATFORM, not merely the tenant they are in.
 *
 * `hasRole(locals, 'ADMIN')` cannot answer this. Under tenant-keyed roles, `auth.roles` is
 * `global ∪ roles[activeTenant]` — flattened at the edge so that nothing downstream has to
 * know roles became conditional — so an org admin and a platform admin are the same string
 * by the time a route sees it. For an ENTITY read that is harmless: `adminSpan()` re-reads
 * the active tenant and confines the query. For an operation with no tenant to confine it
 * to — a backup, a restore, the global role editor — it is an escalation, because the role
 * was granted for one organisation and the operation covers all of them.
 *
 * So this asks the global bucket, which `verify.ts` resolves alongside `roles`.
 *
 * **Falls back to `roles` when `globalRoles` is absent, which is a deliberate fail-open.**
 * A flat `User.roles` array is global by definition, so the fallback is EXACT for every app
 * that has not opted into tenant-keyed roles — and an app that has opted in regenerated its
 * datalayer to get the mechanism, so it has this field. Failing closed instead would lock
 * the real platform admin out of the backup and roles pages on any app whose admin panel
 * was regenerated ahead of its datalayer, which is a lockout traded for no protection.
 */
export function isPlatformAdmin(locals: Locals, role = 'ADMIN'): boolean {
  if (!locals?.auth?.principal) return false;
  const global = locals.auth.globalRoles;
  const held = Array.isArray(global) ? global : (locals.auth.roles ?? []);
  return held.includes(role);
}
/* ─── Guards — throw with the right status, return ServiceAuth on success ─── */
/** 401 unless some principal is present. */
export function requireAuth(locals: Locals): ServiceAuth {
  // Principal first. Building ServiceAuth throws a plain Error, which a load turns into
  // a 500 — so this check has to happen before that call, not after it.
  if (!locals?.auth?.principal) throw error(401, 'Authentication required.');
  return createServiceAuthFromLocals(locals.auth as any);
}
/**
 * 401 unless the principal is a *human* user.
 *
 * Distinct from requireAuth on purpose: an API key is authenticated but is not a person,
 * and "me"-shaped routes are meaningless for one. Real call sites disagree
 * about this — 34 checked the role only, 37 also required a user principal — so it is
 * two named functions rather than one with a flag nobody sets.
 */
export function requireUser(locals: Locals): ServiceAuth {
  const auth = requireAuth(locals);
  if (principalType(locals) !== 'user') {
    throw error(403, 'This action requires a signed-in user, not an API key.');
}
  return auth;
}
/** 401 if unauthenticated, then 403 unless the role is held. Accepts API keys. */
export function requireRole(locals: Locals, role: string): ServiceAuth {
  const auth = requireAuth(locals);
  if (!hasRole(locals, role)) throw error(403, `Requires the ${role} role.`);
  return auth;
}
/** As requireRole, but also rejects API-key principals. */
export function requireUserRole(locals: Locals, role: string): ServiceAuth {
  requireUser(locals);
  return requireRole(locals, role);
}
/**
 * 401 if unauthenticated, then 403 unless the caller administers the PLATFORM.
 *
 * The guard for anything that reads or writes across the tenant boundary with nothing to
 * confine it: backup, restore, the global role editor, deployment panes. See
 * isPlatformAdmin() for why `requireRole(locals, 'ADMIN')` is the wrong question there.
 */
export function requirePlatformAdmin(locals: Locals, role = 'ADMIN'): ServiceAuth {
  const auth = requireAuth(locals);
  if (!isPlatformAdmin(locals, role)) {
    throw error(403, `Requires the ${role} role for the whole platform, not for one tenant.`);
}
  return auth;
}
/** 401 if unauthenticated, then 403 unless at least one role is held. */
export function requireAnyRole(locals: Locals, roles: string[]): ServiceAuth {
  const auth = requireAuth(locals);
  if (!hasAnyRole(locals, roles)) {
    throw error(403, `Requires one of: ${roles.join(', ')}.`);
}
  return auth;
}
/* ─── Where to go next: the login round-trip ─── */
/**
 * The query parameter the generated guards use to carry a visitor's destination through
 * the login page. Deliberately NOT exported: both halves of the round-trip live in this
 * module so they cannot disagree about the spelling, and a caller that needs to read it
 * has `redirectAfterLogin()`.
 */
const REDIRECT_PARAM = 'redirect';
/**
 * Where a guard sends an anonymous visitor: the login page, carrying where they were
 * going.
 *
 * ## Why this is a function and not a string
 *
 * For most of this generator's life the two halves of this flow were written by different
 * files and only one half existed. Two guards built `/login?redirect=...` by hand; the
 * login page threw `redirect(302, postLoginRedirect)` unconditionally in both its load and
 * its action. Six more guards — the admin layout, the `(authenticated)` layout, three UI
 * route guards — redirected to a bare `/login` and discarded the destination before it
 * could be ignored.
 *
 * So following any deep link while signed out landed you on the dashboard, having to go
 * and find the page you were already looking at. It reads as the app losing your place,
 * and it is worse the more prominent the link that sent you. Apps also built the parameter
 * by hand believing it worked: one app's shell constructs it with a comment saying it
 * leaves the user "on the login form with a way back".
 *
 * A half-built flow is the failure mode a single owner prevents. The writer and the reader
 * are in one file now, so the parameter name is spelled once.
 *
 * `url.pathname + url.search`, not `url.pathname`: a filtered list or a paginated table is
 * the destination the visitor wanted, and dropping the query silently returns them to
 * page one of an unfiltered view, which looks like the redirect working.
 */
export function loginUrlFor(url: URL, loginPath = '/login'): string {
  const target = url.pathname + url.search;
  return `${loginPath}?${REDIRECT_PARAM}=${encodeURIComponent(target)}`;
}
/**
 * A caller-supplied redirect target, or `fallback` if it is not a path on this origin.
 *
 * ## The validation is the whole point
 *
 * Honouring a redirect parameter turns a login page into an open redirector, and a login
 * page is the single best place in an app to host one: `/login?redirect=https://evil.example`
 * is a link on YOUR domain, under YOUR certificate, shown to somebody who has just typed
 * their password. The phishing page they land on is the one they were primed to trust.
 *
 * So the test is allow-list, not deny-list — a path on this origin, nothing else:
 *
 *   - must start with `/`, which rules out `https://`, `//`-less hostnames, `javascript:`
 *     and `data:` in one line
 *   - must NOT start with `//` — a protocol-relative URL, so `//evil.example` is external
 *     while looking local, and it passes `startsWith('/')`
 *   - must NOT start with `/\` — browsers normalise backslash to slash in a URL, so
 *     `/\evil.example` reaches the same place as `//evil.example`
 *   - must NOT start with `/%2f` or `/%5c` — the percent-encodings of those two, which a
 *     naive `startsWith('/')` also passes
 *   - must contain no control characters. A raw CR or LF reaches a `Location` header,
 *     where Node rejects it with ERR_INVALID_CHAR: a 500 on a signed-in user rather than
 *     a vulnerability, but a 500 nobody can explain from the symptom.
 *
 * Anything that fails falls back to the default rather than erroring. A malformed
 * `redirect` is not a reason to refuse somebody their own account, and the attacker's goal
 * is reached either way if the page breaks.
 */
export function safeRedirect(target: string | null | undefined, fallback: string): string {
  if (!target) return fallback;
  if (!target.startsWith('/')) return fallback;
  if (/^\/[\\/]/.test(target)) return fallback;
  if (/^\/(?:%2f|%5c)/i.test(target)) return fallback;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(target)) return fallback;
  return target;
}
/**
 * Where signing in should land, for a login page holding the request URL.
 *
 * The one call both halves of a login page want — its `load` (arriving with a live session
 * means following a "sign in to see this" link, and the answer is the thing they wanted,
 * not the dashboard) and its action (the query string survives the POST, because the form
 * posts to the page's own URL).
 */
export function redirectAfterLogin(url: URL, fallback: string): string {
  return safeRedirect(url.searchParams.get(REDIRECT_PARAM), fallback);
}
/* ─── Per-role convenience, generated from roles.json ─── */
/** 401 if unauthenticated, then 403 unless the ADMIN role is held. */
export function requireAdmin(locals: any) {
  return requireRole(locals, "ADMIN");
}
/** 401 if unauthenticated, then 403 unless the MEMBER role is held. */
export function requireMember(locals: any) {
  return requireRole(locals, "MEMBER");
}
/** 401 if unauthenticated, then 403 unless the ORG_ADMIN role is held. */
export function requireOrgAdmin(locals: any) {
  return requireRole(locals, "ORG_ADMIN");
}
/** 401 if unauthenticated, then 403 unless the VIEWER role is held. */
export function requireViewer(locals: any) {
  return requireRole(locals, "VIEWER");
}
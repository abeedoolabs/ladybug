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
 * The app's public origin — the one place that answers "what URL do people reach this at?"
 *
 * ## Why a module and not `url.origin`
 *
 * `svelte.config.js` uses `@sveltejs/adapter-node`, which derives the origin of an
 * incoming request from the request itself when `ORIGIN` is unset: `PROTOCOL_HEADER` and
 * `HOST_HEADER` if given, otherwise the `Host` header and the protocol of the connection
 * it arrived on. Behind a TLS-terminating reverse proxy — the normal on-prem and Coolify
 * shape — that connection is plain HTTP, so the app believes it is served at `http://`,
 * and possibly on an internal hostname nobody outside the cluster can resolve.
 *
 * Three different things then go wrong, and none of them points at the cause:
 *
 *   - adapter-node compares the `Origin` header against that derived origin on form POSTs,
 *     so a protocol mismatch rejects EVERY form submission with "Cross-site POST form
 *     submissions are forbidden". A site that renders perfectly and accepts no input.
 *   - absolute links built for email arrive wrong, and the recipient blames their mail
 *     client for "mangling" them.
 *   - `og:` tags are wrong, so unfurls break in Slack and iMessage.
 *
 * Setting `ORIGIN` fixes the first one inside adapter-node without this module being
 * involved at all. This module exists for the other two, and to make the absence of the
 * variable something the app says out loud rather than something an operator infers.
 *
 * ## Two functions, because the two cases are not the same
 *
 * `absoluteUrl()` reads the environment and nothing else, and throws in production when
 * the environment does not say. Use it for a link built WITHOUT a request to trust — a
 * password reset mail, a scheduled job, a webhook payload. It must not fall back to the
 * request, and that is a security property, not tidiness: the origin of a forgot-password
 * request is an unauthenticated stranger's `Host` header, so falling back to it would mail
 * an attacker-chosen reset link to the victim's inbox. A thrown error that logs beats that
 * every time.
 *
 * `linkOrigin()` prefers the environment and falls back to the origin of the request in
 * hand. Use it for a link built DURING an authenticated admin's request — an invitation
 * the admin is about to copy or send. Host poisoning buys an attacker nothing here,
 * because reaching this code already means being the admin who creates the invitation, and
 * such an admin could simply send any link they liked. What the fallback does buy is a
 * working link in development, where there is no `ORIGIN` and the dev server's port moves.
 *
 * ## Which variable
 *
 * `ORIGIN` is read first, because adapter-node reads that same name itself — one value
 * fixes the form-POST rejection and the links together. `PUBLIC_URL` and `APP_URL` are
 * read after it because deployed apps already set them (the old reset link read
 * `PUBLIC_URL`; `telemetry/hub-reporter.ts` reads `APP_URL`), and ignoring a value an
 * operator has already set would be a regression dressed as a fix.
 */
const ENV_NAMES = ['ORIGIN', 'PUBLIC_URL', 'APP_URL'] as const;
/**
 * Hosts that are never a public origin in production. A reset mail reading
 * `http://localhost:3000/reset-password/...` is the exact defect this module was written
 * for: it was the hardcoded fallback, it reached real inboxes, and it is indistinguishable
 * from a mail-client problem to everyone who receives it.
 */
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1', '0.0.0.0']);
/**
 * Where `npm run dev` actually serves. Vite takes 5173 and steps upward when another app
 * holds it, so this can be one port out on a busy machine — in exchange for a link that
 * works at all. It is deliberately NOT the old `http://localhost:3000`, which was wrong in
 * development (that is adapter-node's production port, not Vite's) as well as in
 * production. Never used when NODE_ENV is production; see absoluteUrl().
 */
const DEV_FALLBACK = 'http://localhost:5173';
function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}
/**
 * scheme://host[:port], or null with a reason on stderr.
 *
 * Any path, query or fragment in the value is dropped rather than rejected: `URL.origin`
 * discards them, and an operator who wrote `https://app.example.com/` — with the trailing
 * slash every copy-paste carries — meant the origin and should not be made to care.
 */
function normalizeOrigin(raw: string, name: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
} catch {
    console.error(
      `[public-url] ${name} is not a URL: ${JSON.stringify(raw)}. ` +
        'Expected a full origin, e.g. https://app.example.com'
    );
    return null;
}
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    console.error(`[public-url] ${name} must be http or https, not "${parsed.protocol}"`);
    return null;
}
  return parsed.origin;
}
let _cached: { origin: string | null; name: string | null } | undefined;
/** Re-read the environment. Tests set these variables; a long-lived process does not. */
export function resetPublicUrlCache(): void {
  _cached = undefined;
}
function resolve(): { origin: string | null; name: string | null } {
  if (_cached !== undefined) return _cached;
  for (const name of ENV_NAMES) {
    const raw = process.env[name];
    if (!raw) continue;
    const origin = normalizeOrigin(raw, name);
    // A malformed value is not a reason to try the next name. It is a reason to stop:
    // the operator stated an intent and got it wrong, and silently falling through to
    // APP_URL would hide the typo behind a value that happens to work.
    _cached = { origin, name };
    return _cached;
}
  _cached = { origin: null, name: null };
  return _cached;
}
/** The declared public origin, or null when nothing declares one. No fallbacks. */
export function configuredOrigin(): string | null {
  return resolve().origin;
}
/** Which variable supplied it — for diagnostics, so "where is this coming from" is answerable. */
export function configuredOriginSource(): string | null {
  return resolve().origin ? resolve().name : null;
}
/**
 * Called once from `hooks.server.ts` at module load.
 *
 * A warning and not a throw, deliberately. An app deployed without `ORIGIN` is, right now,
 * serving its public pages to real users; refusing to boot on upgrade would take those
 * pages down to fix links that are merely wrong. That is the same failure as making a new
 * required setup step block an existing install. The throw belongs where a wrong value
 * does more harm than no answer — building an emailed link — which is absoluteUrl().
 */
export function warnIfPublicOriginUnset(): void {
  const { origin, name } = resolve();
  if (origin) {
    // Said out loud in production because a WRONG value is as plausible as a missing one,
    // and this is the only moment the deployment's own answer is cheap to read.
    if (isProduction()) console.log(`[public-url] public origin: ${origin} (from ${name})`);
    return;
}
  if (!isProduction()) return;
  console.error(
    '[public-url] ORIGIN is not set. Until it is:\n' +
      '  - form POSTs may be rejected as "Cross-site POST form submissions are forbidden",\n' +
      '    because adapter-node is inferring this app is served over http:// from the\n' +
      '    plain-HTTP hop between the reverse proxy and this process;\n' +
      '  - password reset emails cannot be sent at all, because there is no origin to\n' +
      '    build the link from and guessing one is worse than failing;\n' +
      '  - invitation links fall back to the host header of whoever created them.\n' +
      '  Set ORIGIN to the URL people type, scheme included: ORIGIN=https://app.example.com'
  );
}
/**
 * An absolute URL for a link built without a request to trust.
 *
 * `purpose` names the caller in the error, because this surfaces inside a `catch` that
 * already swallows mailer failures — "[auth] Failed to send reset email" with no origin in
 * it sends the reader to the SMTP settings.
 *
 * Throws in production when no origin is declared, and equally when the declared one is a
 * loopback host: a link to localhost is not a degraded link, it is a link to the
 * recipient's own machine.
 */
export function absoluteUrl(path: string, purpose: string): string {
  const origin = configuredOrigin();
  const rel = path.startsWith('/') ? path : `/${path}`;
  if (!origin) {
    if (isProduction()) {
      throw new Error(
        `PUBLIC_ORIGIN_NOT_CONFIGURED: cannot build a ${purpose} link. ` +
          'Set ORIGIN to this app\'s public URL, e.g. ORIGIN=https://app.example.com'
      );
}
    return `${DEV_FALLBACK}${rel}`;
}
  if (isProduction() && LOOPBACK_HOSTS.has(new URL(origin).hostname)) {
    throw new Error(
      `PUBLIC_ORIGIN_IS_LOOPBACK: ${origin} cannot be reached by anyone receiving a ` +
        `${purpose} link. Set ORIGIN to the URL people type.`
    );
}
  return `${origin}${rel}`;
}
let _warnedRequestFallback = false;
/**
 * The origin to build a link on during an authenticated request: the declared one, or the
 * request's own.
 *
 * Warns once per process rather than per call. The condition is a deployment constant, so
 * a per-call warning would only make the log expensive enough to be filtered out.
 */
export function linkOrigin(requestOrigin: string): string {
  const origin = configuredOrigin();
  if (origin) return origin;
  if (isProduction() && !_warnedRequestFallback) {
    _warnedRequestFallback = true;
    console.warn(
      `[public-url] ORIGIN is not set; building links from the request origin ` +
        `(${requestOrigin}). Behind a TLS-terminating proxy this is likely to be http:// ` +
        'when it should be https://. Set ORIGIN to fix it everywhere at once.'
    );
}
  return requestOrigin;
}
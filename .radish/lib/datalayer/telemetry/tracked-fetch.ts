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
 * Instrumented fetch wrapper for tracking third-party API calls.
 *
 * Wraps any outbound fetch with telemetry — measures duration, captures
 * status/error, and reports to the telemetry adapter. Auto-propagates
 * correlation IDs to outbound requests for cross-service tracing.
 *
 * Usage:
 *   import { trackedFetch } from '$lib/telemetry';
 *
 *   // Track a BigCommerce API call
 *   const res = await trackedFetch('payments', 'https://api.example.com/v1/charges', {
 *     headers: { 'X-Auth-Token': token }
 *   }, { correlationId: locals.correlationId });
 *
 *   // Track a Dynamics 365 call
 *   const res = await trackedFetch('erp', `${erpUrl}/api/data/v9.2/accounts`, {
 *     method: 'POST',
 *     headers: { 'Authorization': `Bearer ${token}` },
 *     body: JSON.stringify(payload)
 *   }, { correlationId });
 */
import { getTelemetry } from './index';
import { HEADER_NAME } from './correlation';
export interface TrackedFetchContext {
  correlationId?: string;
  /** Set to false to skip propagating correlation ID to outbound request. Default: true */
  propagateCorrelationId?: boolean;
  /**
   * The label this call is grouped under, instead of the host.
   *
   * **Supply it only for a URL whose path is not a secret.** The default is the host alone,
   * because for a great many webhook providers the PATH IS THE CREDENTIAL:
   *
   *     https://hooks.slack.com/services/T0000/B0000/<secret>
   *     https://discord.com/api/webhooks/<id>/<token>
   *     https://api.telegram.org/bot<token>/sendMessage
   *
   * This used to record `new URL(url).pathname` unconditionally, so every one of those sent
   * its own credential to the telemetry adapter — and on to the hub reporter, which POSTs to
   * `RADISH_HUB_URL`. A webhook token left the app for a third party as a side effect of
   * being observable. Reported by ladybug, which had already written its own wrapper calling
   * `trackExternalCall` with a host-only label to avoid exactly this.
   *
   * A useful value is a route SHAPE, not a URL: `'POST /messages'`, `'sendMessage'`.
   */
  endpoint?: string;
}
export async function trackedFetch(
  service: string,
    input: string | URL | Request,
    init?: RequestInit,
    context?: TrackedFetchContext
): Promise<Response> {
  const start = Date.now();
  const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
  const method = init?.method || 'GET';
  // The grouping label. HOST by default, never the path — see TrackedFetchContext.endpoint
  // for why, and note that the old `catch { endpoint = url }` fallback was worse than the
  // happy path: an unparseable input was recorded whole, query string and all.
  //
  // Host-only loses per-route granularity, which is a real cost and the right trade: there is
  // no heuristic that tells a secret path segment from a safe one. Telegram puts the token in
  // the FIRST segment, so even "keep one segment" leaks. A caller that knows its path is safe
  // says so explicitly.
  let endpoint: string;
  if (context?.endpoint) {
    endpoint = context.endpoint;
} else {
    try {
      endpoint = new URL(url).host;
} catch {
      // Not absolute, so there is no host to fall back to and no way to know which part is
      // safe. The service label the caller already passed is what identifies this call.
      endpoint = '(relative)';
}
}
  // Propagate correlation ID to outbound request
  const headers = new Headers(init?.headers);
  if (context?.correlationId && context?.propagateCorrelationId !== false) {
    if (!headers.has(HEADER_NAME)) {
      headers.set(HEADER_NAME, context.correlationId);
}
}
  let status = 0;
  let success = true;
  let errorMsg: string | undefined;
  try {
    const response = await fetch(input, { ...init, headers });
    status = response.status;
    success = response.ok;
    return response;
} catch (err: any) {
    success = false;
    errorMsg = err.message;
    throw err;
} finally {
    const duration = Date.now() - start;
    try {
      const telemetry = getTelemetry();
      if (telemetry.trackExternalCall) {
        telemetry.trackExternalCall({
          service,
    endpoint,
    method,
    status,
    duration,
    success,
    error: errorMsg,
    correlationId: context?.correlationId,
    timestamp: new Date()
});
}
} catch {
      // Telemetry failure must never break the fetch
}
}
}
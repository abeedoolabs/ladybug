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
 * Telemetry Middleware for SvelteKit hooks.server.ts
 *
 * Usage in hooks.server.ts:
 *
 *   import { sequence } from '@sveltejs/kit/hooks';
 *   import { telemetryHandle } from '$lib/telemetry/middleware';
 *
 *   export const handle = sequence(telemetryHandle, rateLimitHandle, idempotencyHandle, authHandle);
 *
 * This middleware:
 * - Generates (or reads) a correlation ID for every request
 * - Tracks request duration, status, and metadata
 * - Returns the correlation ID in the x-correlation-id response header
 */
import { getTelemetry } from './index';
import { getOrCreateCorrelationId, HEADER_NAME } from './correlation';
import type { Handle } from '@sveltejs/kit';
export const telemetryHandle: Handle = async ({ event, resolve }) => {
  const start = Date.now();
  const correlationId = getOrCreateCorrelationId(event.request);
  // Store on locals so downstream middleware/handlers can access it
  (event.locals as any).correlationId = correlationId;
  try {
    const response = await resolve(event);
    // Set correlation ID on response
    response.headers.set(HEADER_NAME, correlationId);
    getTelemetry().trackRequest({
      method: event.request.method,
    path: event.url.pathname,
    status: response.status,
    duration: Date.now() - start,
    correlationId,
    userId: (event.locals as any)?.auth?.principal?.id,
    ip: event.getClientAddress?.() || event.request.headers.get('x-forwarded-for') || undefined,
    userAgent: event.request.headers.get('user-agent') || undefined,
    timestamp: new Date()
});
    return response;
} catch (error: any) {
    getTelemetry().trackRequest({
      method: event.request.method,
    path: event.url.pathname,
    status: 500,
    duration: Date.now() - start,
    correlationId,
    userId: (event.locals as any)?.auth?.principal?.id,
    timestamp: new Date()
});
    getTelemetry().trackError(error, {
      path: event.url.pathname,
    method: event.request.method,
    correlationId
});
    throw error;
}
};
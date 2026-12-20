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

import { sequence } from '@sveltejs/kit/hooks';
import type { Handle } from '@sveltejs/kit';
import { telemetryHandle } from '../../telemetry/middleware';
import { handleRateLimit, addRateLimitHeaders } from '../middleware/rate-limit';
import { handleIdempotency, cacheIdempotencyResponse } from '../middleware/idempotency';
/**
 * Rate-limit middleware — cheapest rejection (in-memory check).
 * Returns 429 if limit exceeded, otherwise passes through.
 */
const rateLimitHandle: Handle = async ({ event, resolve }) => {
  const limited = handleRateLimit(event);
  if (limited) return limited;
  const response = await resolve(event);
  addRateLimitHeaders(event, response);
  return response;
};
/**
 * Idempotency middleware — returns cached response for duplicate requests.
 * Only applies to POST/PATCH/PUT with an Idempotency-Key header.
 */
const idempotencyHandle: Handle = async ({ event, resolve }) => {
  const cached = await handleIdempotency(event);
  if (cached) return cached;
  const response = await resolve(event);
  await cacheIdempotencyResponse(event, response);
  return response;
};
/**
 * Security-headers middleware.
 *
 * This deliberately does NOT populate event.locals.auth. It used to call an
 * extractAuth() that trusted any bearer token. Authentication belongs to
 * @core/auth/verify (verifySessionCookie / verifyBearer), which the app's own
 * src/hooks.server.ts uses.
 */
const securityHeadersHandle: Handle = async ({ event, resolve }) => {
  const response = await resolve(event);
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  return response;
};
/**
 * Middleware execution order:
 * 1. telemetryHandle  — generates correlation ID, measures everything
 * 2. rateLimitHandle  — cheapest rejection (in-memory)
 * 3. idempotencyHandle — returns cached response for retries
 * 4. securityHeadersHandle — X-Frame-Options, X-Content-Type-Options
 *
 * This chain is opt-in: nothing imports it. Wire it from your app's
 * src/hooks.server.ts if you want it. Authentication is NOT part of it —
 * that is @core/auth/verify, which hooks.server.ts already uses.
 */
export const handle = sequence(
  telemetryHandle,
    rateLimitHandle,
    idempotencyHandle,
    securityHeadersHandle
);
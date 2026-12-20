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
 * Correlation ID utilities for request tracing.
 *
 * Each inbound request gets a unique correlation ID that propagates through
 * middleware, handlers, and services — making it possible to trace a single
 * request across log lines, telemetry events, and downstream calls.
 */
import { randomUUID } from 'crypto';
export const HEADER_NAME = 'x-correlation-id';
/**
 * Read the correlation ID from the request header, or generate a new one.
 * Respects inbound IDs from API gateways / load balancers.
 */
export function getOrCreateCorrelationId(request: Request): string {
  return request.headers.get(HEADER_NAME) || randomUUID();
}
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
 * Database connection status, supplied by whoever owns the connection.
 *
 * Telemetry must not import mongoose. It sits BELOW core in the dependency order —
 * core/middleware/idempotency.ts and core/http/adapters/sveltekit import telemetry/logger,
 * and nothing in telemetry imports core — so reaching up for `@core/db/mongoose` would
 * make that a cycle.
 *
 * Reaching sideways for the package instead was the original approach and the actual bug:
 * `await import('mongoose')` from this package resolves to the APP ROOT copy, while
 * core/db/mongoose.ts resolves to core's own. Same version, different directories,
 * therefore different module instances and different connection singletons. Core connects
 * one; telemetry inspected the other, read readyState 0 and reported a healthy database as
 * `disconnected` on the admin Telemetry page. core/db/mongoose.ts's own header warns about
 * exactly this for static imports; the dynamic form was the one case nothing caught.
 *
 * So the dependency is inverted: core registers a probe on the way up, telemetry calls it.
 * Nothing new is imported in either direction, and a build that never opens a database
 * reports `unknown` rather than guessing.
 */
export type DbStatus = 'connected' | 'disconnected' | 'unknown';
let provider: (() => DbStatus) | null = null;
/** Called by core/db/mongoose.ts at module load. */
export function setDbStatusProvider(fn: () => DbStatus): void {
  provider = fn;
}
/**
 * `unknown` when nothing registered — which is honest rather than pessimistic. It means
 * the database layer was never loaded in this process, not that the database is down.
 */
export function getDbStatus(): DbStatus {
  if (!provider) return 'unknown';
  try {
    return provider();
} catch {
    return 'unknown';
}
}
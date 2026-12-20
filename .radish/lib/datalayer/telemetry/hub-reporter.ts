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
 * Hub Telemetry Reporter
 *
 * Pushes app metrics to Radish Hub every 60 seconds for centralized
 * monitoring, historical trends, and cross-app dashboards.
 *
 * Enable by setting RADISH_HUB_URL and RADISH_HUB_TOKEN in .env.
 * If not configured, the reporter silently does nothing.
 *
 * Apps auto-register with Hub on first push — no manual linking required.
 * Works with any deployment method (Hub, Coolify, Docker, bare metal).
 *
 * Usage in hooks.server.ts:
 *   import { startHubReporter } from '$lib/telemetry/hub-reporter';
 *   startHubReporter();
 */
import { getTelemetry } from './index';
export interface HubReporterOptions {
  /** Push interval in milliseconds. Default: 60000 (1 minute) */
  intervalMs?: number;
  /** App slug for identification. Default: APP_SLUG env var */
  appSlug?: string;
  /** App display name. Default: APP_NAME env var */
  appName?: string;
  /** Public URL of this app. Default: APP_URL env var */
  appUrl?: string;
}
let started = false;
export function startHubReporter(options?: HubReporterOptions): void {
  const hubUrl = process.env.RADISH_HUB_URL;
  const hubToken = process.env.RADISH_HUB_TOKEN;
  // Silently skip if not configured
  if (!hubUrl || !hubToken) return;
  // Prevent duplicate reporters (Vite HMR can re-run hooks)
  if (started) return;
  started = true;
  const interval = options?.intervalMs || 60_000;
  const appSlug = options?.appSlug || process.env.APP_SLUG || 'unknown';
  const appName = options?.appName || process.env.APP_NAME || appSlug;
  const appUrl = options?.appUrl || process.env.APP_URL || '';
  setInterval(async () => {
    try {
      const telemetry = getTelemetry();
      // Use getStatsAndReset if available (interval-scoped data)
      const stats = telemetry.getStatsAndReset
        ? await telemetry.getStatsAndReset()
        : await telemetry.getStats();
      await fetch(`${hubUrl}/api/telemetry/push`, {
        method: 'POST',
    headers: {
          'Authorization': `Bearer ${hubToken}`,
          'Content-Type': 'application/json'
  },
    body: JSON.stringify({
          appSlug,
    appName,
    appUrl,
    timestamp: new Date().toISOString(),
          ...stats
})
});
} catch {
      // Hub push failure must never affect the app
}
}, interval);
}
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

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getTelemetry } from '@datalayer/telemetry';
export const GET: RequestHandler = async ({ locals }) => {
  // Require authenticated admin
  const principal = locals?.auth?.principal;
  if (!principal || principal.type !== 'user') {
    return json({ error: 'Unauthorized' }, { status: 401 });
}
  // Process-wide figures — request paths, error messages, memory — so the question is
  // whether this principal administers the PLATFORM, not the tenant it is acting in.
  // globalRoles falls back to roles, which is global unless the app opted into
  // tenant-keyed roles. (No backticks in this comment: it lives inside the template
  // literal that becomes the generated file, and one would close it.)
  const roles: string[] = (principal as any).globalRoles || principal.roles || [];
  if (!roles.includes('ADMIN')) {
    return json({ error: 'Forbidden' }, { status: 403 });
}
  const stats = await getTelemetry().getStats();
  return json(stats);
};
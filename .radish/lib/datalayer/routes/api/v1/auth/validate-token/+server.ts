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

import type { RequestHandler } from './$types';
import { AuthService } from '@services/auth.service';
const svc = new AuthService();
/**
 * GET /api/v1/auth/validate-token?token=...
 * Public endpoint — checks whether a reset token is still valid
 * without consuming it. Used by the reset-password UI page on load.
 */
export const GET: RequestHandler = async ({ url }) => {
  const token = url.searchParams.get('token');
  if (!token) return new Response(JSON.stringify({ valid: false }), {
    status: 400,
    headers: { 'content-type': 'application/json' }
});
  const res = await svc.validateResetToken(token);
  return new Response(JSON.stringify(res), {
    headers: { 'content-type': 'application/json' }
});
};
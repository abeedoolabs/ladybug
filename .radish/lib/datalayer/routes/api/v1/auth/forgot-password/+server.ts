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
 * POST /api/v1/auth/forgot-password
 * Public endpoint — initiates password reset. Always returns 200
 * regardless of whether the email exists (no enumeration).
 */
export const POST: RequestHandler = async ({ request }) => {
  try {
    const res = await svc.forgotPassword(await request.json());
    return new Response(JSON.stringify({ message: 'If an account with that email exists, a reset link has been sent.', ...res }), {
      headers: { 'content-type': 'application/json' }
});
} catch (e: any) {
    // Validation errors (bad email format)
    return new Response(JSON.stringify({ error: e?.message || 'BAD_REQUEST' }), { status: 400 });
}
};
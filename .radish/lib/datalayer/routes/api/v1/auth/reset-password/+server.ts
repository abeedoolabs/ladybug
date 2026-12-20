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
 * POST /api/v1/auth/reset-password
 * Public endpoint — resets password using a token from forgot-password.
 * Token is single-use and time-limited (1 hour default).
 */
export const POST: RequestHandler = async ({ request }) => {
  try {
    const res = await svc.resetPassword(await request.json());
    return new Response(JSON.stringify({ message: 'Password has been reset.', ...res }), {
      headers: { 'content-type': 'application/json' }
});
} catch (e: any) {
    const msg = e?.message || 'BAD_REQUEST';
    // DIRECTORY_MANAGED is the account whose password lives in LDAP. There is nothing
    // here to reset, and writing a local hash onto it would create a credential the
    // directory cannot revoke — see AuthService.forgotPassword.
    const status = ['INVALID_TOKEN', 'TOKEN_USED', 'TOKEN_EXPIRED', 'DIRECTORY_MANAGED'].includes(msg) ? 400 : 400;
    return new Response(JSON.stringify({ error: msg }), { status });
}
};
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

import { AuthService } from '@services/auth.service';
import { z } from 'zod';
const TestLDAPRequest = z.object({
  ldapConfig: z.unknown().optional(),
    testUsername: z.string().optional(),
    testPassword: z.string().optional()
});
const authService = new AuthService();
export const POST = async ({ request, locals }) => {
  try {
    // Platform-wide: LDAP is one directory for the whole install, so an admin of a single
    // organisation has no business testing or reconfiguring it. `globalRoles` with a
    // fallback to `roles` — see isPlatformAdmin() in @core/auth/route-guards.
    const auth = locals?.auth;
    if (!(auth?.globalRoles ?? auth?.roles ?? []).includes('ADMIN')) {
      return new Response(JSON.stringify({ error: 'Admin access required' }), {
        status: 403,
    headers: { 'content-type': 'application/json' }
});
}
    const body = await request.json();
    const { ldapConfig, testUsername, testPassword } = TestLDAPRequest.parse(body);
    const result = await authService.testLDAPConnection(ldapConfig, testUsername, testPassword);
    return new Response(JSON.stringify(result), {
      status: 200,
    headers: { 'content-type': 'application/json' }
});
} catch (error: any) {
    console.error('LDAP test endpoint error:', error);
    return new Response(JSON.stringify({
      success: false,
    message: `Test failed: ${error.message}`,
    details: {
        connection: { success: false, error: error.message },
    bind: { success: false },
    search: { success: false },
    authentication: { success: false, tested: false }
}
}), {
      status: 500,
    headers: { 'content-type': 'application/json' }
});
}
};
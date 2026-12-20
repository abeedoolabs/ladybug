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
import { signSession } from '@core/auth/session';
const COOKIE = process.env.AUTH_USER_COOKIE || 'ladybug_uid';
const SECURE = process.env.NODE_ENV === 'production';
const svc = new AuthService();
export const POST: RequestHandler = async ({ request, cookies }) => {
  try {
    const body = await request.json();
    const { authType = 'password', ...credentials } = body;
    // SECURITY: this endpoint is unauthenticated, so nothing in its body may
    // influence WHO decides that a password is correct. An `ldapConfig` in the
    // body was once honoured here; that let a caller point authentication at a
    // directory they control, answer their own challenge, and receive a signed
    // session for any account — a full authentication bypass. The config is now
    // resolved inside AuthService from the environment or the 'ldap' Setting,
    // and a body that still carries one is rejected rather than ignored, so a
    // stale client fails loudly instead of silently changing meaning.
    if (body && Object.prototype.hasOwnProperty.call(body, 'ldapConfig')) {
      throw new Error('LDAP_CONFIG_NOT_ACCEPTED');
}
    let user;
    switch (authType) {
      case 'password':
        user = await svc.loginPassword(credentials);
        break;
      case 'ldap':
        user = await svc.loginLDAP(credentials);
        break;
      default:
        throw new Error('UNSUPPORTED_AUTH_TYPE');
}
    cookies.set(COOKIE, signSession(user.id), {
      path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: SECURE,
    maxAge: 60 * 60 * 24 * 30
});
    return new Response(JSON.stringify({ user }), { headers: { 'content-type': 'application/json' } });
} catch (e: any) {
    if (e.message === 'UNSUPPORTED_AUTH_TYPE') {
      return new Response(JSON.stringify({ error: 'UNSUPPORTED_AUTH_TYPE' }), { status: 400 });
}
    if (e.message === 'LDAP_CONFIG_NOT_ACCEPTED') {
      return new Response(JSON.stringify({
        error: 'LDAP_CONFIG_NOT_ACCEPTED',
    message: 'ldapConfig is no longer accepted in the login request. LDAP configuration is read from the server environment or the "ldap" setting.'
}), { status: 400 });
}
    if (e.message === 'LDAP_NOT_CONFIGURED' || e.message === 'LDAP_DISABLED') {
      return new Response(JSON.stringify({ error: e.message }), { status: 400 });
}
    // Domain not in the allow-list is answered like a bad password so the
    // endpoint is not an oracle for which domains the directory serves.
    if (e.message === 'LDAP_DOMAIN_NOT_ALLOWED') {
      return new Response(JSON.stringify({ error: 'BAD_CREDENTIALS' }), { status: 401 });
}
    if (e.message === 'BAD_CREDENTIALS') {
      return new Response(JSON.stringify({ error: 'BAD_CREDENTIALS' }), { status: 401 });
}
    // Config errors (missing SESSION_SECRET, DB down, etc.) must not masquerade as wrong password
    console.error('[auth/login] unexpected error:', e);
    return new Response(JSON.stringify({ error: 'SERVER_ERROR' }), { status: 500 });
}
};
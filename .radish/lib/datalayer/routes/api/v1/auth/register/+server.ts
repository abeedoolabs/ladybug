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
 * Public self-registration — CLOSED BY DEFAULT.
 *
 * This endpoint used to be wide open: anyone who could reach the app could POST an email
 * and a password, get a USER account, and receive a session cookie in the response. No
 * flag, no setting, no check. Every generated app shipped that way, including ones
 * described as "internal, employees only" — the login box implied a gate that the API
 * behind it did not have.
 *
 * It matters more now that `entity:*:scope` permissions work. A role carrying
 * `note:*:own` previously granted nothing, so a self-registered stranger got an inert
 * account; the same role now grants real access, so an open door leads somewhere.
 *
 * So registration is off unless the app turns it on, and whether an app accepts signups
 * is an application fact rather than a deployment detail — it belongs with the app, not
 * in a shell. The switch is the `auth.publicRegistration` Setting, editable from
 * /admin/settings and the same mechanism LDAP already uses:
 *
 *   auth.publicRegistration = "true"
 *
 * ALLOW_PUBLIC_REGISTRATION is kept as a fallback for the cases a Setting cannot serve:
 * first boot before anything is seeded, CI, and a container that must come up open with
 * no database write.
 *
 * Closed is the right default because the safe failure is a product that cannot sign
 * people up until someone says so, and the unsafe failure is an account nobody authorised.
 * Note the error path also fails CLOSED: if the setting cannot be read, registration stays
 * shut rather than falling open because the database was briefly unavailable.
 *
 * The gate is HERE and not in AuthService.register(), deliberately. Invitation redemption
 * calls that same service method, and gating the service would make accepting a valid,
 * admin-issued invitation fail whenever public signup is off — which is precisely the
 * configuration where invitations are the only way in.
 */
import type { RequestHandler } from './$types';
import { AuthService } from '@services/auth.service';
import { signSession } from '@core/auth/session';
const COOKIE = process.env.AUTH_USER_COOKIE || 'ladybug_uid';
const SECURE = process.env.NODE_ENV === 'production';
/** Read at request time, not module load, so flipping the setting takes effect at once. */
async function publicRegistrationEnabled(): Promise<boolean> {
  try {
    const { SettingService } = await import('@services/setting.service');
    const { systemAuth } = await import('@core/auth/service-auth');
    // systemAuth because the caller is anonymous by definition — SettingService.get()
    // requires a signed-in principal, and the gate must be readable before anyone has
    // an account.
    const raw: any = await new SettingService(systemAuth()).get('auth.publicRegistration');
    const value = typeof raw === 'string' ? raw : raw?.value;
    if (value != null && String(value).trim() !== '') {
      return String(value).trim().toLowerCase() === 'true';
}
} catch {
    // No setting, or the store is unreachable. Fall through to the env fallback, which
    // defaults to closed — the failure mode is "cannot sign up", never "anyone can".
}
  return String(process.env.ALLOW_PUBLIC_REGISTRATION || '').toLowerCase() === 'true';
}
const svc = new AuthService();
export const POST: RequestHandler = async ({ request, cookies }) => {
  if (!(await publicRegistrationEnabled())) {
    // 403 rather than 404: the route exists and the operator can enable it. Pretending
    // it is absent would send someone hunting for a missing feature.
    return new Response(
      JSON.stringify({
        error: 'REGISTRATION_CLOSED',
    message:
          'Public registration is disabled. Enable it by setting auth.publicRegistration ' +
          'to "true" in /admin/settings, or invite users from the admin panel.'
}),
      { status: 403, headers: { 'content-type': 'application/json' } }
    );
}
  try {
    const user = await svc.register(await request.json());
    cookies.set(COOKIE, signSession(user.id), {
      path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: SECURE,
    maxAge: 60 * 60 * 24 * 30
});
    return new Response(JSON.stringify({ user }), { headers: { 'content-type': 'application/json' }, status: 201 });
} catch (e: any) {
    if (e?.message === 'EMAIL_IN_USE') {
      return new Response(JSON.stringify({ error: 'EMAIL_IN_USE' }), { status: 409 });
}
    if (e?.message === 'BAD_REQUEST' || e?.message === 'VALIDATION_ERROR') {
      return new Response(JSON.stringify({ error: e.message }), { status: 400 });
}
    // Config errors (missing SESSION_SECRET, DB down, etc.) must not masquerade as bad input
    console.error('[auth/register] unexpected error:', e);
    return new Response(JSON.stringify({ error: 'SERVER_ERROR' }), { status: 500 });
}
};
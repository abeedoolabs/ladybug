/**
 * Invitation acceptance. Generated once by `radish create admin` — safe to edit.
 *
 * RATE LIMITING IS EXPLICIT HERE, and that is not belt-and-braces.
 *
 * The global limiter in `@core/middleware/rate-limit` early-returns on anything that is
 * not under `/api/`:
 *
 *     if (!pathname.startsWith('/api/')) return null;
 *
 * This is a SvelteKit page action, so it is `/invite/<token>` — not an API path, and
 * therefore completely unthrottled unless it asks. An endpoint that creates accounts
 * must not be the one place with no limit, so it opts into the same `auth` tier as login
 * and register (20/min per client).
 *
 * The token itself is 32 random bytes, so guessing is not the realistic threat; the limit
 * is there because an unbounded account-creating endpoint is worth closing on principle,
 * and because the same handler does bcrypt work an attacker would otherwise get for free.
 *
 * SECURITY: the email and the roles come from the stored invitation, never from this
 * request. A forwarded link cannot be redeemed under a different identity, and no field
 * in this form can influence what the new account is granted.
 */
import type { PageServerLoad, Actions } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { AuthService } from '@services/auth.service';
import { rateLimit } from '@core/middleware/rate-limit';

const svc = new AuthService();

export const load: PageServerLoad = async ({ params }) => {
  const result = await svc.validateInvitation(params.token);
  if (!result.valid) {
    // The reason is shown so a recipient knows whether to ask for a new link or simply
    // sign in. It reveals nothing a holder of the link does not already have.
    return { valid: false as const, reason: result.reason ?? 'INVALID' };
  }
  return { valid: true as const, email: result.email };
};

export const actions: Actions = {
  default: async (event) => {
    const limited = rateLimit(event, 'auth');
    if (limited) {
      return fail(429, { error: 'Too many attempts. Wait a minute and try again.' });
    }

    const form = await event.request.formData();
    const password = String(form.get('password') || '');
    const confirm = String(form.get('confirm') || '');
    const displayName = String(form.get('displayName') || '').trim();

    if (password.length < 8) return fail(400, { error: 'Password must be at least 8 characters.' });
    if (password !== confirm) return fail(400, { error: 'Passwords do not match.' });

    try {
      await svc.acceptInvitation({
        token: event.params.token,
        password,
        displayName: displayName || undefined
      });
    } catch (e: any) {
      const known: Record<string, string> = {
        INVALID_TOKEN: 'This invitation link is not valid.',
        ALREADY_ACCEPTED: 'This invitation has already been used. Try signing in.',
        REVOKED: 'This invitation was withdrawn. Ask for a new one.',
        EXPIRED: 'This invitation has expired. Ask for a new one.',
        USER_EXISTS: 'An account already exists for this address. Try signing in.',
        WEAK_PASSWORD: 'Password must be at least 8 characters.'
      };
      if (known[e?.message]) return fail(400, { error: known[e.message] });
      console.error('[invite] accept failed:', e);
      return fail(500, { error: 'Something went wrong. Try again.' });
    }

    // Straight to login rather than signing them in here. It keeps this route out of
    // session handling entirely, and it proves the password they just chose works.
    throw redirect(303, '/login?invited=1');
  }
};

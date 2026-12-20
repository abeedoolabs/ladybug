/**
 * Consume a password reset token. Generated once by `radish create admin` — safe to edit.
 *
 * THIS PATH IS NOT ARBITRARY. `AuthService.forgotPassword` mails
 * `absoluteUrl("/reset-password/" + plaintext)`, so this route and that string are one
 * decision in two files. Until this page existed every reset link ever sent by a
 * generated app landed on a 404 — the flow was complete on the server, had an API
 * endpoint and a token model, and had no way in. If you move this route, move the link.
 *
 * The token is in the URL, so it is in browser history and in any Referer the page
 * leaks. That is the standard shape for reset links and the mitigations are the ones
 * `resetPassword` already implements: single use, one hour, and hashed at rest so the
 * database cannot hand an attacker a working link.
 *
 * RATE LIMITING IS EXPLICIT — see `invite/[token]` for why a page action gets none from
 * the global limiter. Here it also puts a ceiling on bcrypt work an attacker can order.
 */
import type { PageServerLoad, Actions } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { AuthService } from '@services/auth.service';
import { rateLimit } from '@core/middleware/rate-limit';

const svc = new AuthService();

export const load: PageServerLoad = async ({ params }) => {
  // Checked WITHOUT consuming, so that opening the link does not spend it. A mail
  // client that prefetches the URL would otherwise burn the token before the person
  // reading the mail ever clicked.
  const { valid } = await svc.validateResetToken(params.token);
  return { valid };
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

    if (password.length < 8) return fail(400, { error: 'Password must be at least 8 characters.' });
    if (password !== confirm) return fail(400, { error: 'Passwords do not match.' });

    try {
      await svc.resetPassword({ token: event.params.token, newPassword: password });
    } catch (e: any) {
      const known: Record<string, string> = {
        INVALID_TOKEN: 'This reset link is not valid. Request a new one.',
        TOKEN_USED: 'This reset link has already been used. Request a new one.',
        TOKEN_EXPIRED: 'This reset link has expired. Request a new one.',
        // The account's password lives in a directory, so there is nothing here to
        // change. Setting one would create a credential the directory cannot revoke.
        DIRECTORY_MANAGED:
          'Your password is managed by your organisation. Change it where you normally ' +
          'would, or ask your IT administrator.'
      };
      if (known[e?.message]) return fail(400, { error: known[e.message] });
      console.error('[reset-password] reset failed:', e);
      return fail(500, { error: 'Something went wrong. Try again.' });
    }

    // Straight to login rather than signing them in. Same reasoning as invitation
    // acceptance: this route stays out of session handling, and the redirect proves the
    // password they just chose works.
    throw redirect(303, '/login?reset=1');
  }
};

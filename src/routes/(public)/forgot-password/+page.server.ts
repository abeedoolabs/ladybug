/**
 * Request a password reset. Generated once by `radish create admin` — safe to edit.
 *
 * THE RESPONSE IS THE SAME WHETHER OR NOT THE ADDRESS HAS AN ACCOUNT, and that is the
 * point of the page rather than a detail of it. `AuthService.forgotPassword` returns
 * `{ sent: true }` for an unknown address without touching the database, so this form
 * cannot be used to enumerate who has an account here. Anything that made the two cases
 * distinguishable — a different message, a visibly different response time, a redirect
 * to a different page — would undo that, so resist the temptation to be more helpful.
 *
 * The same applies to accounts whose password lives in a directory: `forgotPassword`
 * mails them a note explaining that their organisation holds the password, and returns
 * the identical shape. The page is not told which kind of account it just handled.
 *
 * RATE LIMITING IS EXPLICIT, for the reason spelled out in `invite/[token]`: the global
 * limiter in `@core/middleware/rate-limit` early-returns on anything not under `/api/`,
 * and this is a page action. Unthrottled, it is a mail cannon pointed at any address the
 * sender likes — the one abuse this endpoint uniquely enables.
 */
import type { Actions } from './$types';
import { fail } from '@sveltejs/kit';
import { AuthService } from '@services/auth.service';
import { rateLimit } from '@core/middleware/rate-limit';

const svc = new AuthService();

export const actions: Actions = {
  default: async (event) => {
    const limited = rateLimit(event, 'auth');
    if (limited) {
      return fail(429, { error: 'Too many attempts. Wait a minute and try again.' });
    }

    const form = await event.request.formData();
    const email = String(form.get('email') || '').trim();

    if (!email) return fail(400, { error: 'Enter your email address.' });

    try {
      await svc.forgotPassword({ email });
    } catch (e: any) {
      // A malformed address is the only thing the schema rejects, and it is worth
      // saying. Everything else is logged and reported as success: a failure here
      // would otherwise distinguish "this address has an account and something broke"
      // from "this address has no account".
      if (e?.name === 'ZodError') {
        return fail(400, { error: "That does not look like an email address." });
      }
      console.error('[forgot-password] request failed:', e);
    }

    return { sent: true };
  }
};

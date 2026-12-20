import type { PageServerLoad, Actions } from './$types';
import { redirect, fail } from '@sveltejs/kit';
import { AuthService } from '@generated/datalayer/services';
import { signSession } from '@generated/datalayer/core/auth/session';
// Where signing in lands. Configurable because the generated default is only right for an
// app whose landing page is useful to a signed-in user — notehub had changed both of these
// to '/dashboard' by hand, which is correct there and wrong as a default. Set
// `postLoginRedirect` in src/lib/admin-config.ts.
import { postLoginRedirect } from '$lib/admin-config.resolved';
// The other half of the `?redirect=` the generated guards attach. Imported rather than
// written here because this file is app-owned — an app that has customised its login page
// picks the fix up by regenerating the datalayer and changing two lines, instead of
// re-deriving the same-origin validation itself. See safeRedirect() for what it rejects.
import { redirectAfterLogin } from '@core/auth/route-guards';

const COOKIE = process.env.AUTH_USER_COOKIE || 'ladybug_uid';
const SECURE = process.env.NODE_ENV === 'production';

export const load: PageServerLoad = async ({ locals, url }) => {
  // Already signed in — nothing here to do. Still honours the redirect: arriving here with
  // a live session means following a "sign in to see this" link, and the answer is the
  // thing they wanted, not the dashboard.
  if (locals.auth?.principal?.type === 'user') {
    throw redirect(302, redirectAfterLogin(url, postLoginRedirect));
  }

  // Why somebody has been sent here, when they did not ask to sign in.
  // `invite/[token]` and `reset-password/[token]` both finish by redirecting to
  // `/login?invited=1` / `?reset=1`, and for most of this generator's life nothing read
  // either one — so redeeming an invitation or completing a password reset dropped you on
  // an unchanged sign-in form with no confirmation that it had worked.
  const notice = url.searchParams.has('invited')
    ? 'invited'
    : url.searchParams.has('reset')
      ? 'reset'
      : null;

  return { notice };
};

export const actions: Actions = {
  default: async ({ request, cookies, url }) => {
    const form = await request.formData();
    const email = form.get('email') as string;
    const password = form.get('password') as string;

    if (!email || !password) {
      return fail(400, { error: 'Email and password are required.', email });
    }

    try {
      const auth = new AuthService();
      const result = await auth.loginPassword({ email, password });

      // Set session cookie
      cookies.set(COOKIE, signSession(result.id), {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: SECURE,
        maxAge: 60 * 60 * 24 * 30 // 30 days
      });

      // The query string survives the POST because the form posts to the page's own URL,
      // so the parameter the link carried is still here.
      throw redirect(302, redirectAfterLogin(url, postLoginRedirect));
    } catch (err: any) {
      if (err.status === 302) throw err; // Re-throw redirects
      if (err.message === 'BAD_CREDENTIALS') {
        return fail(401, { error: 'Invalid email or password.', email });
      }
      // Config errors (missing SESSION_SECRET, DB down, etc.) — show a real error, not "wrong password"
      console.error('[login] unexpected error:', err);
      return fail(500, { error: 'Something went wrong. Check the server logs.', email });
    }
  }
};

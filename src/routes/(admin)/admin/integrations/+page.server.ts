import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { fromLocals } from '@core/auth/guard';
import { SettingService, ApiKeyService } from '@generated/datalayer/services';

/**
 * Live status for the integration cards.
 *
 * Each integration resolves in its OWN try/catch and degrades on its own. A card whose
 * status cannot be read shows nothing rather than taking the page down with it — the same
 * principle the health and search panels follow, and the reason this is not one query.
 *
 * Read from the same rows the runtime reads: the `ldap` Setting is what the LDAP adapter
 * resolves, the `email` Setting is what the mailer resolves. A badge derived from anything
 * else can claim a state the thing it describes disagrees with.
 */
export const load: PageServerLoad = async ({ locals }) => {
  // On `load`, not only on the actions. There are no actions on this page, and a read-only
  // page about which directory may verify a password is still an administrator's page.
  const auth = fromLocals(locals);
  if (!(auth?.roles ?? []).includes('ADMIN')) {
    throw error(403, 'Administrator access required.');
  }

  const status: Record<string, { label: string; tone: 'success' | 'warning' | 'ghost' | 'error' }> = {};

  // LDAP. Three states, and the middle one is the point: "configured but switched off" and
  // "never configured" look identical on a card that only knows a boolean.
  try {
    const raw: any = await new SettingService(auth).get('ldap');
    const cfg = typeof raw === 'string' ? JSON.parse(raw) : raw?.value ? JSON.parse(raw.value) : raw;
    if (cfg?.url && cfg?.enabled) status.ldap = { label: 'Enabled', tone: 'success' };
    else if (cfg?.url) status.ldap = { label: 'Configured, off', tone: 'warning' };
    else if (process.env.LDAP_URL) status.ldap = { label: 'Active (env)', tone: 'success' };
    else status.ldap = { label: 'Not configured', tone: 'ghost' };
  } catch {
    // Unreadable or malformed: say nothing rather than claim either state.
  }

  // SMTP. "Console only" rather than "Not configured", because mail does not fail without
  // it — it prints to the server log and is silently not delivered, which is the state an
  // operator most needs to recognise.
  try {
    const raw: any = await new SettingService(auth).get('email');
    const cfg = typeof raw === 'string' ? JSON.parse(raw) : raw?.value ? JSON.parse(raw.value) : raw;
    if (cfg?.host && cfg?.enabled !== false) status.smtp = { label: 'Sending', tone: 'success' };
    else if (cfg?.host) status.smtp = { label: 'Configured, off', tone: 'warning' };
    else if (process.env.SMTP_HOST) status.smtp = { label: 'Sending (env)', tone: 'success' };
    else status.smtp = { label: 'Console only', tone: 'ghost' };
  } catch {
    // As above.
  }

  // API keys. Counted as "would authenticate today" — not revoked, not expired — so the
  // badge does not imply access that revoked or expired keys no longer have.
  try {
    const result = await new ApiKeyService(auth).list({ limit: 200 });
    const now = Date.now();
    const active = (result.items ?? []).filter(
      (k: any) => !k.revoked && (!k.expiresAt || new Date(k.expiresAt).getTime() > now)
    ).length;
    status.apiKeys = active
      ? { label: `${active} active`, tone: 'success' }
      : { label: 'None active', tone: 'ghost' };
  } catch {
    // A role without `apikey:view:all` reaches this page legitimately; an empty badge is
    // the right answer, not a 403 for the whole page.
  }

  return { status };
};

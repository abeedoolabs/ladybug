/**
 * API keys.
 *
 * Every app that needed this built it by hand — notehub, CommerceHub and finhub each
 * carry their own page — so the capability existed everywhere and was generated nowhere.
 * This is the backport.
 *
 * It also exists because a key now carries the organisation it acts in, and a field
 * nothing can set is a field nobody uses. Unlike a browser request, a key needs no
 * resolver: the organisation is a property of the key.
 */
import type { PageServerLoad, Actions } from './$types';
import { fail, error } from '@sveltejs/kit';
import { fromLocals } from '@core/auth/guard';
import { ApiKeyService, OrgService } from '@generated/datalayer/services';

/**
 * SvelteKit's `error()`, not a bare throw: a plain Error carrying `status` is translated
 * by `load`, but inside a form action it surfaces as a 500 "Internal Error" — the request
 * was refused either way, and the status was lying about why.
 */
function requireAdmin(auth: any) {
  if (!(auth?.roles ?? []).includes('ADMIN')) error(403, 'Administrator access required.');
}

export const load: PageServerLoad = async ({ locals }) => {
  const auth = fromLocals(locals);
  requireAdmin(auth);

  const service = new ApiKeyService(auth);

  try {
    const result = await service.list({ limit: 100 });

    // The boundary entity scopes itself by your membership, so this list IS the set of
    // organisations you may issue a key for — no separate membership query, and no
    // way to offer one you do not belong to. assertIssuable() enforces the same rule on
    // the server; this just avoids presenting a choice that would be refused.
    const tenants = await new OrgService(auth)
      .list({ limit: 200 })
      .then((r: any) => (r.items || []).map((t: any) => ({ id: t.id, label: t.name ?? t.id })))
      .catch(() => []);

    return {
      items: result.items || [],
      tenants,
      // Only an operator may issue a key that spans. Reported so the control can be
      // hidden rather than offered and then refused.
      canSpan: (auth?.permissions ?? []).includes('system:admin') || (auth?.roles ?? []).includes('ADMIN'),
      error: null as string | null
    };
  } catch (err: any) {
    console.error('[admin/api-keys] failed to load:', err?.message);
    return { items: [], tenants: [], canSpan: false, error: err?.message ?? 'Unavailable' };
  }
};

export const actions: Actions = {
  create: async ({ request, locals }) => {
    const auth = fromLocals(locals);
    // Checked here as well as in `load`: a POST does not run the page's load, so without
    // this the action is unguarded even though the page rendering it is not.
    requireAdmin(auth);

    const fd = await request.formData();
    const name = String(fd.get('name') || '').trim();
    if (!name) return fail(400, { error: 'A name is required.' });

    const list = (key: string) =>
      String(fd.get(key) || '')
        .split(/[,\s]+/)
        .map((s) => s.trim())
        .filter(Boolean);

    const expiresRaw = String(fd.get('expiresAt') || '').trim();

    const input: Record<string, any> = {
      name,
      scopes: list('scopes'),
      permissions: list('permissions'),
      note: String(fd.get('note') || '').trim() || undefined,
      ...(expiresRaw ? { expiresAt: new Date(expiresRaw).toISOString() } : {})
    };

    // Three states, and they are not the same: a named organisation, a deliberate span,
    // or neither — which keeps the holder's whole membership, the behaviour every key had
    // before this field existed.
    const scope = String(fd.get('tenantScope') || 'none');
    if (scope === 'all') input.allTenants = true;
    else if (scope && scope !== 'none') input.tenantId = scope;

    try {
      const created = await new ApiKeyService(auth).create(input);
      // The one and only time the plaintext token exists outside the client's hands.
      return { ok: true, token: (created as any).token, name };
    } catch (err: any) {
      // assertIssuable() refuses a key that would exceed its issuer, and says which part
      // — surface that rather than a generic failure, because the message names the fix.
      return fail(400, { error: err?.message || 'Could not create the key.' });
    }
  },

  revoke: async ({ request, locals }) => {
    const auth = fromLocals(locals);
    requireAdmin(auth);

    const id = String((await request.formData()).get('id') || '');
    if (!id) return fail(400, { error: 'Missing key id.' });

    try {
      await new ApiKeyService(auth).remove(id);
      return { ok: true, revoked: true };
    } catch (err: any) {
      return fail(400, { error: err?.message || 'Could not revoke the key.' });
    }
  }
};

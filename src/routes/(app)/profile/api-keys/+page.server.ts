// Personal API keys: a key that acts as the signed-in person over /api/v1, in one org.
// Not to be confused with a project's client keys, which can only file reports.
import type { Actions, PageServerLoad } from './$types';
import { fail } from '@sveltejs/kit';
import { requireUser } from '@core/auth/route-guards';
import { ApiKeyService } from '@generated/datalayer/services';
import { activeOrgId, errorMessage, memberOrgIds } from '$lib/server/portal';

/** The form's value for "not pinned to one org". Not an org id. */
const ALL_ORGS = 'all';
const EXPIRY_DAYS = new Set([30, 90, 365]);

/** What the page may see of a key. tokenHash is never selected, and is not picked here either. */
function publicKey(k: any) {
  return {
    id: String(k.id ?? k._id),
    name: String(k.name ?? 'Unnamed key'),
    lastEight: String(k.lastEight ?? ''),
    tenantId: k.tenantId ? String(k.tenantId) : null,
    revoked: Boolean(k.revoked),
    createdAt: (k.createdAt as string) ?? null,
    lastUsedAt: (k.lastUsedAt as string) ?? null,
    expiresAt: (k.expiresAt as string) ?? null
  };
}

export const load: PageServerLoad = async ({ locals, url }) => {
  const auth = requireUser(locals);
  // list() already forces userId for everyone but ADMIN; passing it keeps a platform
  // admin's page to their own keys rather than the deployment's.
  const { items } = await new ApiKeyService(auth).list({ userId: auth.userId, limit: 200 });
  const keys = ((items ?? []) as any[])
    .map(publicKey)
    .sort((a, b) => Number(a.revoked) - Number(b.revoked) || String(b.createdAt).localeCompare(String(a.createdAt)));
  return { keys, baseUrl: url.origin };
};

export const actions: Actions = {
  create: async ({ locals, request }) => {
    // Guards THIS action: the layout's load has not run for a POST.
    const auth = requireUser(locals);
    const form = await request.formData();
    const name = String(form.get('name') ?? '').trim();
    const values = { name, tenantId: String(form.get('tenantId') ?? ''), expires: String(form.get('expires') ?? '') };
    if (!name) return fail(400, { values, error: 'Give the key a name, e.g. where it will live.' });

    // Pinned to one org by default. An unpinned key carries the holder's whole membership,
    // so joining another org later would quietly widen every key already issued.
    // assertIssuable() in the service is the real check; this one is for the message.
    let tenantId: string | undefined;
    if (values.tenantId === ALL_ORGS) tenantId = undefined;
    else if (values.tenantId) {
      if (!memberOrgIds(locals).includes(values.tenantId)) {
        return fail(400, { values, error: 'You do not belong to that organisation.' });
      }
      tenantId = values.tenantId;
    } else tenantId = activeOrgId(locals);

    const days = Number.parseInt(values.expires, 10);
    const expiresAt = EXPIRY_DAYS.has(days) ? new Date(Date.now() + days * 86_400_000).toISOString() : undefined;

    try {
      const created: any = await new ApiKeyService(auth).create({
        name,
        ...(tenantId ? { tenantId } : {}),
        ...(expiresAt ? { expiresAt } : {})
      });
      // The only time the plaintext exists outside the holder's hands; only its hash is kept.
      return { issued: { name, token: String(created.token ?? ''), tenantId: tenantId ?? null } };
    } catch (err) {
      return fail(400, { values, error: errorMessage(err, 'Could not create the key.') });
    }
  },

  revoke: async ({ locals, request }) => {
    const auth = requireUser(locals);
    const id = String((await request.formData()).get('id') ?? '');
    try {
      // The service checks ownership: anyone but ADMIN may revoke only their own keys.
      await new ApiKeyService(auth).revokeKey(id);
      return { revoked: true };
    } catch (err) {
      return fail(403, { error: errorMessage(err, 'Could not revoke the key.') });
    }
  }
};

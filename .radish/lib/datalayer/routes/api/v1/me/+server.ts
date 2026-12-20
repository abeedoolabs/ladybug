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
 * `GET /api/v1/me` — who is this request?
 *
 * The first call any API client makes, and for most of this project's life it 404'd:
 * `/api/v1/me/profile` existed and `/api/v1/me` did not. ladybug reported it as their very
 * first request against a new app.
 *
 * It answers the question that makes a 401 or a 403 debuggable from the outside — what
 * identity did my credential resolve to, and what is it allowed to do. Without it, a client
 * holding an API key has no way to ask what the key carries, and the only way to discover
 * that a key resolves to no tenant is to be refused by something that needs one.
 *
 * ## What it deliberately does not do
 *
 * It takes NO input. There is no id parameter and no way to ask about another principal —
 * the subject is whatever `verify.ts` resolved, so this endpoint cannot be turned into a
 * user-enumeration tool.
 *
 * It is not `/me/profile`. That returns the Profile entity, which may be null for a user who
 * has never saved one. This returns identity and authorisation, which always exist for an
 * authenticated caller.
 */
import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { fromLocals } from '@core/auth/guard';
import { RoleService } from '@services/role.service';
import { systemAuth } from '@core/auth/service-auth';
export const GET: RequestHandler = async ({ locals }) => {
  const auth = fromLocals(locals);
  // 401, not 403. A caller with no credential should be told to send one; a 403 tells it
  // not to bother. This is the same distinction the tenant partition now makes.
  if (auth.principalType === 'anonymous') {
    throw error(401, 'Authentication required.');
}
  const principal: any = auth.principal ?? {};
  // Resolved rather than echoed: `auth.permissions` holds what was attached directly (an
  // API key's own list), and a user's come from their roles. A client debugging a 403 needs
  // the effective set, which is the union.
  let permissions: string[] = [];
  try {
    const fromRoles = await new RoleService(systemAuth({ allTenants: true }))
      .resolvePermissionsForRoles(auth.roles || []);
    permissions = Array.from(new Set([...(auth.permissions || []), ...fromRoles])).sort();
} catch {
    // A role lookup failure must not make "who am I" unanswerable — the rest of the
    // response is what the request already resolved to and needs no database.
    permissions = Array.from(new Set(auth.permissions || [])).sort();
}
  const body: Record<string, unknown> = {
    principalType: auth.principalType,
    id: principal.id ?? auth.userId ?? null,
    roles: auth.roles || [],
    permissions,
    // Present only when the app declares a tenancy boundary. `tenants` is everything the
    // caller belongs to; `tenantId` is where this request is acting. An empty `tenants` is
    // the answer to "why am I being refused by everything" and is the reason this endpoint
    // is worth having.
    ...(principal.tenants !== undefined ? { tenants: principal.tenants } : {}),
    ...(principal.tenantId !== undefined ? { tenantId: principal.tenantId } : {}),
    ...(principal.allTenants !== undefined ? { allTenants: principal.allTenants } : {}),
    // Only when it differs from `roles`, which it does only under tenant-keyed roles.
    ...(principal.globalRoles !== undefined ? { globalRoles: principal.globalRoles } : {})
};
  if (auth.principalType === 'api') {
    body.apiKeyId = auth.apiKeyId ?? principal.id ?? null;
    body.scopes = auth.scopes || [];
    // The user a key acts for, when it is linked to one. Null is a real answer: an
    // unlinked key has no ownership context, which is why owner-scoped reads return
    // nothing for it.
    body.userId = principal.userId ?? auth.userId ?? null;
}
  if (auth.principalType === 'user' && principal.id) {
    // Two fields, read explicitly rather than by returning the row: a user document
    // carries `permissions`, `tenantId` and `registrationSource`, and "who am I" is not a
    // reason to hand any of them back. The id comes from the verified principal, never
    // from input, so this cannot read somebody else's record.
    try {
      const { UserModel } = await import('@core/models/user.model');
      const row: any = await UserModel.findById(String(principal.id))
        .select('email displayName authProvider isActive')
        .lean()
        .exec();
      if (row) {
        body.email = row.email ?? null;
        body.displayName = row.displayName ?? null;
        body.authProvider = row.authProvider ?? 'local';
        body.isActive = row.isActive !== false;
}
} catch {
      // The identity above is already the answer; a missing display name is not a failure.
}
}
  return json({ data: body });
};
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

import type { ServiceAuth } from './guard';
import type { RequestContext } from '../http/core/types';
import type { LocalsAuth } from './types';
/**
 * Creates ServiceAuth from RequestContext auth (for HTTP handlers)
 */
export function createServiceAuth(auth: RequestContext['auth']): ServiceAuth {
  return {
    principal: auth.principal,
    principalType: auth.principalType,
    userId: auth.userId,
    apiKeyId: auth.apiKeyId,
    roles: auth.roles,
    scopes: auth.scopes,
    permissions: auth.permissions || [],
    // Both branches of the previous ternary returned auth.userId. Collapsed rather than
    // guessed at: if an api-key principal should carry a different ownerId, that is a
    // decision to make deliberately, not to infer from dead code.
    ownerId: auth.userId,
    correlationId: auth.correlationId,
    // Same carry as createServiceAuthFromLocals. The fastify adapter builds its context
    // here, and a tenant that reaches SvelteKit but not fastify would be a partition that
    // depends on which HTTP adapter the app chose.
    tenantId: (auth.principal as any)?.tenantId,
    ...((auth.principal as any)?.allTenants === true ? { allTenants: true } : {}),
    globalRoles: (auth.principal as any)?.globalRoles ?? (auth as any).globalRoles ?? auth.roles
};
}
/**
 * THE converter from SvelteKit `locals.auth` to `ServiceAuth`.
 *
 * Single source of truth: `fromLocals()` in ./guard delegates here, and the guards in
 * ./route-guards call it after their checks. There were previously two independent
 * implementations of this conversion that disagreed on `permissions` and `scopes` — a
 * silent divergence in an auth path, which is the worst place to have one.
 *
 * Throws when there is no principal. Callers that must tolerate anonymous — a public page,
 * for instance — should use `fromLocals()`, which returns an ANONYMOUS ServiceAuth instead.
 */
export function createServiceAuthFromLocals(auth: LocalsAuth): ServiceAuth {
  if (!auth || !auth.principal) {
    throw new Error('Authentication required');
}
  const principal = auth.principal;
  const principalType = principal.type;
  const userId = principalType === 'user' ? principal.id : (principal.type === 'api' && 'userId' in principal ? principal.userId : undefined);
  const apiKeyId = principalType === 'api' ? principal.id : undefined;
  // Direct permissions: the PRINCIPAL first, then `auth`.
  //
  // Order matters and is not arbitrary. `verify.ts` writes an API key's permissions onto
  // the principal, while `toLocalsAuth` does not copy them onto `auth` — so reading `auth`
  // alone silently drops every API key's permissions. Reading the principal alone ignores
  // an application whose hook computes permissions at the edge. Both are real, so both are
  // consulted.
  //
  // This also closes a divergence: the two converters that used to exist disagreed here —
  // one hardcoded [] for users, the other read the principal — so two call sites in the
  // same app could reach different conclusions with nothing logged.
  //
  // Services union this with role-derived permissions, so [] is a safe floor, not a
  // denial.
  const permissions =
    (principal as any)?.permissions ??
    (auth as any).permissions ??
    [];
  // The active tenant, principal first then `auth`, for the same reason as permissions
  // above: verify.ts writes it onto the principal, while an app's hook may set it on
  // `locals.auth` directly. Reading one alone silently drops the other.
  //
  // This is the line notehub's appAuth() existed to supply. Without it `auth.tenantId`
  // was never populated for a user, so tenantScopeForRepo() always fell back to the whole
  // membership set and adminSpan() treated every ADMIN as spanning every tenant.
  const tenantId = (principal as any)?.tenantId ?? (auth as any).tenantId;
  const allTenants = (principal as any)?.allTenants ?? (auth as any).allTenants;
  // Principal first then `auth`, as above, and falling back to `roles` rather than to []:
  // a flat roles array IS global, so that is exact for an app that has not opted into
  // tenant-keyed roles, while [] would refuse a real platform admin on an older datalayer.
  const globalRoles = (principal as any)?.globalRoles ?? (auth as any).globalRoles ?? auth.roles;
  return {
    principal,
    principalType,
    userId,
    apiKeyId,
    roles: auth.roles,
    scopes: auth.scopes,
    permissions,
    ownerId: principalType === 'user' ? principal.id : userId,
    correlationId: (auth as any).correlationId,
    tenantId,
    ...(allTenants === true ? { allTenants: true } : {}),
    globalRoles
};
}
/**
 * Creates a system-level ServiceAuth for internal operations.
 *
 * Grants system:admin, which bypasses all permission checks. Prefer user-context auth
 * whenever a user is available.
 *
 * @param userId - Optional user ID to associate with the operation (for audit trails)
 */
/**
 * A principal for background work — sync, imports, migrations, cron, job handlers.
 *
 * ## Tenancy
 *
 * A system principal is the PLATFORM acting, not a member of any tenant, so it is
 * deliberately not resolved through the membership lookup. `userId` here is the literal
 * string "system" unless a real id is supplied, and asking Mongo to `findById("system")`
 * raises a CastError — which is exactly how this broke: every background write on a
 * partitioned entity failed, with an error naming a scope field rather than the cause.
 *
 * - **Reads must declare their reach.** `systemAuth({ tenantId })` acts inside one tenant;
 *   `systemAuth({ allTenants: true })` genuinely spans them, which is the named and
 *   greppable cross-tenant path. Neither means a 403, rather than a silent read of
 *   everything.
 * - **Writes require a tenant.** A row has to belong somewhere. Pass one:
 *   `systemAuth({ tenantId })`. Without it a write throws and says so, instead of
 *   creating the orphan the whole stamping mechanism exists to prevent.
 *
 * Accepts the original positional form so existing callers are unaffected.
 */
export function systemAuth(
  userIdOrOptions?: string | { userId?: string; tenantId?: string; allTenants?: boolean; correlationId?: string },
    correlationId?: string
): ServiceAuth {
  const o = typeof userIdOrOptions === 'string' || userIdOrOptions === undefined
    ? { userId: userIdOrOptions, correlationId }
    : userIdOrOptions;
  return {
    principalType: 'user',
    userId: o.userId || 'system',
    roles: ['ADMIN'],
    scopes: [],
    permissions: ['system:admin'],
    ownerId: o.userId || 'system',
    correlationId: o.correlationId ?? correlationId,
    // Marks this as the platform rather than a tenant member. Read as "do not try to
    // resolve my tenants from a user record" — not as "ignore the boundary": writes still
    // demand an explicit tenant.
    systemPrincipal: true,
    tenantId: o.tenantId,
    // Reads across every tenant. Declared, never a default — a job that forgets its
    // tenant must fail, not quietly read the whole platform.
    allTenants: o.allTenants === true
};
}
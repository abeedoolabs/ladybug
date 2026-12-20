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

// packages/server/auth/types.ts
export type UserPrincipal = {
  type: 'user';
  id: string;
  roles: string[];
  /**
   * Tenants this principal belongs to, resolved ONCE at the edge.
   *
   * Deliberately generic: the blueprint's membership field may be `tenantId`, `orgIds` or
   * anything else, and only the generator knows which. Resolving it here rather than in
   * the service means zero extra queries (the user document is already loaded to read
   * roles), one source of truth, and no async in the partition path.
   *
   * Absent when the app declares no tenancy boundary. Empty when the user belongs to no
   * tenant — which denies rather than permits.
   */
  tenants?: string[];
  /**
   * The tenant this request is acting in — one of `tenants`, not the set.
   *
   * Resolved at the edge by the app (subdomain, path segment, session claim) and set on
   * `locals.auth.tenantId`. Narrows the partition, and selects which roles apply when
   * `User.roles` is keyed by tenant.
   */
  tenantId?: string;
  /**
   * The roles held in EVERY tenant — the `global` bucket alone.
   *
   * `roles` is "what you hold right now, here": `global ∪ roles[activeTenant]`, flattened
   * at the edge so that nothing downstream has to know roles became conditional. That
   * flattening is right for the forty-odd `roles.includes(...)` sites, and wrong for the
   * handful of operations that are not scoped to a tenant at all — a backup, a restore,
   * the global role editor. Those read the whole platform or write to it, so the question
   * they must ask is "are you an admin of the PLATFORM", and `roles` cannot answer it:
   * an org admin and a platform admin are the same string by the time it arrives.
   *
   * A flat `User.roles` array is global by definition, so this equals `roles` for every
   * app that has not opted into tenant-keyed roles.
   *
   * Use `isPlatformAdmin()` / `requirePlatformAdmin()` from `@core/auth/route-guards`
   * rather than reading this directly — the fallback for an older datalayer lives there.
   */
  globalRoles?: string[];
};
export type ApiPrincipal = {
  type: 'api';
  id: string;          // api key id (or userId if you prefer)
  userId?: string;     // linked user (optional)
  roles: string[];     // include 'API' and/or user roles
  scopes?: string[];   // from ApiKey.scopes
  permissions?: string[]; // from ApiKey.permissions
  /** Tenants of the user this key acts for — see UserPrincipal.tenants. */
  tenants?: string[];
  /**
   * The tenant this key acts in. Unlike a browser request, a key does not need a resolver
   * — it is a property of the key itself. See ApiKey.tenantId.
   */
  tenantId?: string;
  /** This key deliberately spans every tenant. See ApiKey.allTenants. */
  allTenants?: boolean;
  /** See UserPrincipal.globalRoles. Resolved from the linked user's global bucket. */
  globalRoles?: string[];
};
export type Principal = UserPrincipal | ApiPrincipal;
export type LocalsAuth = {
  principal?: Principal;
  roles: string[];
  scopes: string[];
  /** The active tenant, carried from the principal so services do not re-derive it. */
  tenantId?: string;
  /** Set only by a key or principal that declares it spans. */
  allTenants?: boolean;
  /** See UserPrincipal.globalRoles — carried so a route need not reach into the principal. */
  globalRoles: string[];
  is: (role: string) => boolean;
  has: (scope: string) => boolean;
  requireRole: (role: string) => void;
  requireScope: (scope: string) => void;
};
export function toLocalsAuth(principal?: Principal): LocalsAuth {
  const roles = principal?.roles ?? [];
  const scopes = (principal as ApiPrincipal | undefined)?.scopes ?? [];
  return {
    principal,
    roles,
    scopes,
    // Carried, not re-derived. The principal is where the active tenant was resolved;
    // anything downstream that works it out again is a second answer waiting to differ.
    //
    // `tenantId` is declared on both members so a plain read narrows fine. `allTenants`
    // is an api-key concept only, hence the `in` check — NOT an intersection cast, which
    // collapses two discriminated unions to `never` and makes every property an error.
    tenantId: principal?.tenantId,
    allTenants: principal && 'allTenants' in principal ? principal.allTenants : undefined,
    // Carried, not re-derived, for the same reason as tenantId. Falls back to `roles`
    // rather than to [] when the principal predates this field: a flat roles array IS
    // global, so the fallback is exact for every app that has not opted into
    // tenant-keyed roles, while [] would refuse a real platform admin.
    globalRoles: (principal as any)?.globalRoles ?? roles,
    is: (r) => roles.includes(r),
    has: (s) => scopes.includes(s),
    requireRole: (r) => { if (!roles.includes(r)) throw new Response('Forbidden', { status: 403 }); },
    requireScope: (s) => { if (!scopes.includes(s)) throw new Response('Forbidden', { status: 403 }); }
};
}
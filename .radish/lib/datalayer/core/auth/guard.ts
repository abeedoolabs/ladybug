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

import type { Principal } from './types';
import { createServiceAuthFromLocals } from './service-auth';
import { PermissionRegistry } from './permissions';
export type ServiceAuth = {
  principal?: Principal;
  principalType: 'user' | 'api' | 'anonymous';
  userId?: string;
  apiKeyId?: string;
  roles: string[];
  scopes: string[];
  permissions: string[]; // Combined permissions from roles and direct permissions
  ownerId?: string;
  correlationId?: string; // request correlation ID for tracing
  /**
   * The tenant this request is acting in — a partition, not a permission.
   *
   * Resolved and validated ONCE at the edge (hooks.server.ts) against the caller's
   * membership, then carried here. Services must NOT derive it from the user: a user may
   * belong to several tenants and only the request knows which one is active.
   *
   * Absent on a partitioned entity is an error, not "show everything" — see
   * applyTenantPartition() in _base.service.ts.
   */
  tenantId?: string;
  /**
   * True for principals built by systemAuth() — background work with no human behind it.
   *
   * Tenancy treats these as the platform: reads are unconfined, writes still require an
   * explicit tenantId. Set only by systemAuth(); a request principal never carries it.
   */
  systemPrincipal?: boolean;
  /**
   * Set by systemAuth({ allTenants: true }). Declares that background work genuinely
   * reads across every tenant. Read-side only — a write still names one tenant.
   */
  allTenants?: boolean;
  /**
   * Roles held in EVERY tenant — see UserPrincipal.globalRoles.
   *
   * `roles` is tenant-relative under tenant-keyed roles (`global ∪ roles[activeTenant]`),
   * so it cannot answer "does this caller administer the PLATFORM" — an org admin holds
   * the same 'ADMIN' string. Carried by `createServiceAuthFromLocals`, which this file's
   * `fromLocals` delegates to, so a service can ask that question as well as a route.
   */
  globalRoles?: string[];
};
/** The ServiceAuth an unauthenticated caller gets. Denied everywhere by role. */
function anonymousAuth(): ServiceAuth {
  return { principalType: 'anonymous', roles: ['ANONYMOUS'], scopes: [], permissions: [] };
}
/**
 * Convert `locals` to ServiceAuth, tolerating anonymous.
 *
 * Delegates to `createServiceAuthFromLocals` — the single source of truth — and only adds
 * the anonymous fallback, which that function deliberately throws on.
 *
 * This was a second, independent implementation of the same conversion, and the two
 * disagreed: it read direct permissions off the PRINCIPAL (`p.permissions`), which
 * verify.ts never sets for a user, while the canonical converter reads them off `auth`.
 * Nothing broke, because nothing populates them today — but an auth path with two answers
 * is a defect waiting for a field to be filled in.
 *
 * **Prefer `@core/auth/route-guards`** for anything that must be protected: `requireAuth`,
 * `requireUser` and `requireRole` fail with the correct HTTP status. This function does not
 * guard, it converts — using it alone on a protected page silently admits anonymous.
 */
export function fromLocals(locals: any): ServiceAuth {
  if (!locals?.auth?.principal) return anonymousAuth();
  try {
    return createServiceAuthFromLocals(locals.auth);
} catch {
    // Only reachable if the principal disappears between the check and the call.
    return anonymousAuth();
}
}
export class Guard {
  constructor(private a: ServiceAuth) {}
  requireSignedIn() {
    if (this.a.principalType === 'anonymous') {
      const e: any = new Error('UNAUTHORIZED');
      e.status = 401;
      throw e;
}
}
  requireUser() {
    this.requireSignedIn();
    if (this.a.principalType !== 'user') {
      const e: any = new Error('FORBIDDEN');
      e.status = 403;
      throw e;
}
}
  // Legacy role check (maintained for compatibility)
  requireRole(role: string) {
    this.requireSignedIn();
    if (!this.a.roles.includes(role)) {
      const e: any = new Error('FORBIDDEN');
      e.status = 403;
      throw e;
}
}
  requireScope(scope: string) {
    this.requireSignedIn();
    if (!this.a.scopes.includes(scope)) {
      const e: any = new Error('FORBIDDEN');
      e.status = 403;
      throw e;
}
}
  // New permission-based checks (services should use BaseService.hasPermission instead)
  requirePermission(permission: string) {
    this.requireSignedIn();
    // Permission may not exist in registry (custom or dynamic permissions are valid)
    // Note: This guard method is for fallback only
    // Services should use BaseService.hasPermission() for full role resolution
    const userPermissions = this.a.permissions || [];
    // Check if user has permission using registry's wildcard matching
    if (PermissionRegistry.matches(permission, userPermissions)) return;
    const e: any = new Error('FORBIDDEN');
    e.status = 403;
    throw e;
}
  // Check permission with ownership context
  requirePermissionForOwn(entityAction: string, itemOwnerId?: string) {
    this.requireSignedIn();
    const [entity, action] = entityAction.split(':');
    const ownPermission = `${entity}:${action}:own`;
    const allPermission = `${entity}:${action}:all`;
    // If user has 'all' permission, allow
    if (this.hasPermission(allPermission)) return;
    // If user has 'own' permission and owns the item, allow
    if (this.hasPermission(ownPermission)) {
      if (this.a.ownerId && itemOwnerId && this.a.ownerId === itemOwnerId) return;
}
    const e: any = new Error('FORBIDDEN');
    e.status = 403;
    throw e;
}
  // Helper to check if user has permission (with wildcard support)
  hasPermission(permission: string): boolean {
    if (!this.a.permissions) return false;
    // Ensure permissions array exists (defensive check)
    const userPermissions = this.a.permissions || [];
    // Use registry's wildcard matching
    return PermissionRegistry.matches(permission, userPermissions);
}
  // Check if user can access own resources
  requireOwnership(ownerIdToCheck?: string) {
    this.requireSignedIn();
    if (!this.a.ownerId || !ownerIdToCheck || this.a.ownerId !== ownerIdToCheck) {
      const e: any = new Error('FORBIDDEN');
      e.status = 403;
      throw e;
}
}
  // Legacy compatibility: owner or role check
  requireOwnerOr(role: string, ownerIdToCheck?: string) {
    this.requireSignedIn();
    const isOwner = !!this.a.ownerId && !!ownerIdToCheck && this.a.ownerId === ownerIdToCheck;
    if (isOwner) return;
    if (this.a.roles.includes(role)) return;
    const e: any = new Error('FORBIDDEN');
    e.status = 403;
    throw e;
}
}
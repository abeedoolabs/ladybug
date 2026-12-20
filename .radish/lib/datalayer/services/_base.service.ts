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

import type { ServiceAuth } from '@core/auth/guard';
import { Guard } from '@core/auth/guard';
import { createError } from '@core/util/errors';
/**
 * One inverse relation: the children of this entity reachable through a foreign key.
 *
 * `load` is a function returning the child service class, not the class itself, so the
 * import is lazy — a generated service importing its children eagerly would be a cycle,
 * since the child's own relations point back. The specifier inside it is always a literal;
 * a generated module that COMPUTES an import path is the defect that broke an app's vite
 * build with ENOENT and shipped through four releases.
 */
export interface ChildRelation {
  foreignField: string;
  justOne: boolean;
  load: () => Promise<any>;
}
import { createLogger } from '@datalayer/telemetry/logger';
export class BaseService {
  protected guard: Guard;
  protected auth: ServiceAuth;
  private _resolvedPermissions: string[] | null = null;
  private _roleService: any = null; // Import dynamically to avoid circular deps
  private _telemetry: any = null;
  constructor(auth: ServiceAuth) {
    this.auth = auth;
    this.guard = new Guard(auth);
}
  /**
   * Wrap a service operation with telemetry instrumentation.
   * Tracks duration, success/failure, entity, and action — reports to the
   * global telemetry adapter. Failures in telemetry itself are silently
   * swallowed so they never break service operations.
   */
  protected async instrument<T>(action: string, fn: () => Promise<T>): Promise<T> {
    const start = Date.now();
    let success = true;
    let errorMsg: string | undefined;
    // Carried through so an adapter can tell a refusal from a fault. An AppError knows its
    // own status; anything else is a genuine 500 as far as this layer can tell.
    let errorStatus: number | undefined;
    let errorCode: string | undefined;
    try {
      return await fn();
} catch (err: any) {
      success = false;
      errorMsg = err.message;
      // An AppError knows its own status. A ZodError does not, and it is BY FAR the most
      // common failure a service sees — every malformed request — so leaving it unlabelled
      // would have left the loudest category still logging at ERROR. The HTTP adapter maps
      // it to 400; the same mapping has to be visible here, where the only thing in hand is
      // the exception. Duck-typed rather than imported, exactly as the adapter does it, so
      // the service layer takes no dependency on zod to classify a log line.
      const isZod = err?.name === 'ZodError' && Array.isArray(err?.issues);
      errorStatus = typeof err?.status === 'number' ? err.status : isZod ? 400 : undefined;
      errorCode = typeof err?.code === 'string' ? err.code : isZod ? 'VALIDATION_ERROR' : undefined;
      throw err;
} finally {
      try {
        if (!this._telemetry) {
          const mod = await import('../telemetry');
          this._telemetry = mod.getTelemetry();
}
        let entity = 'unknown';
        try { entity = this.getEntityName(); } catch { /* base class throws */ }
        this._telemetry.trackServiceCall({
          entity,
    action,
    duration: Date.now() - start,
    success,
    error: errorMsg,
    status: errorStatus,
    code: errorCode,
    correlationId: this.auth.correlationId,
    userId: this.auth.userId,
    timestamp: new Date()
});
} catch {
        // Telemetry failure must never break the service
}
}
}
  /**
   * Get the effective ownerId for queries - handles both user and API key contexts
   */
  protected getOwnerId(): string | undefined {
    return this.auth.ownerId;
}
  /**
   * Get ownerId or throw if not available
   */
  protected ownerIdOrThrow(): string {
    const id = this.auth.ownerId;
    if (!id) {
      throw createError.unauthorized();
}
    return id;
}
  /**
   * Merge ownerId if absent; handle API key edge cases
   */
  protected withOwner<T extends Record<string, any>>(data: T): T & { ownerId: string } {
    const has = !!data.ownerId;
    const derived = this.auth.ownerId;
    if (derived) return has ? data as T & { ownerId: string } : { ...data, ownerId: derived };
    // no derived owner → must be admin and must supply ownerId
    this.guard.requireRole('ADMIN');
    if (!has) {
      throw createError.ownerRequired();
}
    return data as T & { ownerId: string };
}
  /**
   * Stamp the active tenant onto a document being written.
   *
   * The write-side mirror of applyTenantPartition(). Without it a partitioned app creates
   * rows with no tenant, and read-side partitioning alone is half a feature: the orphans
   * are invisible to every query, so they accumulate silently until someone writes a
   * backfill utility. That has happened more than once across this fleet, which is the
   * evidence that "the creator will notice the row is missing" does not hold — seeds,
   * imports, migrations, background jobs and API clients do not notice, and
   * a `tenancy: "optional"` entity does not even hide the row.
   *
   * OVERRIDES rather than defaults, unlike withOwner above. A caller-supplied tenant must
   * never survive into the document or a request can create records inside another
   * tenant — the write-side mirror of "a caller-supplied value must never widen the
   * partition".
   *
   * ## What `tenancy: "optional"` writes
   *
   * A tenant-less row is legal for this entity, so a principal that belongs to no tenant
   * writes one instead of being refused. A principal that DOES belong to a tenant is still
   * stamped with it: "optional" means a row may have no tenant, not that a member's writes
   * become shared. Creating a shared row is therefore a deliberate act by a principal with
   * no tenant to be stamped with, never a side effect of forgetting one.
   *
   * The hazard this accepts, stated because it is real: a background job that forgot its
   * `systemAuth({ tenantId })` writes a shared row rather than failing. For a REQUIRED
   * entity that is still a throw, which is where the risk actually lives — an entity
   * declaring `optional` has said in its blueprint that rows belonging to nobody are a
   * legitimate shape, and seeds, imports and migrations are the callers that need to
   * write them.
   */
  /**
   * A tenant-less document for an `optional` entity — with any caller-supplied tenant
   * STRIPPED.
   *
   * `return data` is the wrong answer here and was the first one written: it hands back
   * whatever the caller put in the payload, so a principal belonging to NO tenant could
   * place a row inside any tenant by naming it. Exactly what this method's contract
   * forbids — "a caller-supplied tenant must never survive into the document" — and
   * reachable through the ordinary create route, because a declared tenant field is in the
   * create contract. Caught by a test written from the contract rather than from the
   * implementation.
   */
  private withoutTenant<T extends Record<string, any>>(data: T, field: string): T {
    if (!(field in data)) return data;
    const { [field]: _supplied, ...rest } = data as Record<string, any>;
    return rest as T;
}
  protected withTenant<T extends Record<string, any>>(data: T): T {
    const field = this.getTenantField();
    if (!field) return data;
    if ((this.auth as any)?.systemPrincipal) {
      const only = (this.auth as any)?.tenantId as string | undefined;
      // A system principal belongs to no tenant, and for an optional entity that is a
      // legal row rather than a missing value. This is the path a seed or an import takes.
      if (!only && this.tenantIsOptional()) return this.withoutTenant(data, field);
      if (!only) {
        throw createError.invalidOperation(
          `Background work must name the tenant it writes to: systemAuth({ tenantId }). ` +
          '(allTenants is a read-only declaration; a row belongs to exactly one tenant.) ' +
          `This entity is partitioned by "${field}", and a system principal belongs to no ` +
          'tenant, so there is nothing to infer.'
        );
}
      return { ...data, [field]: only };
}
    const set = this.tenantSet();
    // A write needs exactly one tenant, even though a read spans the set. Unambiguous
    // when the caller belongs to one; otherwise the app must designate which, because
    // guessing silently files the record in the wrong place.
    const designated = (this.auth as any)?.tenantId as string | undefined;
    let target: string | undefined;
    if (designated) {
      // Must be one of yours — a supplied value may choose among your tenants, never
      // place a record outside them.
      if (!set.includes(String(designated))) {
        throw createError.forbidden('Cannot create records in a tenant you do not belong to.');
}
      target = String(designated);
} else if (set.length === 1) {
      target = set[0];
}
    if (!target) {
      // No tenant to stamp. For an optional entity the row simply has none — the caller is
      // not a member of anything, so there is nothing to file it under and nothing to
      // guess. The read path matches it back through the same `null`.
      if (!set.length && this.tenantIsOptional()) return this.withoutTenant(data, field);
      if (!set.length) this.refuseNoTenant(field);
      throw createError.invalidOperation(
        `You belong to ${set.length} tenants; set locals.auth.tenantId to choose which one this record belongs to.`
      );
}
    // Overrides: a caller-supplied field value must never place the row elsewhere.
    return { ...data, [field]: target };
}
  /**
   * Is this caller unauthenticated?
   *
   * `principalType` is set by `verify.ts`; `systemAuth()` and every real principal carry
   * one. Absent is treated as NOT anonymous, because a hand-built auth object in app code
   * is a trusted caller rather than a public request — the opposite default would turn
   * every such call into a 401.
   */
  protected isAnonymous(): boolean {
    return (this.auth as any)?.principalType === 'anonymous';
}
  /**
   * Refuse a tenant-partitioned operation, saying WHICH thing is missing.
   *
   * ladybug reported this: an unauthenticated `GET /api/v1/deliveries` came back 403 "you
   * belong to no tenant", which reads as an organisation-membership problem and sent them
   * looking at their org setup instead of at the missing `Authorization` header.
   *
   * The tenant partition is applied BEFORE the four access layers — deliberately, because
   * the `hasViewAll` early return would otherwise hand an admin every tenant's rows — so an
   * anonymous caller reaches this guard before `requireSignedIn()` ever runs. The ordering
   * is right and the diagnosis was wrong, which is the same distinction this file already
   * insists on one line below: absence and permission must never share a representation.
   * Neither must absence of a CREDENTIAL and absence of a tenant.
   *
   * Both still refuse. A 401 tells a client to send credentials; a 403 tells it not to
   * bother.
   */
  protected refuseNoTenant(field: string): never {
    if (this.isAnonymous()) {
      throw createError.unauthorized(
        'Authentication required. This endpoint is partitioned by tenant, and an ' +
        'unauthenticated request belongs to none — send credentials.'
      );
}
    throw createError.forbidden(
      `This entity is partitioned by "${field}" and you belong to no tenant.`
    );
}
  /**
   * Apply owner scoping to criteria (for services that filter by ownership)
   */
  protected applySafeOwnerScope(criteria: any): any {
    const isAdmin = this.auth.roles.includes('ADMIN');
    if (isAdmin) {
      // Admins can see all - don't force owner scoping
      return criteria;
}
    const ownerId = this.getOwnerId();
    if (!ownerId) {
      // No ownership context - API keys without linked users, etc.
      // Return criteria that will match nothing for safety
      return { ...criteria, ownerId: '__no_owner__' };
}
    return { ...criteria, ownerId };
}
  /**
   * Create entity with explicit owner (for imports/admin operations)
   * Reduces code duplication across services
   */
  protected async createWithExplicitOwner<TInput, TEntity>(
    input: unknown,
    ownerId: string,
    parseFunction: (input: unknown) => TInput,
    processFunction?: (data: TInput) => Promise<TInput> | TInput
  ): Promise<TEntity> {
    this.guard.requireSignedIn();
    // Require admin permission to create with explicit owner
    const hasAdmin = await this.hasPermission('system:admin');
    if (!hasAdmin) {
      throw createError.forbidden();
}
    // Validate business data
    const data = await this.enforceWritePolicy(
      parseFunction(input) as Record<string, any>
    ) as TInput;
    // Process data if needed (for secret keys, etc.)
    const processedData = processFunction ? await processFunction(data) : data;
    // Add explicit owner, then stamp the tenant. Tenant last: it overrides, so a
    // caller-supplied value cannot place the row in another tenant.
    const withOwner = this.withTenant({ ...processedData, ownerId });
    // Import resolveMacros dynamically to avoid circular dependencies
    const { resolveMacros } = await import('@core/util/defaults');
    const resolved = resolveMacros(withOwner, { userId: ownerId });
    return (this as any).repo.create(resolved);
}
  /**
   * Get resolved permissions for the current user (with caching)
   */
  protected async getResolvedPermissions(): Promise<string[]> {
    if (this._resolvedPermissions) {
      return this._resolvedPermissions;
}
    // Start with any direct permissions (e.g., from API keys)
    const directPermissions = this.auth.permissions || [];
    // If no roles, return just the direct permissions
    if (!this.auth.roles || this.auth.roles.length === 0) {
      this._resolvedPermissions = directPermissions;
      return this._resolvedPermissions;
}
    try {
      // Lazy load RoleService to avoid circular dependencies
      if (!this._roleService) {
        const { RoleService } = await import('./role.service');
        this._roleService = new RoleService(this.auth);
}
      // Resolve role-based permissions
      const rolePermissions = await this._roleService.resolvePermissionsForRoles(this.auth.roles);
      // Merge direct permissions with role-based permissions (union, no duplicates)
      this._resolvedPermissions = [...new Set([...directPermissions, ...rolePermissions])];
      return this._resolvedPermissions;
} catch (error) {
      createLogger(this.auth.correlationId).error('Error resolving permissions', { error: (error as Error).message });
      this._resolvedPermissions = directPermissions; // Fallback to direct permissions only
      return this._resolvedPermissions;
}
}
  /**
   * Check if user has a specific permission
   */
  /**
   * Admin-level gate: the permission the roles blueprint grants, OR the ADMIN role.
   *
   * Both halves are required, and each alone is wrong:
   *
   * - Permission alone locks admins out. `builtin.roles.json` ships ADMIN with an EMPTY
   *   permission list, so any app that has not written its own roles.json would lose all
   *   administrative access the moment these checks became permission-based.
   * - Role alone ignores the blueprint. That is the bug this replaces: every method below
   *   demanded the literal ADMIN role and never consulted `<entity>:view:all`, so an app
   *   granting `profile:view:all` to AUTHENTICATED still got a 403 — and because callers
   *   tend to `.catch(() => ({ items: [] }))`, it surfaced as empty data rather than as a
   *   permission error. oneTomy saw every post author render as "Unknown".
   *
   * Widening, like the other access layers: either path grants.
   */
  protected async canAdminister(permission: string): Promise<boolean> {
    if (this.auth?.roles?.includes('ADMIN')) return true;
    return this.hasPermission(permission);
}
  /** Throwing form of canAdminister(). */
  protected async requireAdminOr(permission: string): Promise<void> {
    if (!(await this.canAdminister(permission))) {
      throw createError.forbidden(
        `Requires the ADMIN role or the "${permission}" permission.`
      );
}
}
  protected async hasPermission(permission: string): Promise<boolean> {
    const permissions = await this.getResolvedPermissions();
    // Use the same wildcard matching logic as PermissionRegistry
    const { PermissionRegistry } = await import('@core/auth/permissions');
    return PermissionRegistry.matches(permission, permissions);
}
  /**
   * Check if user has permission with field-value context
   */
  protected async hasPermissionWithContext(
    permission: string,
    recordContext?: Record<string, any>
  ): Promise<boolean> {
    const permissions = await this.getResolvedPermissions();
    const { PermissionRegistry } = await import('@core/auth/permissions');
    return PermissionRegistry.matchesWithContext(permission, permissions, recordContext);
}
  /**
   * Filter records based on field-conditional permissions
   */
  protected async applyFieldPermissionFilter(
    records: any[],
    requiredPermission: string
  ): Promise<any[]> {
    const userPermissions = await this.getResolvedPermissions();
    const { PermissionRegistry } = await import('@core/auth/permissions');
    return records.filter(record =>
      PermissionRegistry.matchesWithContext(requiredPermission, userPermissions, record)
    );
}
  /**
   * Build database query filters based on field-conditional permissions
   * Returns MongoDB-style query conditions
   */
  protected async buildPermissionQuery(
    entity: string,
    action: string,
    scope?: 'own' | 'all'
  ): Promise<any> {
    const userPermissions = await this.getResolvedPermissions();
    const { PermissionRegistry } = await import('@core/auth/permissions');
    // Check if user has unrestricted access
    const basePermission = scope ? `${entity}:${action}:${scope}` : `${entity}:${action}`;
    if (PermissionRegistry.matches(basePermission, userPermissions)) {
      return {}; // No additional restrictions needed
}
    // Build OR conditions for field-specific permissions
    const orConditions: any[] = [];
    for (const permission of userPermissions) {
      const parsed = PermissionRegistry.parsePermissionKey(permission);
      if (!parsed || parsed.entity !== entity || parsed.action !== action) {
        continue;
}
      // If this is a field-conditional permission
      if (parsed.field && parsed.value !== undefined) {
        // Check scope compatibility
        if (!scope || !parsed.scope || scope === parsed.scope) {
          orConditions.push({
            [parsed.field]: parsed.value
});
}
}
}
    // If no field-conditional permissions found, deny access
    if (orConditions.length === 0) {
      return { _id: { $exists: false } }; // Query that matches nothing
}
    // Apply ownership scoping if needed
    if (scope === 'own') {
      const ownerId = this.getOwnerId();
      if (ownerId) {
        orConditions.forEach(condition => {
          condition.ownerId = ownerId;
});
}
}
    return orConditions.length === 1 ? orConditions[0] : { $or: orConditions };
}
  // ========================================
  // Grant-Based Access Control (Layer 3)
  // ========================================
  // Resolution order: 1. RBAC → 2. Ownership → 3. Grants
  /** Lazy-loaded Grant model (imported directly to avoid Vite ESM multi-instance issues) */
  private _grantModel: any = undefined; // undefined = not loaded, null = not available
  private async getGrantModel(): Promise<any> {
    if (this._grantModel !== undefined) return this._grantModel;
    try {
      const mod = await import('@core/models/grant.model');
      // `as any`: the module has a named export only, so `.default` is a type error
      // even though the fallback is harmless at runtime. Kept for apps whose grant
      // model predates the named export.
      this._grantModel = mod.GrantModel || (mod as any).default || null;
} catch {
      this._grantModel = null; // Grant entity not enabled
}
    return this._grantModel;
}
  /**
   * Check if the current user has a grant for a specific entity record.
   * Returns true if an active, non-expired grant exists with the required permission.
   */
  protected async hasGrantAccess(
    entityType: string,
    entityId: string,
    action: string
  ): Promise<boolean> {
    const granteeId = this.auth.ownerId || this.auth.userId;
    if (!granteeId) return false;
    try {
      const Grant = await this.getGrantModel();
      if (!Grant) return false;
      const now = new Date();
      // Same grantee clause as the list resolver, deliberately. If these two disagreed
      // about who you are, a record would be openable by direct link and invisible in
      // every list — or worse, the reverse.
      const grant = await Grant.findOne({
        entity: entityType,
    entityId,
    isActive: true,
    revokedAt: { $exists: false },
        $and: [
          this.granteeClause(),
          { $or: [
            { expiresAt: { $exists: false } },
            { expiresAt: null },
            { expiresAt: { $gt: now } }
          ] }
        ]
}).lean();
      if (!grant) return false;
      const perms: string[] = grant.permissions || [];
      return perms.includes(action) || perms.includes('admin') || perms.includes('*');
} catch {
      return false;
}
}
  /**
   * Get all entity IDs the current user has grant access to for a given entity type and action.
   * Used by list() to include grant-accessible records alongside owned records.
   */
  /**
   * The grantee identities this caller matches, as (type, value) pairs.
   *
   * `grantedToType` has allowed 'user' | 'consumer' | 'agent' | 'role' since grants
   * shipped, and the resolver ignored it — it matched `grantedTo: <userId>` and nothing
   * else, so a role grant never matched anybody. It validated, it stored, it did nothing.
   *
   * Built once per call and used by both the list resolver and the single-record check,
   * so the two cannot disagree about who you are. They are the read and write sides of
   * the same question, and a grant visible to `get` but not `list` would be a record you
   * can open by link and never find.
   */
  /* ───────────────── Sharing: the convenience surface ─────────────────
   *
   * In _base deliberately, so there is ONE implementation rather than one per service
   * template. Grant logic currently lives in three templates (_base, entity,
   * system-entity); duplicating six methods across them is how they drift.
   *
   * These exist because a UI author — human or agent — building a private/public toggle
   * reaches for the obvious call. If the obvious call is absent they invent one, and if
   * it silently does nothing they ship it. Both paths below converge on the same grant,
   * so "set a flag" and "create a grant" cannot produce different access.
   */
  /** Visible to every signed-in caller. Idempotent. */
  async makePublic(entityId: string): Promise<void> {
    await this.requireShareRights(entityId);
    const Grant = await this.getGrantModel();
    if (!Grant) throw createError.invalidOperation('Grants are not enabled for this app.');
    await Grant.findOneAndUpdate(
      { entity: this.getEntityName(), entityId, grantedToType: 'public' },
      { $set: { grantedTo: '*', permissions: ['view'], isActive: true,
    grantedBy: this.auth.userId },
        // $unset, not `revokedAt: null`. The resolver filters on
        // `revokedAt: { $exists: false }`, and null EXISTS — so writing null made a
        // freshly created grant invisible to the query that reads it. Compiled fine;
        // only an end-to-end share showed it.
        $unset: { revokedAt: '' } },
      { upsert: true, new: true }
    );
}
  /** Revoke public visibility. Leaves per-person and per-role grants untouched. */
  async makePrivate(entityId: string): Promise<void> {
    await this.requireShareRights(entityId);
    const Grant = await this.getGrantModel();
    if (!Grant) return;
    await Grant.updateMany(
      { entity: this.getEntityName(), entityId, grantedToType: 'public' },
      { $set: { isActive: false, revokedAt: new Date() } }
    );
}
  /**
   * Share with a person, or with everyone holding a role.
   *
   *   shareWith(id, 'u_123')          a person
   *   shareWith(id, 'role:EDITOR')    everyone with that role
   */
  async shareWith(entityId: string, grantee: string, actions: string[] = ['view']): Promise<void> {
    await this.requireShareRights(entityId);
    const Grant = await this.getGrantModel();
    if (!Grant) throw createError.invalidOperation('Grants are not enabled for this app.');
    const isRole = grantee.startsWith('role:');
    const grantedTo = isRole ? grantee.slice(5) : grantee;
    const grantedToType = isRole ? 'role' : 'user';
    await Grant.findOneAndUpdate(
      { entity: this.getEntityName(), entityId, grantedTo, grantedToType },
      { $set: { permissions: actions, isActive: true, grantedBy: this.auth.userId },
        $unset: { revokedAt: '' } },
      { upsert: true, new: true }
    );
}
  /** Remove a person's or role's access. Accepts the same forms as shareWith. */
  async unshareWith(entityId: string, grantee: string): Promise<void> {
    await this.requireShareRights(entityId);
    const Grant = await this.getGrantModel();
    if (!Grant) return;
    const isRole = grantee.startsWith('role:');
    await Grant.updateMany(
      { entity: this.getEntityName(), entityId,
    grantedTo: isRole ? grantee.slice(5) : grantee,
    grantedToType: isRole ? 'role' : 'user' },
      { $set: { isActive: false, revokedAt: new Date() } }
    );
}
  /**
   * Everything a share dialog needs, in one call.
   *
   * Separate from the three above because a UI that has to assemble this from several
   * calls gets the empty states wrong — "not shared" and "could not load" end up looking
   * identical, which is the shape of mistake this codebase keeps making elsewhere.
   */
  async getSharing(entityId: string): Promise<{
    isPublic: boolean;
    grants: Array<{ grantedTo: string; grantedToType: string; permissions: string[] }>;
}> {
    const Grant = await this.getGrantModel();
    if (!Grant) return { isPublic: false, grants: [] };
    const rows = await Grant.find({
      entity: this.getEntityName(), entityId,
    isActive: true, revokedAt: { $exists: false }
}).lean();
    return {
      isPublic: rows.some((g: any) => g.grantedToType === 'public'),
    grants: rows
        .filter((g: any) => g.grantedToType !== 'public')
        .map((g: any) => ({ grantedTo: g.grantedTo, grantedToType: g.grantedToType ?? 'user',
    permissions: g.permissions ?? [] }))
};
}
  /**
   * Who may change sharing.
   *
   * Not the same question as who may read: being able to see a record must not let you
   * publish it. Owner, an explicit `share` grant, or ADMIN.
   */
  protected async requireShareRights(entityId: string): Promise<void> {
    if (this.auth.roles?.includes('ADMIN')) return;
    if (await this.hasGrantAccess(this.getEntityName(), entityId, 'share')) return;
    const owned = await this.isOwnedByCaller(entityId);
    if (!owned) throw createError.forbidden('You cannot change sharing for this record.');
}
  /** Overridden by entity services, which have the repo. Denies by default. */
  protected async isOwnedByCaller(_entityId: string): Promise<boolean> {
    return false;
}
  protected granteeIdentities(): Array<{ type: string; value?: string }> {
    const granteeId = this.auth.ownerId || this.auth.userId;
    const identities: Array<{ type: string; value?: string }> = [];
    if (granteeId) identities.push({ type: 'user', value: granteeId });
    for (const role of this.auth.roles ?? []) identities.push({ type: 'role', value: role });
    // 'public' means every AUTHENTICATED caller, not everyone. An anonymous principal has
    // no userId and gets no identities at all, so it matches no grant — by decision here,
    // rather than as a side effect of a null check further down.
    if (granteeId) identities.push({ type: 'public' });
    return identities;
}
  /** The Mongo clause matching any grant addressed to this caller. */
  protected granteeClause(): Record<string, any> {
    const ids = this.granteeIdentities();
    const users = ids.filter((i) => i.type === 'user').map((i) => i.value);
    const roles = ids.filter((i) => i.type === 'role').map((i) => i.value);
    const isPublic = ids.some((i) => i.type === 'public');
    const alternatives: any[] = [];
    if (users.length) alternatives.push({ grantedToType: 'user', grantedTo: { $in: users } });
    if (roles.length) alternatives.push({ grantedToType: 'role', grantedTo: { $in: roles } });
    if (isPublic) alternatives.push({ grantedToType: 'public' });
    // Grants written before grantedToType was honoured carry a user id and may have no
    // type at all. Treat a missing type as 'user' so existing data keeps working.
    if (users.length) {
      alternatives.push({ grantedToType: { $exists: false }, grantedTo: { $in: users } });
}
    // No identities at all: match nothing. $or: [] is an error in Mongo, and a clause
    // that matched everything here would be the whole point of grants, inverted.
    return alternatives.length ? { $or: alternatives } : { _id: null };
}
  protected async getGrantedEntityIds(
    entityType: string,
    action: string
  ): Promise<string[]> {
    const granteeId = this.auth.ownerId || this.auth.userId;
    if (!granteeId) return [];
    try {
      const Grant = await this.getGrantModel();
      if (!Grant) return [];
      const now = new Date();
      // $and, because the grantee clause and the expiry clause each need their own $or
      // and a bare second $or key would silently replace the first.
      const grants = await Grant.find({
        entity: entityType,
    isActive: true,
    revokedAt: { $exists: false },
        $and: [
          this.granteeClause(),
          { $or: [
            { expiresAt: { $exists: false } },
            { expiresAt: null },
            { expiresAt: { $gt: now } }
          ] }
        ]
}).lean();
      return grants
        .filter((g: any) => {
          const perms: string[] = g.permissions || [];
          return perms.includes(action) || perms.includes('admin') || perms.includes('*');
})
        .map((g: any) => g.entityId);
} catch {
      return [];
}
}
  // ========================================
  // Scoped Access Control (Layer 4)
  // ========================================
  // Resolution order: 1. RBAC → 2. Ownership → 3. Grants → 4. Scoped
  /**
   * Scoped access configuration. Override in entity services to define scope rules.
   *
   * Two modes:
   *
   * 1. Through-entity: access via ownership of a related entity
   *    { field: 'appId', getModel: () => AppModel, ownerField: 'ownerId' }
   *    → user can access record if they own the App referenced by appId
   *
   * 2. Direct-match: access via a field on the user's auth principal
   *    { field: 'orgId', matchUserField: 'orgIds' }
   *    → user can access record if record.orgId is in user.orgIds (array match)
   *    → also works for single-value match: record.orgId === user.orgId
   */
  protected getScopeConfig(): {
    field: string;
    getModel?: () => any;
    ownerField?: string;
    matchUserField?: string;
} | null {
    return null;
}
  /**
   * Get the user field value for direct-match scoping.
   * Looks up the field on the auth principal (user document).
   */
  private async getUserFieldValue(fieldName: string): Promise<any> {
    const userId = this.auth.ownerId || this.auth.userId;
    if (!userId) return null;
    // The caller's OWN id, which the auth context already carries.
    //
    // `matchUserField: "_id"` is how an entity scopes to the person rather than to a group,
    // for a system-ownership entity that has no ownership layer to do it. An entity that can
    // simply declare `ownership: "user"` should do that instead and let `:own` work — this
    // shipped as MediaAsset's personal library and was replaced by exactly that. Without the
    // short-circuit below it fell through to a `UserModel.findById().select('_id')` on every list
    // just to learn an id the request arrived with. Worse than the round trip: an API
    // principal whose linked user row has been removed resolved to null, which disables the
    // scope silently and answers 403 rather than an empty list.
    //
    // `id` already short-circuited below, because a principal carries one — so the two
    // spellings behaved differently for no reason a blueprint author could have known.
    if (fieldName === '_id' || fieldName === 'id') return String(userId);
    // Check if the field is directly on the auth context
    const principal = this.auth.principal as any;
    if (principal?.[fieldName] !== undefined) return principal[fieldName];
    // Fall back to the DB (direct import avoids Vite ESM issues). User first, then
    // Profile: membership-style fields commonly live on Profile, not User — a scope
    // naming one of those resolved to null and silently disabled itself.
    try {
      const { UserModel } = await import('@core/models/user.model');
      if (UserModel) {
        // `.lean<T>()` rather than a bare `.lean()`. Mongoose infers
        // `FlattenMaps<any> & Required<{_id}> & {__v}` — possibly unioned with its own
        // array form — and a `string` variable cannot index that, so every
        // `doc[fieldName]` below was an implicit-any error. Six of the sixteen type
        // errors IdeaHub reported in the generated datalayer were these two lines.
        //
        // `unknown` values, not `any`: the caller returns `Promise<any>` regardless, and
        // this way the index signature is the only thing being asserted.
        const user = await UserModel.findById(userId).select(fieldName)
          .lean<Record<string, unknown> | null>();
        if (user?.[fieldName] !== undefined && user?.[fieldName] !== null) return user[fieldName];
}
} catch { /* fall through to Profile */ }
    try {
      const { ProfileModel } = await import('@core/models/profile.model');
      if (ProfileModel) {
        const profile = await ProfileModel.findOne({ userId }).select(fieldName)
          .lean<Record<string, unknown> | null>();
        if (profile?.[fieldName] !== undefined && profile?.[fieldName] !== null) return profile[fieldName];
}
} catch { /* no Profile entity in this app */ }
    // Unresolvable. Deliberately NOT null-and-carry-on: a scope the blueprint
    // declares but that cannot be resolved used to return no filter at all, so the
    // caller saw every record with no error — the same silent-permissive failure as
    // an auth argument that is threaded through and never read. Fail closed instead,
    // and say which field could not be found.
    throw new Error(
      `Scope field "${fieldName}" was not found on User or Profile for user ${userId}. ` +
      'A scope that cannot be resolved must not fall back to returning unfiltered results. ' +
      'Check matchUserField in the blueprint against the fields those entities declare.'
    );
}
  /**
   * Check if the current user has scoped access to a specific record.
   */
  protected async hasScopedAccess(record: any): Promise<boolean> {
    const scope = this.getScopeConfig();
    if (!scope) return false;
    const refValue = record[scope.field];
    if (refValue === undefined || refValue === null) return false;
    // Mode 2: Direct-match against user field
    if (scope.matchUserField) {
      const userValue = await this.getUserFieldValue(scope.matchUserField);
      if (userValue === null || userValue === undefined) return false;
      // Array match: user.orgIds includes record.orgId
      if (Array.isArray(userValue)) {
        return userValue.some(v => String(v) === String(refValue));
}
      // Single value match: user.orgId === record.orgId
      return String(userValue) === String(refValue);
}
    // Mode 1: Through-entity ownership check
    if (!scope.getModel) return false;
    const userId = this.auth.ownerId || this.auth.userId;
    if (!userId) return false;
    try {
      const RelatedModel = scope.getModel();
      if (!RelatedModel) return false;
      // Same dynamic-index shape as getUserFieldValue above; absent from IdeaHub's error
      // list only because reaching it requires a ref-based scope.
      // A cast, not `.lean<T>()`. RelatedModel is resolved through a dynamic import so
      // it is `any`, and TS2347 forbids type arguments on an untyped call — the generic
      // form compiles everywhere else in this file and fails only here.
      const related = await RelatedModel.findById(refValue).lean() as Record<string, unknown> | null;
      if (!related) return false;
      return String(related[scope.ownerField || 'ownerId']) === String(userId);
} catch {
      return false;
}
}
  /**
   * Check if the user has any scoped access at all.
   * Returns matching values for list filtering, or null if no access.
   */
  protected async getScopedRelatedIds(): Promise<string[] | null> {
    const scope = this.getScopeConfig();
    if (!scope) return null;
    // Mode 2: Direct-match — return user's field values for $in filter
    if (scope.matchUserField) {
      const userValue = await this.getUserFieldValue(scope.matchUserField);
      if (userValue === null || userValue === undefined) return null;
      // Array: user belongs to multiple orgs
      if (Array.isArray(userValue)) {
        return userValue.length > 0 ? userValue.map(v => String(v)) : null;
}
      // Single value
      return [String(userValue)];
}
    // Mode 1: Through-entity — find related entities user owns
    if (!scope.getModel) return null;
    const userId = this.auth.ownerId || this.auth.userId;
    if (!userId) return null;
    try {
      const RelatedModel = scope.getModel();
      if (!RelatedModel) return null;
      const ownedRelated = await RelatedModel.find({ [scope.ownerField || 'ownerId']: userId }).select('_id').lean();
      if (ownedRelated.length === 0) return null;
      return ownedRelated.map((r: any) => r._id);
} catch {
      return null;
}
}
  /**
   * Build a scoped query filter for list operations.
   * Returns a MongoDB filter or null if user has no scoped access.
   * When the user has scope access, the filter may match zero records — correct (empty, not 403).
   */
  protected async getScopedFilter(): Promise<Record<string, any> | null> {
    const scope = this.getScopeConfig();
    if (!scope) return null;
    const relatedIds = await this.getScopedRelatedIds();
    if (!relatedIds) return null;
    return { [scope.field]: { $in: relatedIds } };
}
  // ========================================
  // Field-Level Access Control
  // ========================================
  /** Cache for restricted field names */
  private _restrictedFieldsCache: Map<string, string[]> | null = null;
  /**
   * Who sees and writes every field regardless of `access`.
   *
   * `canAdminister('system:admin')` rather than the bare `ADMIN` role literal this used
   * to test. The doc comment here already claimed "users with system:admin bypass all
   * restrictions" and the code did not: a custom superuser role granted `system:admin`
   * got no bypass, and a role merely NAMED `ADMIN` got one whether the blueprint gave it
   * anything or not. `canAdminister` is the union both halves need — see its own comment
   * for why neither alone works, the short version being that `builtin.roles.json` ships
   * ADMIN with an empty permission list.
   *
   * Measured before changing it: across the 16-project corpus, `system:admin` is held by
   * `ADMIN` and by nothing else, in 3 apps — so this is the same answer everywhere today
   * and only differs for roles nobody has declared yet.
   */
  protected async isFieldAccessExempt(): Promise<boolean> {
    return this.canAdminister('system:admin');
}
  /**
   * Get the field exclusion list for the current user's roles.
   * Returns an array of field names to exclude from query results (e.g., ['-costPrice', '-margin']).
   * Fields with access.read are restricted to the listed roles.
   *
   * Override getFieldsWithAccess() in entity services to provide field metadata.
   *
   * ASYNC, and every caller must await it. A missed await yields a Promise, whose
   * `.length` is undefined, so `.length > 0` is false and NOTHING IS EXCLUDED — a
   * fail-open that looks like working code. `scripts/checks/field-write-access.test.mjs`
   * asserts every call site in every template awaits.
   */
  protected async getFieldExclusions(): Promise<string[]> {
    // The DECLARATION is the gate, and this ordering is why. `isFieldAccessExempt()`
    // resolves permissions, which means a RoleService lookup against the database on
    // first call — so checking it before this early return would put a query on every
    // list() and get() in every app, including the 15 of 16 in the corpus that declare
    // no field access at all. Same reasoning as getTenantField() returning null: an
    // undeclared feature must cost nothing.
    const fieldsWithAccess = this.getFieldsWithAccess();
    if (Object.keys(fieldsWithAccess).length === 0) return [];
    if (await this.isFieldAccessExempt()) return [];
    const rolesKey = (this.auth.roles || []).sort().join(',');
    if (!this._restrictedFieldsCache) {
      this._restrictedFieldsCache = new Map();
}
    if (this._restrictedFieldsCache.has(rolesKey)) {
      return this._restrictedFieldsCache.get(rolesKey)!;
}
    const exclusions: string[] = [];
    for (const [fieldName, access] of Object.entries(fieldsWithAccess)) {
      const readRoles: string[] = access.read || [];
      if (readRoles.length > 0 && !readRoles.some(r => this.auth.roles?.includes(r))) {
        exclusions.push(`-${fieldName}`);
}
}
    this._restrictedFieldsCache.set(rolesKey, exclusions);
    return exclusions;
}
  /**
   * Override in entity services to return fields that have access restrictions.
   * Format: { fieldName: { read?: string[], write?: string[] } }
   */
  protected getFieldsWithAccess(): Record<string, { read?: string[]; write?: string[] }> {
    return {};
}
  /**
   * May the current caller write ONE named field?
   *
   * `enforceWritePolicy()` answers this for a whole payload; this answers it for a single
   * field, which is what a write that is not a plain update needs — translating a
   * localized field is the case it was added for, since a translation is a write of that
   * field in another language.
   *
   * An empty or absent `write` list means no restriction, matching enforceWritePolicy:
   * `access: { write: [] }` is not "nobody may write this". A field nobody may write is
   * `expose: { create: false, update: false }`, which keeps it out of the contracts.
   *
   * Exempt callers (ADMIN / `system:admin`) pass, on the same reasoning as the read side:
   * field access restricts the MOVER, and an administrator is trusted with the record.
   * `transitions` is the declaration that restricts the MOVE and is not bypassable.
   */
  protected async canWriteField(fieldName: string): Promise<boolean> {
    const access = this.getFieldsWithAccess()[fieldName];
    const writeRoles: string[] = access?.write || [];
    if (writeRoles.length === 0) return true;
    if (writeRoles.some(r => this.auth.roles?.includes(r))) return true;
    return this.isFieldAccessExempt();
}
  /**
   * Apply field exclusions to criteria for list queries.
   * Merges exclusions into criteria.select.
   *
   * Async because getFieldExclusions() is — see the warning there about missed awaits.
   */
  protected async applyFieldExclusions(criteria: any): Promise<any> {
    const exclusions = await this.getFieldExclusions();
    if (exclusions.length === 0) return criteria;
    const existing = criteria.select || [];
    return {
      ...criteria,
    select: [...existing, ...exclusions]
};
}
  /**
   * The transition graph for this entity's enum fields, or `{}` when none declares one.
   *
   * Overridden by the generator on entities that declare `transitions`. The base returns
   * an empty object, so an entity without the declaration behaves exactly as before and
   * there is no flag to flip — the same shape as `getTenantField()` returning null.
   */
  protected getFieldTransitions(): Record<string, { default?: string; moves: Record<string, string[]> }> {
    return {};
}
  /**
   * Enforce `transitions`: which state moves are reachable from which.
   *
   * `access.write` says WHO may write a field. It cannot say which values are reachable
   * from which, so with write access alone an approver can still move a record
   * `draft -> published` and skip `awaiting_approval`, or move it back afterwards. This
   * is the graph over the states the enum already names.
   *
   * ## Not bypassed by an administrator, and that is the point
   *
   * Field `access` is bypassed by ADMIN / `system:admin`, because it restricts the
   * MOVER. This restricts the MOVE, and an admin quietly skipping an approval step is
   * exactly the hole the declaration exists to close. So there is no exemption here.
   *
   * The escape hatch is the repo, which bypasses every service layer by design — a
   * genuine stuck-record repair is an explicit out-of-band action, which is the right
   * shape for something that should appear in an audit trail.
   *
   * ## Reading the graph
   *
   * Keyed on the state being LEFT. A state absent from the map has NO outgoing moves, so
   * a half-written map fails closed rather than leaving a silent hole, and adding an enum
   * value without updating the map makes that value terminal rather than a wildcard. An
   * empty array says terminal deliberately.
   *
   * ## Create, and why it is checked at all
   *
   * A create has no previous state, so the field's `default` is used as the origin: an
   * entity whose default is `draft` cannot be created directly as `published` unless
   * `draft -> published` is a declared edge. Without that, the whole constraint is one
   * POST away from being skipped. Omitting the field, or sending the default, is always
   * allowed because it is not a move.
   *
   * A field with `transitions` and no `default` has no origin to check against, so create
   * is unconstrained for it; the generator warns about that at generation time rather
   * than inventing an origin.
   *
   * ## An unchanged value is never a move
   *
   * Same reasoning as the write-access round-trip: the generated AutoForm posts every
   * field it rendered, so treating `published -> published` as an illegal move would make
   * a published record uneditable.
   */
  protected enforceTransitions<T extends Record<string, any>>(
    data: T,
    stored?: Record<string, any> | null
  ): T {
    const graphs = this.getFieldTransitions();
    if (Object.keys(graphs).length === 0) return data;
    for (const [fieldName, graph] of Object.entries(graphs)) {
      if (!(fieldName in data)) continue;
      const to = (data as any)[fieldName];
      if (to === undefined || to === null) continue;
      // The origin: the stored value on an update, the declared default on a create.
      const from = stored ? (stored as any)[fieldName] : graph.default;
      if (from === undefined || from === null) continue;   // nothing to move from
      if (from === to) continue;                           // not a move
      const allowed = graph.moves[from] ?? [];
      if (allowed.includes(to)) continue;
      throw createError.invalidOperation(
        `${this.getEntityName()}.${fieldName} cannot move from "${from}" to "${to}". ` +
        (allowed.length
          ? `From "${from}" the allowed next states are: ${allowed.map((v) => `"${v}"`).join(', ')}.`
          : `"${from}" is a terminal state.`)
      );
}
    return data;
}
  /**
   * Enforce `access.write`. Call this on every path that writes caller-supplied data.
   *
   * This replaces `stripWriteRestrictedFields`, which was defined, generated against,
   * and **never called from anywhere in the repo**. A field declared
   * `access: { write: ["SAFETY_APPROVER"] }` validated, emitted its entry in
   * `getFieldsWithAccess()`, and then saved whatever any caller sent — so an app relying
   * on it for separation of duties had an authorization control that did not exist.
   *
   * ## Stripping is the guarantee; the 403 is a better message where it is free
   *
   * The security property is only ever "a caller without the role does not write the
   * field", and REMOVING it achieves that on every path. So a call with no `stored`
   * argument is still safe, and the field falls to its schema default — which for a
   * status field is exactly what you want.
   *
   * Pass `stored` when the method already read the row, and a restricted field whose
   * value actually CHANGES raises instead of being dropped quietly. That is worth having
   * because silence is the dangerous case on an update: an approver who believes they
   * published and did not. It is deliberately not worth an extra read, which is why the
   * paths that do not already hold the row simply strip.
   *
   * **A value that round-trips unchanged always passes.** That exception is load-bearing
   * rather than a convenience: the generated AutoForm posts every field it rendered, so
   * refusing an unchanged value would make the record uneditable by anyone without the
   * role.
   *
   * ## Paths deliberately not enforced
   *
   * Anything already gated on `system:admin` — `createWithExplicitOwner`, `user.create`,
   * the bulk import paths — because `isFieldAccessExempt()` returns true for exactly the
   * callers who can reach it. Enforcement there is unreachable by construction, not
   * forgotten; `scripts/checks/field-write-access.test.mjs` pins the list and the reason.
   *
   * ## What this is not for
   *
   * A field NOBODY may write — an audit column the service fills in — is
   * `expose: { create: false, update: false }`, which keeps it out of the generated
   * contracts entirely. `access: { write: [] }` is not that: an empty list reads as "no
   * restriction", and a caller can always ask for a role they hold.
   */
  protected async enforceWritePolicy<T extends Record<string, any>>(
    data: T,
    stored?: Record<string, any> | null
  ): Promise<T> {
    // Transitions FIRST, and deliberately: they are not bypassed by an administrator, so
    // running them after the exemption check below would skip them for exactly the caller
    // most able to skip an approval step. Also runs on the data as the caller sent it,
    // before any field has been stripped — a stripped field is no longer a move, and the
    // caller should be told the move was illegal rather than silently getting the default.
    this.enforceTransitions(data, stored);
    const fieldsWithAccess = this.getFieldsWithAccess();
    if (Object.keys(fieldsWithAccess).length === 0) return data;
    if (await this.isFieldAccessExempt()) return data;
    const out = { ...data } as Record<string, any>;
    const refused: string[] = [];
    for (const [fieldName] of Object.entries(fieldsWithAccess)) {
      // One rule, asked here and by anything else that writes a single field — see
      // canWriteField(). The exemption it re-checks is already known false at this point
      // (short-circuited above) and resolves from cached permissions, so asking per
      // field costs nothing.
      if (await this.canWriteField(fieldName)) continue;
      if (!(fieldName in out)) continue;
      if (!stored) {
        delete out[fieldName];
        continue;
}
      // Compared with `!==` for the same reason the versioning diffs above use it: these
      // are scalar status and approval fields. An object-valued restricted field would
      // compare by identity and always look changed, which fails CLOSED — a 403 rather
      // than a silent write — so it is the safe direction to be wrong in.
      if ((stored as any)[fieldName] !== out[fieldName]) refused.push(fieldName);
}
    if (refused.length > 0) {
      throw createError.forbidden(
        `You may not change ${refused.map((f) => `"${f}"`).join(', ')} on ${this.getEntityName()}. ` +
        `Changing ${refused.length === 1 ? 'it' : 'them'} requires one of: ` +
        refused
          .map((f) => (fieldsWithAccess[f].write || []).join(', '))
          .join(' / ') + '.'
      );
}
    return out as T;
}
  // ========================================
  // Metadata Helper Methods
  // ========================================
  // These methods should be overridden by entity services to provide specific metadata
  /**
   * Get entity-level metadata (label, description, ownership, etc.)
   * Can be overridden by entity services for custom permission logic
   */
  async getEntityMetadata(): Promise<any> {
    await this.checkMetadataPermissions();
    return this.loadEntityMetadata();
}
  /**
   * Get all field metadata for this entity
   * Can be overridden by entity services for custom permission logic
   */
  async getFieldsMetadata(): Promise<any> {
    await this.checkMetadataPermissions();
    return this.loadFieldsMetadata();
}
  /**
   * Get metadata for a specific field
   * Can be overridden by entity services for custom permission logic
   */
  async getFieldMetadata(fieldName: string): Promise<any> {
    await this.checkMetadataPermissions();
    const fieldsMetadata = await this.loadFieldsMetadata();
    if (!(fieldName in fieldsMetadata)) {
      throw new Error(`Field '${fieldName}' not found in entity metadata`);
}
    return fieldsMetadata[fieldName];
}
  /**
   * Check permissions for metadata access - can be overridden by services
   * Default: requires signed-in user
   */
  protected async checkMetadataPermissions(): Promise<void> {
    this.guard.requireSignedIn();
}
  /**
   * Load entity metadata from contracts - must be overridden by services
   * Dynamic imports with template strings are unreliable, so services should implement this
   */
  protected async loadEntityMetadata(): Promise<any> {
    throw new Error('loadEntityMetadata() must be implemented by entity service with static import');
}
  /**
   * Load fields metadata from contracts - must be overridden by services
   * Dynamic imports with template strings are unreliable, so services should implement this
   */
  protected async loadFieldsMetadata(): Promise<any> {
    throw new Error('loadFieldsMetadata() must be implemented by entity service with static import');
}
  /**
   * Generic helper for filtering readable fields - can be used by service implementations
   */
  protected filterReadableFields(allFields: any): any {
    if (!allFields) {
      const entityName = this.getEntityName();
      createLogger(this.auth.correlationId).error(`No fields metadata found for entity: ${entityName}. Check that the metadata export name matches the expected format.`);
      return {};
}
    // Filter fields based on read context - only show fields that are exposed for reading
    const readableFields: any = {};
    try {
      for (const [fieldName, fieldMeta] of Object.entries(allFields)) {
        const field = fieldMeta as any;
        // Mirrors isReadable(f) in the generator (gen/util/fields.mjs), and must keep
        // mirroring it: this decides which fields a caller is TOLD about, the
        // generator decides which are serialized, and the two disagreeing means a metadata
        // response describing a field no response carries, or the reverse.
        //
        // What was here read `!field.internal || (field.expose && field.expose.read !==
        // false)`, and got both halves wrong. `!field.internal` is true for every ordinary
        // field, so the disjunction short-circuited and `expose: { read: false }` was never
        // consulted at all — a hash field declared unreadable was still named, typed and
        // labelled in GET /api/v1/{entity}/metadata/fields. And on the internal branch,
        // `expose.read !== false` is true when `read` is simply absent, so an internal
        // field saying only `{ create: true }` was admitted by a clause whose own comment
        // said "explicitly exposed for reading".
        const expose = field.expose || {};
        const readable = field.internal === true
          ? expose.read === true || expose.contracts === true
          : expose.read !== false && expose.contracts !== false;
        if (readable) {
          readableFields[fieldName] = fieldMeta;
}
}
} catch (error) {
      createLogger(this.auth.correlationId).error(`Error filtering fields metadata for entity ${this.getEntityName()}`, { error: (error as Error).message });
      return {};
}
    return readableFields;
}
  /**
   * Get the entity name for metadata loading - should be overridden by services
   */
  protected getEntityName(): string {
    throw new Error('getEntityName() must be implemented by entity service');
}
  /**
   * Get the entity class name for metadata loading - should be overridden by services
   */
  protected getEntityClassName(): string {
    const entityName = this.getEntityName();
    return entityName.charAt(0).toUpperCase() + entityName.slice(1);
}
  /**
   * Get combined entity and field metadata
   * Should be overridden by entity services for optimization
   */
  async getAllMetadata(): Promise<{ entity: any; fields: any }> {
    return {
      entity: await this.getEntityMetadata(),
    fields: await this.getFieldsMetadata()
};
}
  /**
   * The field confining this entity to a tenant, or null when it is not partitioned.
   *
   * Overridden by the generator on partitioned services only. The base returns null, so
   * an app with no tenancy boundary behaves exactly as before — the declaration is the
   * gate, and there is no flag to flip.
   */
  protected getTenantField(): string | null {
    return null;
}
  /**
   * Whether a row of this entity may belong to NO tenant — `tenancy: "optional"`.
   *
   * Overridden by the generator on optional entities only, the same shape as
   * getTenantField(). It needs its own signal because getTenantField() returns a field
   * name and nothing else: for most of this project's life `optional` was resolved at
   * generation time into `partitioned.set(name, { field, optional })` and then never read,
   * so the emitted service could not tell the two apart and `optional` behaved exactly
   * like `required` — hiding tenant-less rows from everyone while the docs said they were
   * shared with everyone.
   *
   * The whole implementation is one extra value in the `$in`. `{ field: { $in: [...ids,
   * null] } }` matches a row whose field is null AND a row that has no such field at all,
   * which is what a collection partitioned after it was populated actually contains. That
   * is why this is not an `$or`: a single key composes with the ownership and search
   * clauses at all eleven call sites, where a second `$or` would clobber one of them.
   */
  protected tenantIsOptional(): boolean {
    return false;
}
  /**
   * The tenant values a read may match: the caller's tenants, plus `null` when a row is
   * allowed to have no tenant. Every read path goes through this so the two cannot drift.
   */
  protected tenantMatchValues(values: string[]): (string | null)[] {
    return this.tenantIsOptional() ? [...values, null] : values;
}
  /**
   * AND the active tenant into a criteria object.
   *
   * Tenancy is a scope that ANDs. RBAC, ownership, scopes and grants all widen — they OR,
   * and any one of them can grant visibility. This confines, and no role widens it per
   * query. That single difference in composition is the whole feature; it is why the
   * clause goes here and not into the OR group beside ownership.
   *
   * `_id`, `$or`, `$and` and `$nor` are already folded conjunctively by buildFilterQuery
   * (see SECURITY_CRITERIA_KEYS in _base.repo.ts), so a tenant key set here survives
   * alongside them rather than replacing them.
   */
  protected applyTenantPartition<T extends Record<string, any>>(criteria: T): T {
    const field = this.getTenantField();
    if (!field) return criteria;
    // The platform acting, not a tenant member. Unconfined unless it names a tenant —
    // sync, reporting and migration legitimately span tenants, and this is the explicit
    // cross-tenant path rather than a role that quietly widens the boundary.
    const sa = this.auth as any;
    if (sa?.systemPrincipal) {
      if (sa.tenantId) {
        return { ...criteria, [field]: { $in: this.tenantMatchValues([String(sa.tenantId)]) } } as unknown as T;
}
      if (sa.allTenants === true) return criteria;   // deliberate, and greppable
      // Reads used to span every tenant by default here, so a background job that forgot
      // its tenant read everything silently and only failed at the write. Fail-closed on
      // one side and fail-open on the other is the wrong asymmetry; now both are loud.
      throw createError.invalidOperation(
        `This entity is partitioned by "${field}". Background work must say which tenant ` +
        'it is acting in — systemAuth({ tenantId }) — or declare that it genuinely spans ' +
        'all of them — systemAuth({ allTenants: true }).'
      );
}
    // ADMIN spans the boundary. See adminSpan() — and note what that means for who you
    // may give the role to.
    const adminSpan = this.adminSpan();
    if (adminSpan) return adminSpan.tenantId
      ? ({ ...criteria, [field]: { $in: this.tenantMatchValues([adminSpan.tenantId]) } } as unknown as T)
      : criteria;
    let set = this.tenantSet();
    // Same narrowing as tenantScopeForRepo — see there for why the URL narrows but never
    // grants. Kept in both because the service applies this before the repo does, and a
    // reader of either should see the same rule.
    const active = sa?.tenantId ? String(sa.tenantId) : undefined;
    if (active) {
      if (!set.includes(active)) {
        throw createError.forbidden(`Not a member of the requested tenant (${active}).`);
}
      set = [active];
}
    if (!set.length && !this.tenantIsOptional()) {
      // Fail closed. A caller with no tenants is not "unrestricted" — absence and
      // permission must never share a representation.
      //
      // An OPTIONAL entity is the one case where it is not a refusal: a tenant-less
      // principal sees the tenant-less rows and nothing else, which falls out of the
      // `$in` below becoming `[null]`. That is a filter, not a widening — it can only
      // ever match rows that belong to nobody.
      this.refuseNoTenant(field);
}
    // `$in`, not equality: a user may belong to several tenants and sees across all of
    // them. Narrowing to one is a criteria the caller passes, not something the boundary
    // imposes — the boundary only decides what you may never see.
    //
    // This OR is *within* the tenancy axis. It is ANDed with the four widening layers,
    // never ORed alongside them, or a user in two tenants would match their own records
    // in either and the boundary would leak.
    return { ...criteria, [field]: { $in: this.tenantMatchValues(set) } } as unknown as T;
}
  /**
   * The caller's tenants, resolved from the principal.
   *
   * Deliberately derived from the user rather than taken from a header, subdomain or
   * session claim: a request cannot widen what it may see by asserting a tenant. This is
   * the same resolution a direct-match scope performs on `matchUserField`.
   */
  /**
   * Confinement to hand the repository at construction.
   *
   * null when this entity is not partitioned, or when a system principal is acting
   * platform-wide (background work legitimately spans tenants — see systemAuth).
   * Otherwise the caller's tenant set, which may be empty, and empty denies: `$in: []`
   * matches nothing.
   */
  /**
   * ADMIN spans every tenant.
   *
   * A deliberate product decision, not an accident of the permission model: ADMIN is the
   * platform-operator role. It already bypasses every permission check (see
   * `requirePermissionOrAdmin`), and confining it to a tenant set made the role unusable —
   * the setup wizard mints an ADMIN with no membership, so the first account created on a
   * tenanted app was denied on every partitioned entity.
   *
   * **The consequence, which has to be stated:** ADMIN is now total access. Never give it
   * to a customer's own administrator. That role is a per-tenant one — ORG_ADMIN,
   * CLINIC_ADMIN — holding `<entity>:*:all` permissions and real tenant membership, which
   * confines it correctly. Generation warns about this wherever a boundary is declared.
   *
   * An active tenant still narrows: a platform operator browsing `acme.app.com` sees
   * acme's data. Unlike a member, they are not membership-checked first — spanning is the
   * point — so this grants rather than filters, and that is the whole risk in one line.
   *
   * @returns null when this principal does not span; otherwise the tenant it is narrowed
   *          to, or `{ tenantId: null }` for unconfined.
   */
  protected adminSpan(): { tenantId: string | null } | null {
    const a = this.auth as any;
    if (!a?.roles?.includes('ADMIN')) return null;
    return { tenantId: a?.tenantId ? String(a.tenantId) : null };
}
  protected tenantScopeForRepo(): { field: string; values: string[]; optional?: boolean } | null {
    const field = this.getTenantField();
    if (!field) return null;
    const optional = this.tenantIsOptional();
    const a = this.auth as any;
    if (a?.systemPrincipal) {
      if (a.tenantId) return { field, values: [String(a.tenantId)], optional };
      if (a.allTenants === true) return null;   // unconfined, declared
      // Left unconfined here rather than throwing: the repo is built in a property
      // initialiser, so a throw would fire at service construction and mask the far
      // clearer message applyTenantPartition raises at the actual call.
      return null;
}
    // Must mirror applyTenantPartition exactly — one principal cannot span on the read
    // path and be confined on the repo path, or writes land where reads cannot see them.
    const adminSpan = this.adminSpan();
    if (adminSpan) {
      return adminSpan.tenantId ? { field, values: [adminSpan.tenantId], optional } : null;
}
    const set = this.tenantSet();
    // Active tenant, when the request names one — the common case being a subdomain or
    // path segment (acme.app.com, /t/acme). The URL NARROWS within your membership; it
    // never grants. So this is a filter over `set`, not a replacement for it, and asking
    // for a tenant you do not belong to is a 403 rather than an empty list.
    //
    // Set it in hooks.server.ts: resolve the slug, look up the tenant, assign
    // locals.auth.tenantId. Nothing is generated for that because where the tenant lives
    // in the URL is an app's decision.
    const active = a?.tenantId ? String(a.tenantId) : undefined;
    if (active) {
      if (!set.includes(active)) {
        throw createError.forbidden(
          `Not a member of the requested tenant (${active}).`
        );
}
      return { field, values: [active], optional };
}
    // No active tenant: span the whole membership. A user in two tenants sees both, and
    // narrowing is something the caller asks for rather than something imposed.
    return { field, values: set, optional };
}
  protected tenantSet(): string[] {
    // Read off the principal, resolved once at the edge by verify.ts from a user document
    // it had already loaded. Not looked up here, for three reasons: it costs nothing (the
    // document was in hand and discarded), it keeps the partition path synchronous, and it
    // leaves exactly one source of truth for a security boundary.
    //
    // The previous version resolved lazily through getUserFieldValue, which tried User
    // then Profile. That is right for a scope field and too wide for the boundary that
    // decides what you can never see — drift between the two was invisible.
    const p = this.auth?.principal as any;
    // No principal at all is anonymous: deny, legitimately, with no tenants to speak of.
    if (!p) return [];
    const t = p.tenants;
    if (t === undefined) {
      // Absence is NOT emptiness. A principal with no `tenants` field has not been
      // through verify.ts, which means auth was built by hand — a configuration gap, not
      // a user who belongs to nowhere. Both used to deny identically, which is safe and
      // undiagnosable: the one thing this codebase keeps relearning.
      throw new Error(
        'This principal carries no `tenants` field, so its tenancy cannot be determined. ' +
        'Principals built outside the generated verify.ts must populate `tenants` with ' +
        'the caller\'s ' + (this.getTenantMembershipField() ?? 'membership') + ' values, ' +
        'or use systemAuth() for background work.'
      );
}
    // A non-array `tenants` is the SAME configuration gap as a missing one, and used to
    // fall through to `[]` silently. That was survivable while an empty set always denied:
    // the 403 was wrong about the cause but it did stop. Once `tenancy: "optional"` reads
    // an empty set as "show me the tenant-less rows", a principal built by hand with
    // `tenants: "org-a"` instead of `tenants: ["org-a"]` stops denying and starts
    // returning the shared rows — a plausible-looking result from a misconfigured
    // principal, which is the failure this throw already existed to prevent one line up.
    //
    // It still cannot leak ANOTHER tenant's rows; the set only ever shrinks. What it loses
    // is the loudness, and absence must not be mistaken for emptiness on either branch.
    if (!Array.isArray(t)) {
      throw new Error(
        'This principal carries a non-array `tenants` (' + typeof t + '), so its tenancy ' +
        'cannot be determined. Populate it with an array of ' +
        (this.getTenantMembershipField() ?? 'membership') + ' values, or use systemAuth() ' +
        'for background work.'
      );
}
    return t.map(String).filter(Boolean);
}
  /**
   * Field on User holding the caller's tenant membership, recorded by the generator.
   *
   * No longer read by tenantSet() — the edge resolves it — but kept because it names the
   * contract: this is the field verify.ts reads, and the one an app building its own
   * principal must map onto `principal.tenants`.
   */
  protected getTenantMembershipField(): string | null {
    // User.orgIds refs the tenancy boundary Org.
    return "orgIds";
}
  /**
   * The inverse relations of this entity, overridden by the generator where there are any.
   *
   * Empty here rather than abstract: every service extends this one, including the
   * hand-written builtins, and a service with no children should answer the question
   * rather than fail to compile.
   */
  protected childRelations(): Record<string, ChildRelation> {
    return {};
}
  /**
   * The children of one record of this entity — paginated, access-controlled, and by name.
   *
   * This is the generic half of the pair. Each inverse relation also gets a thin wrapper
   * (`listOccupants(id)`), and both land on every service type because they are here:
   * `entity.service.ts`, `system-entity.service.ts` and the hand-written builtins all
   * extend BaseService.
   *
   * It exists because the two existing paths each fall short. `populate` reaches children
   * but takes no limit, so it returns every one of them in a single array. Filtering the
   * child collection paginates properly but requires knowing the child's foreign-key name
   * and calling a different service — which is why the generated cascades got it wrong and
   * why nothing else used it.
   *
   * **It delegates to the child's own `list()`**, never to a repo. That is the whole
   * safety argument: RBAC, ownership, scope, grants, the tenant partition and field
   * exclusions are applied by the child service, so a parent cannot be used to read
   * children the caller has no right to. Reaching into `childRepo.list()` would skip all
   * six.
   */
  listChildren = async (relation: string, parentId: string, criteria: unknown = {}) => {
    const relations = this.childRelations();
    const rel = relations[relation];
    if (!rel) {
      const known = Object.keys(relations);
      throw createError.invalidOperation(
        `No child relation "${relation}" on ${(this as any).entityName ?? 'this entity'}. ` +
        (known.length
          ? `Known relations: ${known.join(', ')}.`
          : 'This entity has no inverse relations — nothing references it.')
      );
}
    const ChildService = await rel.load();
    const child: any = new ChildService(this.auth);
    return child.list({ ...((criteria ?? {}) as Record<string, any>), [rel.foreignField]: parentId });
};
}
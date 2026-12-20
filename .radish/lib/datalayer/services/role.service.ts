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

import { BaseService } from './_base.service';
import { RoleRepo } from '@core/repos/role.repo';
import { createRoleSchema, updateRoleSchema, roleCriteriaSchema } from '@datalayer/contracts/role';
import type { CreateRole, UpdateRole, RoleCriteria } from '@datalayer/contracts/role';
import { PermissionRegistry } from '@core/auth/permissions';
import type { ServiceAuth } from '@core/auth/guard';
// Cache for role permissions to avoid repeated DB queries
const rolePermissionCache = new Map<string, string[]>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const cacheTimestamps = new Map<string, number>();
// Cache for built-in roles list
let builtinRolesCache: any[] | null = null;
let builtinRolesCacheTime = 0;
export class RoleService extends BaseService {
  private repo = new RoleRepo(this.tenantScopeForRepo());
  constructor(auth: ServiceAuth) {
    super(auth);
}
  // List all roles (admin only for system roles)
  list = async (input: unknown) => {
    return this.instrument('list', async () => {
      this.guard.requireSignedIn();
      // Validate input criteria
      const criteria = roleCriteriaSchema.parse(input);
      const hasManage = await this.hasPermission('system:role:manage');
      if (!hasManage) {
        const e: any = new Error('FORBIDDEN');
        e.status = 403;
        throw e;
}
      const dbRoles = await this.repo.list(criteria);
      return {
        ...dbRoles,
    items: this.withMissingBuiltins(dbRoles.items)
};
});
};
  // Count all roles (admin only)
  count = async (input: unknown = {}) => {
    return this.instrument('count', async () => {
      this.guard.requireSignedIn();
      // Validate input criteria
      const criteria = roleCriteriaSchema.parse(input);
      const hasManage = await this.hasPermission('system:role:manage');
      if (!hasManage) {
        const e: any = new Error('FORBIDDEN');
        e.status = 403;
        throw e;
}
      const dbCount = await this.repo.count(criteria);
      // Only the builtins the store does NOT have. This used to add the whole table
      // unconditionally, so every app that seeds ADMIN/USER/API/ANONYMOUS from its
      // roles.json — which is every app — counted four roles more than the list showed.
      // A count that disagrees with the thing it counts is worse than no count.
      const stored = await this.repo.list({ limit: 500 } as any);
      const present = new Set((stored.items ?? []).map((r: any) => r?.key).filter(Boolean));
      const missing = this.getBuiltinRoles().filter((b: any) => !present.has(b.key)).length;
      return dbCount + missing;
});
};
  // Get role by ID
  get = async (id: string) => {
    return this.instrument('get', async () => {
      this.guard.requireSignedIn();
      const hasManage = await this.hasPermission('system:role:manage');
      if (!hasManage) {
        const e: any = new Error('FORBIDDEN');
        e.status = 403;
        throw e;
}
      return this.repo.get(id);
});
};
  /**
   * Alias for get() - fetches a single role by ID
   */
  getById = async (id: string) => {
    return this.get(id);
};
  // Get role by key (for lookups)
  getByKey = async (key: string) => {
    this.guard.requireSignedIn();
    const roles = await this.repo.list({ key, limit: 1 });
    return roles.items.length > 0 ? roles.items[0] : null;
};
  // Create a custom role
  create = async (input: unknown) => {
    return this.instrument('create', async () => {
      const hasManage = await this.hasPermission('system:role:manage');
      if (!hasManage) {
        const e: any = new Error('FORBIDDEN');
        e.status = 403;
        throw e;
}
      const data = await this.enforceWritePolicy(createRoleSchema.parse(input));
      // Validate all permissions exist in registry
      if (data.permissions) {
        const invalidPerms = data.permissions.filter((p: string) => !PermissionRegistry.exists(p));
        if (invalidPerms.length > 0) {
          throw new Error(`Invalid permissions: ${invalidPerms.join(', ')}`);
}
}
      return this.repo.create(data);
});
};
  // Update role
  update = async (id: string, input: unknown) => {
    return this.instrument('update', async () => {
      const hasManage = await this.hasPermission('system:role:manage');
      if (!hasManage) {
        const e: any = new Error('FORBIDDEN');
        e.status = 403;
        throw e;
}
      const role = await this.repo.get(id);
      if (!role) return null;
      // Prevent editing builtin system roles
      if (role.isSystem) {
        throw new Error('Cannot modify system roles');
}
      const data = await this.enforceWritePolicy(updateRoleSchema.parse(input), role);
      // Validate what is being ADDED, not what the role already holds.
      //
      // A role's permissions arrive from the roles blueprint through `seedRoles()`, which
      // writes through the model precisely because this check refuses keys the registry
      // does not list. So "held but not registered" is a normal state for a
      // blueprint-declared role, and validating the whole array made such a role
      // permanently uneditable: posting its own permissions back raised `Invalid
      // permissions: …`, so a label could not be changed.
      //
      // Measured on a role seeded from its own blueprint: all four of its permissions
      // failed `exists()`, and the only way the admin panel could save it at all was by
      // dropping them — which is what it did, silently, until the picker was fixed to
      // render them. Validating the delta keeps the real guarantee (an unknown permission
      // cannot be INTRODUCED here) and stops punishing a role for what the blueprint gave
      // it. Removing one still works: it is simply absent from the posted array.
      if (data.permissions) {
        const held = new Set<string>((role as any).permissions ?? []);
        const added = data.permissions.filter((p: string) => !held.has(p));
        const invalidPerms = added.filter((p: string) => !PermissionRegistry.exists(p));
        if (invalidPerms.length > 0) {
          throw new Error(`Invalid permissions: ${invalidPerms.join(', ')}`);
}
}
      return this.repo.update(id, data);
});
};
  // Delete role
  remove = async (id: string) => {
    return this.instrument('remove', async () => {
      const hasManage = await this.hasPermission('system:role:manage');
      if (!hasManage) {
        const e: any = new Error('FORBIDDEN');
        e.status = 403;
        throw e;
}
      const role = await this.repo.get(id);
      if (!role) return null;
      // Prevent deleting builtin system roles
      if (role.isSystem) {
        throw new Error('Cannot delete system roles');
}
      return this.repo.remove(id);
});
};
  /**
   * Atomically increment (or decrement) numeric fields.
   */
  increment = async (id: string, fields: Record<string, number>) => {
    return this.instrument('increment', async () => {
      this.guard.requireSignedIn();
      await this.requireAdminOr('role:edit:all');
      return this.repo.increment(id, fields);
});
};
  // Get permissions for a role key (used by auth system)
  getPermissionsForRole = async (roleKey: string): Promise<string[]> => {
    // Check DB first — if role exists with isSystem: false, use DB permissions
    // This allows overriding builtin roles (e.g., adding permissions to USER)
    try {
      const dbRole = await this.getByKey(roleKey);
      if (dbRole && dbRole.isSystem === false) {
        return dbRole.permissions || [];
}
      if (dbRole && (dbRole.permissions?.length ?? 0) > 0) {
        return dbRole.permissions ?? [];
}
} catch { /* DB lookup failed, fall through to builtins */ }
    // Fall back to builtin role permissions
    const builtinPerms = this.getBuiltinRolePermissions(roleKey);
    if (builtinPerms) {
      return builtinPerms;
}
    return [];
};
  // Get all available permissions from registry with metadata
  getAvailablePermissions = () => {
    this.guard.requireSignedIn();
    return PermissionRegistry.getAll();
};
  // Get permission metadata by key
  getPermissionInfo = (key: string) => {
    this.guard.requireSignedIn();
    return PermissionRegistry.get(key);
};
  // Validate a role configuration
  validateRole = (permissions: string[]) => {
    const invalid = permissions.filter(p => !PermissionRegistry.exists(p));
    return {
      valid: invalid.length === 0,
    invalidPermissions: invalid
};
};
  // Helper to get builtin role permissions (dynamically generated from schema)
  private getBuiltinRolePermissions(role: string): string[] | null {
    switch (role) {
      case 'ADMIN':
        return ['system:admin']; // Admin wildcard covers everything
      case 'USER':
        // Standard user permissions for own resources - dynamically include all user entities
        const userPerms = ['profile:view:own', 'profile:edit:own'];
                userPerms.push('user:view:own', 'user:create', 'user:edit:own');
        userPerms.push('profile:view:own', 'profile:create', 'profile:edit:own');
        return userPerms;
      case 'API':
        return ['api:access'];
      case 'ANONYMOUS':
        return []; // No default permissions — add via roles.json with isSystem: false
      default:
        return null; // Not a builtin role, needs DB lookup
}
}
  /**
   * The stored roles, plus any builtin the store does not have.
   *
   * This used to be `[...builtinRoles, ...dbRoles.items]`, and the admin panel showed
   * every seeded builtin TWICE — once from this hardcoded table and once as the real row
   * seeded from `roles.json`. Worse than cosmetic, because the two disagree about the
   * label: an app that names USER "Employee" in its blueprint got an "Employee" checkbox
   * and a "User" checkbox, both posting `USER`, with the synthetic one sorting first.
   * Seen on the invite form, where it reads as two different roles to grant.
   *
   * The DB row wins on every key it holds. It is the one with the app's own label, the
   * permissions the blueprint declared, and an id that `get()` can actually resolve —
   * the synthetic ids (`builtin-admin`) are not in any collection, so editing one 404s.
   *
   * The table still has a job: an app whose roles were never seeded must not show an
   * empty picker, because the auth layer behaves as though ADMIN, USER, API and ANONYMOUS
   * exist whether or not a row does. So it fills gaps, and nothing else.
   */
  private withMissingBuiltins(items: any[]) {
    const present = new Set((items ?? []).map((r: any) => r?.key).filter(Boolean));
    const missing = this.getBuiltinRoles().filter((b: any) => !present.has(b.key));
    return [...missing, ...(items ?? [])];
}
  // Get all built-in roles (for display in role management UI)
  private getBuiltinRoles() {
    const now = Date.now();
    // Check cache first
    if (builtinRolesCache && (now - builtinRolesCacheTime) < CACHE_TTL) {
      return builtinRolesCache;
}
    // Build fresh built-in roles
    const builtinRoles = [
      {
        id: 'builtin-admin',
    key: 'ADMIN',
    label: 'Administrator',
    description: 'Built-in administrator role with all permissions',
    permissions: this.getBuiltinRolePermissions('ADMIN') || [],
    isSystem: true,
    isBuiltin: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
},
      {
        id: 'builtin-user',
    key: 'USER',
    label: 'User',
    description: 'Built-in default user role with own-scoped permissions',
    permissions: this.getBuiltinRolePermissions('USER') || [],
    isSystem: true,
    isBuiltin: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
},
      {
        id: 'builtin-anonymous',
    key: 'ANONYMOUS',
    label: 'Anonymous',
    description: 'Built-in anonymous role (permissions managed in database)',
    permissions: [], // Will be resolved from DB if ANONYMOUS role exists
        isSystem: true,
    isBuiltin: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
},
      {
        id: 'builtin-api',
    key: 'API',
    label: 'API Key',
    description: 'Built-in role for API key access',
    permissions: this.getBuiltinRolePermissions('API') || [],
    isSystem: true,
    isBuiltin: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
}
    ];
    // Update cache
    builtinRolesCache = builtinRoles;
    builtinRolesCacheTime = now;
    return builtinRoles;
}
  // Resolve permissions for multiple roles (main auth function)
  resolvePermissionsForRoles = async (roles: string[]): Promise<string[]> => {
    const allPermissions: string[] = [];
    const now = Date.now();
    // Query ALL roles from DB first — this catches overridden builtins (isSystem: false)
    const rolesToQuery: string[] = [];
    const resolvedFromCache: Set<string> = new Set();
    for (const role of roles) {
      const cacheKey = `role:${role}`;
      const cached = rolePermissionCache.get(cacheKey);
      const cacheTime = cacheTimestamps.get(cacheKey);
      if (cached && cacheTime && (now - cacheTime) < CACHE_TTL) {
        allPermissions.push(...cached);
        resolvedFromCache.add(role);
} else {
        rolesToQuery.push(role);
}
}
    // Query DB for all uncached roles (including builtins that may be overridden)
    if (rolesToQuery.length > 0) {
      try {
        const roleRecords = await this.repo.list({
          key: { $in: rolesToQuery }
});
        const dbRoleMap = new Map<string, any>();
        for (const roleRecord of roleRecords.items) {
          dbRoleMap.set(roleRecord.key, roleRecord);
}
        for (const role of rolesToQuery) {
          const dbRole = dbRoleMap.get(role);
          if (dbRole && (dbRole.isSystem === false || ((dbRole.permissions?.length ?? 0) > 0))) {
            // DB role with explicit permissions — use DB permissions (overrides builtin)
            const rolePerms = dbRole.permissions || [];
            allPermissions.push(...rolePerms);
} else {
            // No DB override — fall back to builtin
            const builtinPerms = this.getBuiltinRolePermissions(role);
            if (builtinPerms) {
              allPermissions.push(...builtinPerms);
}
}
          // Update cache for this role
          const permsForCache = dbRole ? (dbRole.permissions || []) : (this.getBuiltinRolePermissions(role) || []);
          const cacheKey = `role:${role}`;
          rolePermissionCache.set(cacheKey, permsForCache);
          cacheTimestamps.set(cacheKey, now);
}
} catch (error) {
        // DB lookup failed — fall back to builtins for all unresolved roles
        for (const role of rolesToQuery) {
          if (!resolvedFromCache.has(role)) {
            const builtinPerms = this.getBuiltinRolePermissions(role);
            if (builtinPerms) allPermissions.push(...builtinPerms);
}
}
}
}
    return [...new Set(allPermissions)]; // Remove duplicates
};
  /**
   * Bulk create roles with optional validation
   * Useful for imports, backups, and seeding operations
   *
   * @param mode - 'insert' (default): Insert only, fails on duplicates
   *               'upsert': Update existing or insert new (safest for production)
   */
  bulkCreateWithValidation = async (inputs: unknown[], options?: {
    validate?: boolean;
    preserveIds?: boolean;
    matchFields?: string[];
    mode?: 'insert' | 'upsert' | 'update';
    onError?: 'throw' | 'collect';
}): Promise<{ inserted: any[] | number, updated?: number, errors: any[] }> => {
    const hasManage = await this.hasPermission('system:role:manage');
    if (!hasManage) {
      const e: any = new Error('FORBIDDEN');
      e.status = 403;
      throw e;
}
    const { validate = true, preserveIds = false, matchFields, mode = 'insert', onError = 'throw' } = options || {};
    const isPartial = mode === 'upsert' || mode === 'update';
    const validated: any[] = [];
    const errors: any[] = [];
    for (let i = 0; i < inputs.length; i++) {
      try {
        let data = inputs[i] as any;
        const { id: _id, _id: _oid, ...payload } = data;
        const recordId = _id || _oid;
        // Skip builtin system roles
        if (payload.isSystem || payload.isBuiltin) continue;
        if (validate) {
          data = isPartial ? updateRoleSchema.parse(payload) : createRoleSchema.parse(payload);
          if (data.permissions) {
            const invalidPerms = data.permissions.filter((p: string) => !PermissionRegistry.exists(p));
            if (invalidPerms.length > 0) {
              throw new Error(`Invalid permissions: ${invalidPerms.join(', ')}`);
}
}
} else {
          data = payload;
}
        if (recordId) data.id = recordId;
        validated.push(data);
} catch (error: any) {
        if (onError === 'throw') throw new Error(`Validation failed at index ${i}: ${error.message}`);
        errors.push({ index: i, record: inputs[i], error: error.message });
}
}
    if (mode === 'upsert') {
      const result = await this.repo.bulkUpsert(validated, {
        ...(matchFields ? { matchFields } : { matchField: 'id' }),
    preserveIds
});
      return { inserted: result.inserted, updated: result.updated, errors: [...errors, ...result.errors] };
} else if (mode === 'update') {
      let updated = 0;
      for (const data of validated) {
        const id = (data as any).id || (data as any)._id;
        if (!id) { errors.push({ index: validated.indexOf(data), record: data, error: 'Missing id for update' }); continue; }
        const existing = await this.repo.get(String(id));
        if (!existing) {
          if (onError === 'throw') throw new Error(`Record not found for update: ${id}`);
          errors.push({ index: validated.indexOf(data), record: data, error: `Record not found: ${id}` }); continue;
}
        await this.repo.update(String(id), data);
        updated++;
}
      return { inserted: [] as any, updated, errors };
} else {
      const inserted = await this.repo.bulkCreate(validated, { preserveIds });
      return { inserted, errors };
}
};
  /** Alias for bulkCreateWithValidation({ mode: 'update' }) */
  bulkUpdate = async (inputs: unknown[], options?: {
    validate?: boolean; onError?: 'throw' | 'collect';
}) => this.bulkCreateWithValidation(inputs, { ...options, mode: 'update' });
  /** Alias for bulkCreateWithValidation({ mode: 'upsert' }) */
  bulkUpsert = async (inputs: unknown[], options?: {
    validate?: boolean; preserveIds?: boolean; matchFields?: string[]; onError?: 'throw' | 'collect';
}) => this.bulkCreateWithValidation(inputs, { ...options, mode: 'upsert' });
  // ========================================
  // Metadata Methods Implementation
  // ========================================
  protected getEntityName(): string {
    return 'role';
}
  protected async checkMetadataPermissions(): Promise<void> {
    await this.requireAdminOr('role:edit:all');
}
  protected async loadEntityMetadata(): Promise<any> {
    const metadata = await import('@datalayer/contracts/metadata/role.metadata');
    return metadata.RoleEntityMetadata;
}
  protected async loadFieldsMetadata(): Promise<any> {
    const metadata = await import('@datalayer/contracts/metadata/role.metadata');
    const allFields = metadata.RoleFieldsMetadata;
    // Filter fields based on read context - only show fields that are exposed for reading
    const readableFields: any = {};
    for (const [fieldName, fieldMeta] of Object.entries(allFields)) {
      const field = fieldMeta as any;
      // Include field if:
      // 1. Not internal, OR
      // 2. Internal but explicitly exposed for reading
      if (!field.internal || (field.expose && field.expose.read !== false)) {
        readableFields[fieldName] = fieldMeta;
}
}
    return readableFields;
}
  /** Alias for remove() — see the note in profile.service.ts. */
  delete = async (id: string) => this.remove(id);
}
/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     ApiKey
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
import { ApiKeyRepo } from '@core/repos/apikey.repo';
import { createApiKeySchema, apiKeyCriteriaSchema } from '@datalayer/contracts/apikey';
import type { CreateApiKey, ApiKeyCriteria } from '@datalayer/contracts/apikey';
import { randomBytes, createHash } from 'crypto';
import type { ServiceAuth } from '@core/auth/guard';
import { createError } from '@core/util/errors';
export class ApiKeyService extends BaseService {
  private repo = new ApiKeyRepo(this.tenantScopeForRepo());
  constructor(auth: ServiceAuth) {
    super(auth);
}
  // Standard list method for generic handlers
  list = async (input: unknown) => {
    return this.instrument('list', async () => {
      this.guard.requireSignedIn();
      // Validate input criteria
      const criteria = apiKeyCriteriaSchema.parse(input);
      // For API keys, use userId-based filtering (not ownerId like other entities)
      const isAdmin = this.auth.roles.includes('ADMIN');
      const safe = isAdmin ? criteria : { ...criteria, userId: this.auth.userId };
      const keys = await this.repo.list(safe);
      // `data` is `items`. It used to be a hand-written allowlist of ten fields, which
      // meant every field added afterwards was silently absent from it — `userId`,
      // `tenantId`, `allTenants` and `permissions` all were, so a caller reading `data`
      // could not see the tenant scoping it had just stored, and had to read `items` and
      // re-pick instead.
      //
      // The allowlist was there to keep `tokenHash` off the wire, and it was not what did
      // that. Measured against a real store: `tokenHash` is declared `internal`, which
      // emits `select: false`, so a query never returns it. `toEntity` still maps the
      // path, so the KEY exists on the object — but its value is `undefined`, and
      // `JSON.stringify` omits undefined-valued keys, so it never serialises. A caller
      // asking for it back explicitly is refused by `sanitizeSelect()`. Two layers
      // protect it and neither is this list; the list's only distinctive effect was
      // dropping new fields.
      //
      // So an `internal` field needs no projection, and a projection cannot be kept
      // correct by hand — which is the general rule here, not a fact about API keys.
      return { ...keys, data: keys.items || [] };
});
};
  // Standard count method for generic handlers
  count = async (input: unknown = {}) => {
    return this.instrument('count', async () => {
      this.guard.requireSignedIn();
      // Validate input criteria
      const criteria = apiKeyCriteriaSchema.parse(input);
      // For API keys, use userId-based filtering (not ownerId like other entities)
      const isAdmin = this.auth.roles.includes('ADMIN');
      const safe = isAdmin ? criteria : { ...criteria, userId: this.auth.userId };
      return this.repo.count(safe);
});
};
  // Convenience method for listing user's keys
  listForUser = async (userId: string) => {
    const result = await this.list({ userId });
    return result.data || [];
};
  // Get specific API key (if user owns it)
  get = async (id: string) => {
    return this.instrument('get', async () => {
      this.guard.requireSignedIn();
      const key = await this.repo.get(id);
      if (!key) return null;
      const isAdmin = this.auth.roles.includes('ADMIN');
      if (!isAdmin && key.userId !== this.auth.userId) {
        throw new Error('FORBIDDEN');
}
      // tokenHash is not selected by default, so it's not in the response
      return key;
});
};
  /**
   * Alias for get() - fetches a single API key by ID
   */
  getById = async (id: string) => {
    return this.get(id);
};
  /**
   * A key must not be able to exceed the person issuing it.
   *
   * `create` spreads validated input straight into the row, so without this anyone
   * permitted to create a key could grant it `allTenants`, a tenant they do not belong
   * to, or any permission string they like — and issuing a key would be a privilege
   * escalation primitive rather than a convenience.
   *
   * The checks below are deliberately about the ISSUER's authority, not about roles named
   * in advance: an operator is whoever already holds `system:admin`, so an app that
   * renames its roles does not quietly lose the guard.
   *
   * There is a second, separate check at USE time in verify.ts — a key whose tenant is no
   * longer one of its holder's memberships stops working. Issue time alone would let a key
   * outlive the authority that created it.
   */
  protected async assertIssuable(data: Record<string, any>): Promise<void> {
    const isOperator = await this.hasPermission('system:admin');
    if (isOperator) return;
    if (data.allTenants === true) {
      throw createError.forbidden(
        'A key that spans every tenant can only be issued by an operator.'
      );
}
    // `tenants` is resolved once at the edge and carried on the principal — see
    // UserPrincipal.tenants. Absent means the app declares no boundary, so there is
    // nothing to check.
    const memberships = (this.auth.principal as any)?.tenants as string[] | undefined;
    if (data.tenantId && Array.isArray(memberships) && !memberships.includes(String(data.tenantId))) {
      throw createError.forbidden('You can only issue a key for a tenant you belong to.');
}
    // Additive, not narrowing: getResolvedPermissions() unions a key's `permissions` with
    // the role-derived set, so an unchecked list here grants rather than restricts. The
    // narrowing field is `scopes`, which needs no check for that reason.
    const wanted: string[] = Array.isArray(data.permissions) ? data.permissions : [];
    if (wanted.length > 0) {
      const held = await this.getResolvedPermissions();
      const excess = wanted.filter((p) => !held.includes(p));
      if (excess.length > 0) {
        throw createError.forbidden(
          `You cannot grant a key permissions you do not hold: ${excess.join(', ')}`
        );
}
}
}
  // Standard create method for generic handlers
  create = async (input: unknown) => {
    return this.instrument('create', async () => {
      this.guard.requireSignedIn();
      const data = await this.enforceWritePolicy(createApiKeySchema.parse(input));
      const userId = this.auth.userId;
      if (!userId) {
        throw new Error('Cannot create API key without user context');
}
      await this.assertIssuable(data);
      // Generate random token (32 bytes = 256 bits)
      const token = this.generateToken();
      const tokenHash = this.hashToken(token);
      const lastEight = token.slice(-8);
      const keyData = this.withOwner({
        ...data,
    userId,
    tokenHash,
    lastEight
});
      const created = await this.repo.create(keyData);
      // Return the created key info plus the plaintext token
      return {
        ...created,
    token // Only time the plaintext token is returned!
};
});
};
  // Convenience method with old name for backwards compatibility
  createKey = async (input: unknown) => {
    return this.create(input);
};
  // Standard remove method for generic handlers (same as revokeKey)
  remove = async (id: string) => {
    return this.instrument('remove', async () => {
      this.guard.requireSignedIn();
      const key = await this.repo.get(id);
      if (!key) return null;
      const isAdmin = this.auth.roles.includes('ADMIN');
      if (!isAdmin && key.userId !== this.auth.userId) {
        throw new Error('FORBIDDEN');
}
      // Update the key to mark as revoked
      const updated = await this.repo.update(id, { revoked: true });
      return updated;
});
};
  /**
   * Atomically increment (or decrement) numeric fields.
   */
  increment = async (id: string, fields: Record<string, number>) => {
    return this.instrument('increment', async () => {
      this.guard.requireSignedIn();
      await this.requireAdminOr('apiKey:edit:all');
      return this.repo.increment(id, fields);
});
};
  // Alias for remove() — consistent with other services
  delete = async (id: string) => {
    return this.remove(id);
};
  // Revoke (soft delete) an API key - convenience method
  revokeKey = async (id: string) => {
    return this.remove(id);
};
  // Verify API token and return associated user info
  verifyToken = async (token: string) => {
    if (!token) return null;
    const tokenHash = this.hashToken(token);
    const keys = await this.repo.list({ tokenHash });
    const key = keys.items?.[0];
    if (!key || key.revoked) return null;
    if (key.expiresAt && new Date(key.expiresAt) < new Date()) return null;
    // Update last used timestamp
    await this.repo.update(key.id, { lastUsedAt: new Date().toISOString() });
    return {
      userId: key.userId,
    scopes: key.scopes || [],
    keyId: key.id
};
};
  private generateToken(): string {
    // Generate random bytes and encode as base64url
    return randomBytes(32)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
}
  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
}
  /**
   * Bulk create API keys with optional validation
   * Note: This is primarily for backup/restore - new API keys should use create() to generate tokens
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
    await this.requireAdminOr('apiKey:create');
    const { validate = true, preserveIds = false, matchFields, mode = 'insert', onError = 'throw' } = options || {};
    const validated: any[] = [];
    const errors: any[] = [];
    for (let i = 0; i < inputs.length; i++) {
      try {
        let data = inputs[i] as any;
        if (validate && mode === 'insert') {
          if (!data.tokenHash || !data.ownerId) {
            throw new Error('Missing required fields: tokenHash, ownerId');
}
}
        validated.push(data);
} catch (error: any) {
        if (onError === 'throw') {
          throw new Error(`Validation failed at index ${i}: ${error.message}`);
}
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
    return 'apiKey';
}
  // Archive (soft delete) API key
  archive = async (id: string) => {
    this.guard.requireSignedIn();
    const item = await this.repo.get(id);
    if (!item) return null;
    // Check ownership - only user or admin can archive API keys
    const isAdmin = this.auth.roles.includes('ADMIN');
    if (!isAdmin && item.userId !== this.auth.userId) {
      throw new Error('FORBIDDEN');
}
    return this.repo.archive(id);
};
  // Restore API key from archive
  restore = async (id: string) => {
    this.guard.requireSignedIn();
    // Get archived item (includeArchived = true)
    const items = await this.repo.listIncludingArchived({ id, limit: 1 });
    const item = items.items[0];
    if (!item) return null;
    // Check ownership - only user or admin can restore API keys
    const isAdmin = this.auth.roles.includes('ADMIN');
    if (!isAdmin && item.userId !== this.auth.userId) {
      throw new Error('FORBIDDEN');
}
    return this.repo.restore(id);
};
  // List archived API keys
  listArchived = async (input: unknown = {}) => {
    this.guard.requireSignedIn();
    // For API keys, use userId-based filtering (not ownerId)
    const isAdmin = this.auth.roles.includes('ADMIN');
    const safe = isAdmin ? input : { ...input as any, userId: this.auth.userId };
    return this.repo.listArchived(safe);
};
  // List all API keys including archived
  listIncludingArchived = async (input: unknown = {}) => {
    this.guard.requireSignedIn();
    // For API keys, use userId-based filtering (not ownerId)
    const isAdmin = this.auth.roles.includes('ADMIN');
    const safe = isAdmin ? input : { ...input as any, userId: this.auth.userId };
    return this.repo.listIncludingArchived(safe);
};
  protected async checkMetadataPermissions(): Promise<void> {
    await this.requireAdminOr('apiKey:view:all');
}
  protected async loadEntityMetadata(): Promise<any> {
    const metadata = await import('@datalayer/contracts/metadata/apikey.metadata');
    return metadata.ApiKeyEntityMetadata;
}
  protected async loadFieldsMetadata(): Promise<any> {
    const metadata = await import('@datalayer/contracts/metadata/apikey.metadata');
    const allFields = metadata.ApiKeyFieldsMetadata;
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
}
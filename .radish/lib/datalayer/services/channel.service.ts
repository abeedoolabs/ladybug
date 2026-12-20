/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Channel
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
import { encryptField, decryptField, secretReference } from '@core/util/field-crypto';
import { ChannelRepo } from '@core/repos/channel.repo';
import { resolveMacros } from '@core/util/defaults';
import { createChannelSchema, updateChannelSchema, channelCriteriaSchema } from '@datalayer/contracts/channel';
import type { CreateChannel, UpdateChannel, ChannelCriteria } from '@datalayer/contracts/channel';
import type { ServiceAuth } from '@core/auth/guard';
import { createError } from '@core/util/errors';
export class ChannelService extends BaseService {
  /** Telemetry attribution — see the note in entity.service.ts. */
  protected getEntityName(): string {
    return 'channel';
}
  private repo = new ChannelRepo(this.tenantScopeForRepo());
  /**
   * Ownership check for sharing rights. Overrides the base, which denies by default —
   * only the entity services have a repo to ask.
   */
  protected async isOwnedByCaller(entityId: string): Promise<boolean> {
    const owner = this.getOwnerId();
    if (!owner) return false;
    const item: any = await this.repo.get(entityId);
    return !!item && item.ownerId === owner;
}
  /**
   * Reject the plausible-but-wrong way to publish something.
   *
   * A UI author reaching for a private/public toggle will try `update(id, { isPublic:
   * true })` or `{ visibility: 'public' }` before they find makePublic(). Neither is a
   * field, so Zod strips them and the update succeeds having changed nothing — the
   * failure mode this codebase produces over and over. Naming the real call costs one
   * branch.
   */
  protected rejectSharingPseudoFields(data: any): void {
    for (const key of ['isPublic', 'public', 'visibility', 'shared', 'isPrivate']) {
      if (data && Object.prototype.hasOwnProperty.call(data, key)) {
        throw createError.invalidOperation(
          `"${key}" is not a field on this entity. Sharing is held in grants, not on the ` +
          'record: use makePublic(id) / makePrivate(id) for everyone-signed-in, ' +
          'shareWith(id, userId | "role:NAME") for specific access, and getSharing(id) ' +
          'to read the current state.'
        );
}
}
}
  private entityName = 'channel';
  constructor(auth: ServiceAuth) {
    super(auth);
}
  // Field encryption lives in @core/util/field-crypto — one implementation shared by every
  // service, rather than a private copy per service. These thin wrappers keep the call
  // sites in this file reading the same as before.
  //
  // Guarded on HAS_ENCRYPTED_KEY_FIELDS, matching the import at the top of the file. On
  // HAS_SECRET_KEYS — the broader flag — these were emitted for a secretKey-only entity
  // whose import list does NOT carry encryptField/decryptField, so the service referred
  // to two names that were not in scope. Unreachable, because the call sites are guarded
  // per field and a secretKey field hashes rather than encrypts, but it is the same shape
  // as the undeclared repo that broke CommerceHub's PO sync.
  private encrypt(text: string): Promise<string> {
    return encryptField(text);
}
  private decrypt(encryptedText: string): Promise<string> {
    return decryptField(encryptedText);
}
  // Process secretKey and encryptedKey fields
  private async processSecretKeys(data: any) {
    const processed = { ...data };
    if (processed.url) {
      // secretReference, not slice(-4): for a PEM the last four characters are the tail
      // of "-----END PRIVATE KEY-----", so every record displayed the same useless
      // reference. Falls back to last-N for token-shaped values.
      const lastChars = secretReference(processed.url);
      // Encrypt for encryptedKey (API keys, etc.)
      processed.urlEncrypted = await this.encrypt(processed.url);
      processed.urlLastChars = lastChars;
      // Remove original secret from data
      delete processed.url;
}
    if (processed.secret) {
      // secretReference, not slice(-4): for a PEM the last four characters are the tail
      // of "-----END PRIVATE KEY-----", so every record displayed the same useless
      // reference. Falls back to last-N for token-shaped values.
      const lastChars = secretReference(processed.secret);
      // Encrypt for encryptedKey (API keys, etc.)
      processed.secretEncrypted = await this.encrypt(processed.secret);
      processed.secretLastChars = lastChars;
      // Remove original secret from data
      delete processed.secret;
}
    return processed;
}
  // Get decrypted value for encryptedKey fields
  async getDecryptedKey(id: string, keyField: string): Promise<string | null> {
    if (keyField === 'url') {
      const item = await this.repo.getWithSecrets(id);
      if (!item || !item.urlEncrypted) return null;
      return await this.decrypt(item.urlEncrypted);
}
    if (keyField === 'secret') {
      const item = await this.repo.getWithSecrets(id);
      if (!item || !item.secretEncrypted) return null;
      return await this.decrypt(item.secretEncrypted);
}
    return null;
}
  list = async (input: unknown) => {
    return this.instrument('list', async () => {
      // Parsed, like entity.service.ts does.
      //
      // This signature was `(criteria: any)` and the criteria were handed to the repo
      // unexamined, so the two service templates disagreed about what a caller may filter
      // by: one validated and rejected, the other passed anything through. Not an
      // access-control hole — the repo's SECURITY_CRITERIA_KEYS handling means a
      // caller-supplied $or/$and can only narrow, via find.$and — but an unvalidated input
      // surface on half the generated services, reached over REST, and a filter naming a
      // field the entity does not have behaved as an empty result rather than an error.
      //
      // Two kinds of caller had quietly come to depend on the absence, and both were fixed
      // rather than exempted, because leaving them would have meant keeping the surface:
      //
      //   - `limit` above 200. The base criteria schema caps it, and four CMS pages, the
      //     job snapshot panel and the synonym sync all asked for 500 or 1000. They use
      //     listAll() below, which is what "give me all of them" has meant on
      //     entity.service.ts since the same problem was fixed there.
      //   - a field absent from the entity's `filters` array. Those were already doing
      //     nothing useful: the repo received a key it does not index or interpret.
      //
      // Tenant partition — no-op unless getTenantField() is overridden for this entity.
      // Applied in every list(), not only entity.service.ts: whether an entity is
      // partitioned is decided by the resolver, and a template that silently skips the
      // call becomes an unpartitioned hole that looks identical to a partitioned one.
      let criteria: any = this.applyTenantPartition(
        await this.applyFieldExclusions(channelCriteriaSchema.parse(input))
      );
      // Layer 1: RBAC (works for anonymous with ANONYMOUS role)
      const hasViewAll = await this.hasPermission(`${this.entityName}:view:all`);
      if (hasViewAll) {
        return this.repo.list(criteria);
}
      // Remaining layers require authentication
      this.guard.requireSignedIn();
      // Layer 3: Scoped — relationship-based access (may return empty results, not 403)
      const scopedFilter = await this.getScopedFilter();
      if (scopedFilter) {
        return this.repo.list({ ...criteria, ...scopedFilter });
}
      // Layer 4: Grants — explicit per-record access
      const grantedIds = await this.getGrantedEntityIds(this.entityName, 'view');
      if (grantedIds.length > 0) {
        return this.repo.list({
          ...criteria,
          _id: { $in: grantedIds }
});
}
      throw createError.forbidden();
});
};
  /**
   * Every record this caller may see, not a page of them.
   *
   * The same primitive entity.service.ts grew, and for the same reason: list() caps at 200
   * and the criteria schema rejects anything larger, so with no service-level way to say
   * "all of them" callers invented one. On this template they got away with it, because
   * list() did not parse — four CMS pages asked for 500 or 1000 and were silently served
   * whatever the repo gave them. Parsing the criteria without supplying this would simply
   * have converted that into a thrown error on six working pages.
   *
   * It pages through this.list(), NOT this.repo.listAll(). That distinction is the whole
   * value: the repo method bypasses every access layer, so an export built on it returns
   * rows the caller may not read. Going through the service applies RBAC, scope, grants,
   * the tenant partition and field exclusions on every page.
   *
   * It raises rather than truncating, for the reason given on entity.service.ts: a partial
   * set reported as complete is the defect this exists to prevent.
   */
  listAll = async (
    input: unknown = {},
    options: { maxRecords?: number } = {}
  ): Promise<{ items: any[]; totalCount: number }> => {
    const maxRecords = options.maxRecords ?? 10000;
    const criteria = (input ?? {}) as Record<string, any>;
    const items: any[] = [];
    for (let page = 1; ; page++) {
      const result = await this.list({ ...criteria, limit: 200, page });
      items.push(...result.items);
      // Checked BEFORE deciding we are done, so it fires on a set that fits in one page
      // too — see entity.service.ts, where checking it afterwards meant a guard that only
      // triggered on large sets.
      if (items.length > maxRecords) {
        throw createError.invalidOperation(
          `listAll() reached ${maxRecords} records for ${this.entityName} and stopped. ` +
          'Narrow the criteria, or page deliberately with list({ limit, page }) — this ' +
          'refuses to return a partial set, because a partial set reported as complete is ' +
          'the defect it exists to prevent.'
        );
}
      if (result.items.length === 0) break;
      if (items.length >= (result.totalCount ?? items.length)) break;
}
    return { items, totalCount: items.length };
};
  get = async (id: string) => {
    return this.instrument('get', async () => {
      const item = await this.repo.get(id);
      if (!item) return null;
      // Apply field-level access exclusions
      const exclusions = await this.getFieldExclusions();
      if (exclusions.length > 0) {
        for (const ex of exclusions) {
          delete (item as any)[ex.replace(/^-/, '')];
}
}
      // Layer 1: RBAC (works for anonymous with ANONYMOUS role)
      const hasViewAll = await this.hasPermission(`${this.entityName}:view:all`);
      if (hasViewAll) return item;
      // Remaining layers require authentication
      this.guard.requireSignedIn();
      // Layer 3: Scoped
      if (await this.hasScopedAccess(item)) return item;
      // Layer 4: Grants
      if (await this.hasGrantAccess(this.entityName, id, 'view')) return item;
      throw createError.forbidden();
});
};
  /**
   * Alias for get() - fetches a single item by ID
   */
  getById = async (id: string) => {
    return this.get(id);
};
  create = async (input: unknown) => {
    this.rejectSharingPseudoFields(input as any);
    return this.instrument('create', async () => {
      this.guard.requireSignedIn();
      // Check create permission
      const hasCreate = await this.hasPermission(`${this.entityName}:create`);
      if (!hasCreate) {
        throw createError.forbidden();
}
      // access.write: stripped rather than refused on create — see enforceWritePolicy.
      const data = await this.enforceWritePolicy(createChannelSchema.parse(input));
      const processedData = await this.processSecretKeys(data);
      const resolved = resolveMacros(processedData, { userId: this.auth.userId });
      // Stamp the tenant — no-op unless this entity is partitioned. Without it a
    // partitioned app writes rows no query can see; that has needed a backfill utility
    // more than once across this fleet.
    const created = await this.repo.create(this.withTenant(resolved));
      return created;
});
};
  /**
   * Bulk create with validation - for cross-environment sync and data quality checks
   *
   * WARNING: Bypasses versioning and audit logs for performance.
   * Use for: data migrations, environment sync, bulk imports.
   *
   * @param inputs - Array of entity data to create
   * @param options.validate - Validate each record with Zod (default: true)
   * @param options.preserveIds - Keep existing _id fields (default: false)
   * @param options.onError - 'throw' (stop on first error) or 'collect' (continue, report all)
   * @returns { inserted: Entity[], errors: { index, record, error }[] }
   *
   * @example
   * // Cross-environment sync with validation
   * const result = await service.bulkCreateWithValidation(prodData, {
   *   validate: true,
   *   preserveIds: false,
   *   onError: 'collect'
   * });
   *
   * @example
   * // Fast import without validation (trust the data)
   * const result = await service.bulkCreateWithValidation(backupData, {
   *   validate: false,
   *   preserveIds: true
   * });
   *
   * @example
   * // Production restore with upsert mode
   * const result = await service.bulkCreateWithValidation(backupData, {
   *   mode: 'upsert',
   *   preserveIds: true
   * });
   */
  bulkCreateWithValidation = async (inputs: unknown[], options?: {
    validate?: boolean;
    preserveIds?: boolean;
    matchFields?: string[];
    mode?: 'insert' | 'upsert' | 'update';
    onError?: 'throw' | 'collect';
}): Promise<{ inserted: any[] | number, updated?: number, errors: any[] }> => {
    this.guard.requireSignedIn();
    // Require admin permission for bulk operations
    const hasAdmin = await this.hasPermission('system:admin');
    if (!hasAdmin) {
      throw createError.forbidden();
}
    const { validate = true, preserveIds = false, matchFields, mode = 'insert', onError = 'throw' } = options || {};
    const isPartial = mode === 'upsert' || mode === 'update';
    const validated: any[] = [];
    const errors: any[] = [];
    // Validate all inputs
    for (let i = 0; i < inputs.length; i++) {
      try {
        let data = inputs[i];
        // Split id off before validation — id is not in create/update schemas
        const { id: _id, _id: _oid, ...payload } = data as any;
        const recordId = _id || _oid;
        if (validate) {
          data = isPartial
            ? updateChannelSchema.parse(payload)
            : createChannelSchema.parse(payload);
} else {
          data = payload;
}
        // Reattach id for update/upsert routing
        if (recordId) {
          (data as any).id = recordId;
}
        // Process secret keys (encryption/hashing)
        data = await this.processSecretKeys(data);
        validated.push(data);
} catch (error: any) {
        if (onError === 'throw') {
          throw new Error(`Validation failed at index ${i}: ${error.message}`);
}
        errors.push({
          index: i,
    record: inputs[i],
    error: error.message
});
}
}
    // Resolve macros (system entities don't have ownerId)
    const resolved = validated.map(data =>
      resolveMacros(data, { userId: this.auth.userId })
    );
    // Choose operation mode
    if (mode === 'upsert') {
      const result = await this.repo.bulkUpsert(resolved, {
        ...(matchFields ? { matchFields } : { matchField: 'id' }),
    preserveIds
});
      return {
        inserted: result.inserted,
    updated: result.updated,
    errors: [...errors, ...result.errors]
};
} else if (mode === 'update') {
      // Strict update — reject records whose ID doesn't exist
      let updated = 0;
      for (const data of resolved) {
        const id = (data as any).id || (data as any)._id;
        if (!id) {
          errors.push({ index: resolved.indexOf(data), record: data, error: 'Missing id for update' });
          continue;
}
        const existing = await this.repo.get(String(id));
        if (!existing) {
          if (onError === 'throw') {
            throw new Error(`Record not found for update: ${id}`);
}
          errors.push({ index: resolved.indexOf(data), record: data, error: `Record not found: ${id}` });
          continue;
}
        await this.repo.update(String(id), data);
        updated++;
}
      return { inserted: 0, updated, errors };
} else {
      const inserted = await this.repo.bulkCreate(resolved, { preserveIds });
      return { inserted, errors };
}
};
  /** Alias for bulkCreateWithValidation({ mode: 'update' }) — bulk update existing records */
  bulkUpdate = async (inputs: unknown[], options?: {
    validate?: boolean;
    onError?: 'throw' | 'collect';
}): Promise<{ inserted: 0, updated?: number, errors: any[] }> => {
    return this.bulkCreateWithValidation(inputs, { ...options, mode: 'update' }) as any;
};
  /** Alias for bulkCreateWithValidation({ mode: 'upsert' }) — bulk upsert (insert or update) */
  bulkUpsert = async (inputs: unknown[], options?: {
    validate?: boolean;
    preserveIds?: boolean;
    matchFields?: string[];
    onError?: 'throw' | 'collect';
}): Promise<{ inserted: any, updated?: number, errors: any[] }> => {
    return this.bulkCreateWithValidation(inputs, { ...options, mode: 'upsert' });
};
  update = async (id: string, input: unknown) => {
    this.rejectSharingPseudoFields(input as any);
    return this.instrument('update', async () => {
      this.guard.requireSignedIn();
      const item = await this.repo.get(id);
      if (!item) return null;
      // Layer 1: RBAC
      const hasEditAll = await this.hasPermission(`${this.entityName}:edit:all`);
      if (!hasEditAll) {
        // Layer 3: Scoped
        if (await this.hasScopedAccess(item)) {
          // allowed
}
        // Layer 4: Grants
        else if (await this.hasGrantAccess(this.entityName, id, 'edit')) {
          // allowed
}
        else {
          throw createError.forbidden();
}
}
      // access.write: `item` is passed, so a restricted field that actually CHANGES is a
      // 403 while one the form round-tripped unchanged passes through.
      const data = await this.enforceWritePolicy(updateChannelSchema.parse(input), item);
      // Process secret keys if they're being updated
      const processedData = await this.processSecretKeys(data);
      const resolved = resolveMacros(processedData, { userId: this.auth.userId });
      // Call repo update method
      const updated = await this.repo.update(id, resolved);
      if (!updated) return null;
      return updated;
});
};
  // Soft delete - archive the entity
  archive = async (id: string) => {
    return this.instrument('archive', async () => {
      this.guard.requireSignedIn();
      // Check edit permission (archiving is an edit operation)
      const hasEditAll = await this.hasPermission(`${this.entityName}:edit:all`);
      if (!hasEditAll) {
        throw createError.forbidden();
}
      const item = await this.repo.get(id);
      if (!item) return null;
      const archived = await this.repo.archive(id);
      return archived;
});
};
  // Restore archived entity
  restore = async (id: string) => {
    return this.instrument('restore', async () => {
      this.guard.requireSignedIn();
      // Check edit permission (restoring is an edit operation)
      const hasEditAll = await this.hasPermission(`${this.entityName}:edit:all`);
      if (!hasEditAll) {
        throw createError.forbidden();
}
      // Get archived item
      const items = await this.repo.listIncludingArchived({ id, limit: 1 });
      const item = items.items[0];
      if (!item) return null;
      const restored = await this.repo.restore(id);
      return restored;
});
};
  // List including archived entities
  listIncludingArchived = async (criteria: any) => {
    this.guard.requireSignedIn();
    // Check if user has permission to view this entity type
    const hasViewAll = await this.hasPermission(`${this.entityName}:view:all`);
    if (!hasViewAll) {
      throw createError.forbidden();
}
    return this.repo.listIncludingArchived(criteria);
};
  // Hard delete - permanently remove (admin only, use with caution)
  remove = async (id: string) => {
    return this.instrument('remove', async () => {
      this.guard.requireSignedIn();
      // Hard delete requires system:admin (more restrictive than edit:all)
      const hasSystemAdmin = await this.hasPermission('system:admin');
      if (!hasSystemAdmin) {
        throw createError.forbidden();
}
      const item = await this.repo.get(id);
      if (!item) return null;
      return this.repo.remove(id);
});
};
  /**
   * Atomically increment (or decrement) numeric fields.
   * Uses MongoDB $inc — no read-modify-write race conditions.
   */
  increment = async (id: string, fields: Record<string, number>) => {
    return this.instrument('increment', async () => {
    this.guard.requireSignedIn();
    const hasAdmin = await this.hasPermission('system:admin');
    if (!hasAdmin) {
      throw createError.forbidden();
}
    return this.repo.increment(id, fields);
});
};
  // Alias for remove - common method name
  delete = async (id: string) => {
    return this.remove(id);
};
  count = async (criteria: any = {}) => {
    return this.instrument('count', async () => {
      // Layer 1: RBAC (works for anonymous)
      const hasViewAll = await this.hasPermission(`${this.entityName}:view:all`);
      if (hasViewAll) {
        return this.repo.count(criteria);
}
      this.guard.requireSignedIn();
      // Scoped: count scoped records (may be 0, that's OK)
      const scopedFilter = await this.getScopedFilter();
      if (scopedFilter) {
        return this.repo.count({ ...criteria, ...scopedFilter });
}
      // Grants: count granted records
      const grantedIds = await this.getGrantedEntityIds(this.entityName, 'view');
      if (grantedIds.length > 0) {
        return this.repo.count({ ...criteria, _id: { $in: grantedIds } });
}
      throw createError.forbidden();
});
};
  /**
   * Throw unless the caller may edit this record. Public because a sibling service needs
   * to ask: writing a translation of a localized field is editing the record, and the
   * rule is deliberately that one — whoever may edit it may translate it.
   *
   * The same layers `update()` applies, in the same order. THREE layers, not four: a
   * system-ownership entity has no owner to compare against, which is the whole
   * difference between this template and entity.service.ts. A copy of the four-layer
   * version here would read an `ownerId` that these records do not carry and quietly
   * refuse every caller who is not an administrator.
   */
  requireEditAccess = async (id: string): Promise<void> => {
    this.guard.requireSignedIn();
    // Layer 1: RBAC
    if (await this.hasPermission(`${this.entityName}:edit:all`)) return;
    const item = await this.repo.get(id);
    if (!item) throw createError.notFound();
    // Layer 3: Scoped
    if (await this.hasScopedAccess(item)) return;
    // Layer 4: Grants
    if (await this.hasGrantAccess(this.entityName, id, 'edit')) return;
    throw createError.forbidden();
};
  async getFieldsMetadata() {
    this.guard.requireSignedIn();
    // Check if user has permission to view this entity type
    const hasViewAll = await this.hasPermission(`${this.entityName}:view:all`);
    if (!hasViewAll) {
      throw createError.forbidden();
}
    const metadata = await import('@datalayer/contracts/metadata/channel.metadata');
    const allFields = metadata.ChannelFieldsMetadata;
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

  // Tenant partition: every query is ANDed with Channel.orgId === the active tenant.
  // Generated because Channel refs the tenancy boundary Org.
  protected getTenantField(): string | null {
    return "orgId";
  }
}
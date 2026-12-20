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
import { ProfileRepo } from '@core/repos/profile.repo';
import { updateProfileSchema, profileCriteriaSchema } from '@datalayer/contracts/profile';
import type { UpdateProfile, ProfileCriteria } from '@datalayer/contracts/profile';
import type { ServiceAuth } from '@core/auth/guard';
import { createError } from '@core/util/errors';
export class ProfileService extends BaseService {
  private repo = new ProfileRepo(this.tenantScopeForRepo());
  constructor(auth: ServiceAuth) {
    super(auth);
}
  /**
   * Get the current user's profile
   */
  /**
   * The caller's profile, or null.
   *
   * READ ONLY. This used to create a profile when none existed — labelled "migration
   * support" — which meant any login by a profileless user silently inserted a row, from
   * a GET. Service and temp accounts accumulated orphans and profile counts drifted
   * upward with no obvious cause. Reported from oneTomy, where a day of testing left 6.
   *
   * Use ensureMine() where a profile genuinely must exist.
   */
  getMine = async () => {
    this.guard.requireUser();
    const userId = this.ownerIdOrThrow();
    const result = await this.repo.list({ userId, limit: 1 });
    return result.items[0] ?? null;
};
  /**
   * The caller's profile, creating an empty one if absent.
   *
   * The write half of getMine(), split out so the creation is a decision at the call
   * site rather than a side effect of reading. Correct on paths that already write —
   * updateMine(), onboarding, registration — and wrong on a GET.
   */
  ensureMine = async () => {
    this.guard.requireUser();
    const userId = this.ownerIdOrThrow();
    const result = await this.repo.list({ userId, limit: 1 });
    if (result.items[0]) return result.items[0];
    return this.repo.create({
      userId,
    ownerId: userId,
    timezone: 'UTC',
    locale: 'en-US'
});
};
  /**
   * Update the current user's profile
   */
  updateMine = async (input: unknown) => {
    this.guard.requireUser();
    const userId = this.ownerIdOrThrow();
    const data = await this.enforceWritePolicy(updateProfileSchema.parse(input));
    // Find existing profile
    const result = await this.repo.list({ userId, limit: 1 });
    const profile = result.items[0];
    if (!profile) {
      // Create if doesn't exist
      return this.repo.create({
        ...data,
    userId,
    ownerId: userId
});
}
    // Update existing
    return this.repo.update(profile.id, data);
};
  /**
   * Admin: Get any user's profile by userId
   */
  getByUserId = async (userId: string) => {
    await this.requireAdminOr('profile:view:all');
    const result = await this.repo.list({ userId, limit: 1 });
    return result.items[0] || null;
};
  /**
   * Admin: Update any user's profile
   */
  updateByUserId = async (userId: string, input: unknown) => {
    await this.requireAdminOr('profile:edit:all');
    const data = await this.enforceWritePolicy(updateProfileSchema.parse(input));
    const result = await this.repo.list({ userId, limit: 1 });
    const profile = result.items[0];
    if (!profile) {
      return this.repo.create({
        ...data,
    userId,
    ownerId: userId
});
}
    return this.repo.update(profile.id, data);
};
  /**
   * List profiles (admin only)
   */
  list = async (input: unknown) => {
    return this.instrument('list', async () => {
      // Validate input criteria
      const criteria = profileCriteriaSchema.parse(input);
      await this.requireAdminOr('profile:view:all');
      return this.repo.list(criteria);
});
};
  /**
   * Count profiles (admin only)
   */
  count = async (input: unknown = {}) => {
    return this.instrument('count', async () => {
      // Validate input criteria
      const criteria = profileCriteriaSchema.parse(input);
      await this.requireAdminOr('profile:view:all');
      return this.repo.count(criteria);
});
};
  /**
   * Get profile by ID (admin only)
   */
  get = async (id: string) => {
    return this.instrument('get', async () => {
      await this.requireAdminOr('profile:view:all');
      return this.repo.get(id);
});
};
  /**
   * Alias for get() - fetches a single profile by ID
   */
  getById = async (id: string) => {
    return this.get(id);
};
  /**
   * Create profile (admin only)
   */
  create = async (input: unknown) => {
    return this.instrument('create', async () => {
      await this.requireAdminOr('profile:create');
      // Profile creation is typically handled automatically, but included for completeness
      return this.repo.create(await this.enforceWritePolicy(input as any));
});
};
  /**
   * Update profile by ID (admin only)
   */
  update = async (id: string, input: unknown) => {
    return this.instrument('update', async () => {
      await this.requireAdminOr('profile:edit:all');
      const data = await this.enforceWritePolicy(updateProfileSchema.parse(input));
      return this.repo.update(id, data);
});
};
  /**
   * Hard delete profile (admin only)
   */
  remove = async (id: string) => {
    return this.instrument('remove', async () => {
      await this.requireAdminOr('profile:delete:all');
      return this.repo.remove(id);
});
};
  /**
   * Atomically increment (or decrement) numeric fields.
   */
  increment = async (id: string, fields: Record<string, number>) => {
    return this.instrument('increment', async () => {
      this.guard.requireSignedIn();
      const item = await this.repo.get(id);
      if (!item) return null;
      const hasEditAll = await this.hasPermission(`profile:edit:all`);
      if (!hasEditAll) {
        const hasEditOwn = await this.hasPermission(`profile:edit:own`);
        if (!(hasEditOwn && (item as any).ownerId === this.getOwnerId())) {
          throw createError.forbidden();
}
}
      return this.repo.increment(id, fields);
});
};
  /**
   * Archive profile (soft delete) - admin only
   */
  archive = async (id: string) => {
    await this.requireAdminOr('profile:archive:all');
    return this.repo.archive(id);
};
  /**
   * Restore profile from archive - admin only
   */
  restore = async (id: string) => {
    await this.requireAdminOr('profile:restore:all');
    return this.repo.restore(id);
};
  /**
   * List archived profiles (admin only)
   */
  listArchived = async (input: unknown = {}) => {
    // Validate input criteria
    const criteria = profileCriteriaSchema.parse(input);
    await this.requireAdminOr('profile:view:all');
    return this.repo.listArchived(criteria);
};
  /**
   * List including archived profiles (admin only)
   */
  listIncludingArchived = async (input: unknown = {}) => {
    // Validate input criteria
    const criteria = profileCriteriaSchema.parse(input);
    await this.requireAdminOr('profile:view:all');
    return this.repo.listIncludingArchived(criteria as any);
};
  /**
   * Bulk create profiles with optional validation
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
    await this.requireAdminOr('profile:create');
    const { validate = true, preserveIds = false, matchFields, mode = 'insert', onError = 'throw' } = options || {};
    const validated: any[] = [];
    const errors: any[] = [];
    const isPartial = mode === 'upsert' || mode === 'update';
    // Validate all inputs
    for (let i = 0; i < inputs.length; i++) {
      try {
        let data = inputs[i] as any;
        const { id: _id, _id: _oid, ...payload } = data;
        const recordId = _id || _oid;
        if (validate) {
          if (!payload.userId && mode === 'insert') {
            throw new Error('Missing required field: userId');
}
          data = updateProfileSchema.parse(payload);
} else {
          data = payload;
}
        if (recordId) data.id = recordId;
        // Ensure userId is set as ownerId (skip for update mode — records already have owners)
        if (mode !== 'update' && !data.ownerId) {
          data.ownerId = data.userId;
}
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
    // Choose operation mode
    if (mode === 'upsert') {
      const result = await this.repo.bulkUpsert(validated, {
        ...(matchFields ? { matchFields } : { matchField: 'id' }),
    preserveIds
});
      return {
        inserted: result.inserted,
    updated: result.updated,
    errors: [...errors, ...result.errors]
};
} else if (mode === 'update') {
      let updated = 0;
      for (const data of validated) {
        const id = (data as any).id || (data as any)._id;
        if (!id) {
          errors.push({ index: validated.indexOf(data), record: data, error: 'Missing id for update' });
          continue;
}
        const existing = await this.repo.get(String(id));
        if (!existing) {
          if (onError === 'throw') throw new Error(`Record not found for update: ${id}`);
          errors.push({ index: validated.indexOf(data), record: data, error: `Record not found: ${id}` });
          continue;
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
    return 'profile';
}
  protected async checkMetadataPermissions(): Promise<void> {
    await this.requireAdminOr('profile:edit:all');
}
  protected async loadEntityMetadata(): Promise<any> {
    const metadata = await import('@datalayer/contracts/metadata/profile.metadata');
    return metadata.ProfileEntityMetadata;
}
  protected async loadFieldsMetadata(): Promise<any> {
    const metadata = await import('@datalayer/contracts/metadata/profile.metadata');
    const allFields = metadata.ProfileFieldsMetadata;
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
  /**
   * Alias for remove(). Entity services emit both `delete` and `remove`; builtin
   * services emitted only `remove`, and the admin scaffold is written against the entity
   * shape — so deleting a setting from the admin panel threw. One surface, either name.
   */
  delete = async (id: string) => this.remove(id);
}
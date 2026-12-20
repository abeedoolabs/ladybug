/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     User
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

import { BaseService , type ChildRelation } from './_base.service';
import { UserRepo } from '@core/repos/user.repo';
import { resolveMacros } from '@core/util/defaults';
import { createUserSchema, updateUserSchema, userCriteriaSchema } from '@datalayer/contracts/user';
import type { CreateUser, UpdateUser, User, UserCriteria } from '@datalayer/contracts/user';
import type { ServiceAuth } from '@core/auth/guard';
import { createError } from '@core/util/errors';
import { ProfileService } from './profile.service';
import { ApiKeyService } from './apikey.service';
import { PasswordResetTokenService } from './passwordresettoken.service';
import { InvitationService } from './invitation.service';
import { SettingService } from './setting.service';
import { JobExecutionService } from './jobexecution.service';
export class UserService extends BaseService {
  /**
   * Telemetry attribution. The base class throws, so a service without this logs
   * `entity: "unknown"` on every call — oneTomy met ~80 identical
   * `unknown.list: Access denied` lines and had to read the generator to learn which
   * entity had refused.
   */
  protected getEntityName(): string {
    return 'user';
}
  private repo = new UserRepo(this.tenantScopeForRepo());
  private entityName = 'user';
  constructor(auth: ServiceAuth) {
    super(auth);
}
  /**
   * Get the current user's own record
   */
  getMe = async (): Promise<User | null> => {
    this.guard.requireSignedIn();
    const userId = this.auth.userId;
    if (!userId) return null;
    return this.repo.get(userId);
};
  /**
   * Update the current user's own record.
   *
   * THE DENYLIST BELOW IS THE ONLY THING STANDING BETWEEN A SIGNED-IN USER AND THE
   * ADMIN-ONLY FIELDS ON THEIR OWN DOCUMENT. `updateUserSchema` is the full update
   * contract — it has to be, because `update()` uses it too — so every sensitive field
   * reaches here and is removed by name. A field added to the entity and forgotten here
   * is self-service by default, which is the wrong way round and is why each entry
   * below says what it would cost.
   *
   * Add to it when you add a field that the holder of the account must not set.
   */
  updateMe = async (input: unknown): Promise<User | null> => {
    this.guard.requireSignedIn();
    const userId = this.auth.userId;
    if (!userId) return null;
    const data = await this.enforceWritePolicy(updateUserSchema.parse(input));
    const sanitized: any = { ...data };
    // Self-granted roles and permissions: privilege escalation in one PATCH.
    delete sanitized.roles;
    delete sanitized.permissions;
    // Self-reactivation after an administrator switched the account off.
    delete sanitized.isActive;
    // Where the account's password lives. A directory user who could set this to
    // 'local' would be re-enabling the password-reset flow for themselves, and the
    // reset writes a local passwordHash — a credential the directory cannot revoke. The
    // guard in AuthService.forgotPassword is worth nothing if its input is writable by
    // the person it is guarding against.
    delete sanitized.authProvider;
    // Which tenant the account belongs to. Nothing in the generated layer scopes on
    // `User.tenantId` today — tenancy is per-entity — but an app that reads it for
    // scoping and left this writable would be handing every user a tenant switch on
    // their own profile. Denied because the field exists, not because a reader does.
    delete sanitized.tenantId;
    // How the account came to exist (register / invite / ldap). Audit provenance, so the
    // holder of the account is the one person who must not be able to rewrite it.
    delete sanitized.registrationSource;
    const resolved = resolveMacros(sanitized, { userId });
    return this.repo.update(userId, resolved);
};
  /**
   * List users — all of them with `user:view:all`, otherwise just yourself.
   *
   * ## One shape, three branches
   *
   * This returned THREE different shapes: `repo.list()`'s full `ListResult` for an admin,
   * `{ items: [] }` for a principal with no user id, and `{ items, nextCursor }` for a
   * caller reading themselves. So `totalCount`, `page`, `totalPages`, `limit` and
   * `truncated` were all `undefined` for every non-admin caller, and a pager built on
   * `totalCount` silently showed nothing while the call itself succeeded. Reported by
   * oneTomy.
   *
   * Nothing caught it because the return type is inferred: the union is what the compiler
   * sees, and every consumer reads `items`, which all three members have. The fix is to
   * return the same shape from every branch — a self-read is a one-row page, which is a
   * perfectly ordinary `ListResult`.
   */
  list = async (input: unknown) => {
    return this.instrument('list', async () => {
      this.guard.requireSignedIn();
      // Validate input criteria
      const criteria = userCriteriaSchema.parse(input);
      // Check if user has permission to view all users
      const hasViewAll = await this.hasPermission(`${this.entityName}:view:all`);
      if (hasViewAll) {
        // Admin: return all users
        return this.repo.list(criteria);
}
      // Regular user: return only self, as a one-row page rather than a different shape.
      const userId = this.auth.userId;
      const user = userId ? await this.repo.get(userId) : null;
      const items = user ? [user] : [];
      return {
        items,
    totalCount: items.length,
    page: 1,
    totalPages: items.length,
    limit: criteria.limit ?? items.length,
        // The page IS the whole set the caller may see. Reporting true here would say
        // "there is more", which for a self-read there never is.
        truncated: false,
    nextCursor: undefined
};
});
};
  /**
   * Get a specific user by ID
   * Admins can get any user, regular users can only get themselves
   */
  get = async (id: string, populate?: string | string[] | { paths: string[]; depth?: number }): Promise<User | null> => {
    return this.instrument('get', async () => {
      this.guard.requireSignedIn();
      const item = await this.repo.get(id, populate);
      if (!item) return null;
      // Check if user has permission to view all users
      const hasViewAll = await this.hasPermission(`${this.entityName}:view:all`);
      if (hasViewAll) {
        // Admin: can view any user
        return item;
}
      // Regular user: can only view self
      if (id === this.auth.userId) {
        return item;
}
      throw createError.forbidden();
});
};
  /**
   * Alias for get() - fetches a single user by ID
   */
  getById = async (id: string, populate?: string | string[] | { paths: string[]; depth?: number }): Promise<User | null> => {
    return this.get(id, populate);
};
  /**
   * Create a new user - admin only
   */
  create = async (input: unknown): Promise<User> => {
    return this.instrument('create', async () => {
      // Check create permission (admin only for users)
      const hasCreate = await this.hasPermission('system:admin');
      if (!hasCreate) {
        throw createError.forbidden();
}
      const data = createUserSchema.parse(input);
      const resolved = resolveMacros(data, { userId: this.auth.userId });
      const created = await this.repo.create(resolved);
      return created;
});
};
  /**
   * Update any user - admin only
   * Regular users should use updateMe() instead
   */
  update = async (id: string, input: unknown): Promise<User | null> => {
    return this.instrument('update', async () => {
      // Check edit all permission (admin only)
      const hasEditAll = await this.hasPermission(`${this.entityName}:edit:all`);
      if (!hasEditAll) {
        throw createError.forbidden();
}
      const item = await this.repo.get(id);
      if (!item) return null;
      const data = await this.enforceWritePolicy(updateUserSchema.parse(input), item);
      const resolved = resolveMacros(data, { userId: this.auth.userId });
      const updated = await this.repo.update(id, resolved);
      if (!updated) return null;
      return updated;
});
};
  /**
   * Count users - admin only
   */
  count = async (input: unknown = {}): Promise<number> => {
    return this.instrument('count', async () => {
      this.guard.requireSignedIn();
      const criteria = userCriteriaSchema.parse(input);
      // Check if user has permission to view all users
      const hasViewAll = await this.hasPermission(`${this.entityName}:view:all`);
      if (hasViewAll) {
        return this.repo.count(criteria);
}
      // Regular users can only count themselves (always 1)
      return 1;
});
};
  /**
   * Delete user - admin only
   */
  remove = async (id: string): Promise<User | null> => {
    return this.instrument('remove', async () => {
      const hasDelete = await this.hasPermission('system:admin');
      if (!hasDelete) {
        throw createError.forbidden();
}
      const item = await this.repo.get(id);
      if (!item) return null;
      await this.repo.remove(id);
      return item;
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
      const hasEditAll = await this.hasPermission(`${this.entityName}:edit:all`);
      if (!hasEditAll) {
        const hasEditOwn = await this.hasPermission(`${this.entityName}:edit:own`);
        if (!(hasEditOwn && (item as any).ownerId === this.getOwnerId())) {
          throw createError.forbidden();
}
}
      return this.repo.increment(id, fields);
});
};
  // Alias for remove
  delete = this.remove;
  /**
   * Bulk create/update/upsert users with validation.
   * Requires system:admin permission.
   *
   * @param inputs - Array of user data
   * @param options.validate - Apply Zod validation (default: true)
   * @param options.preserveIds - Keep existing _id fields (default: false)
   * @param options.mode - 'insert' (default), 'upsert', or 'update'
   * @param options.onError - 'throw' (stop on first error) or 'collect' (continue, report all)
   */
  bulkCreateWithValidation = async (inputs: unknown[], options?: {
    validate?: boolean;
    preserveIds?: boolean;
    matchFields?: string[];
    mode?: 'insert' | 'upsert' | 'update';
    onError?: 'throw' | 'collect';
}): Promise<{ inserted: any[] | number, updated?: number, errors: any[] }> => {
    this.guard.requireSignedIn();
    const hasAdmin = await this.hasPermission('system:admin');
    if (!hasAdmin) {
      throw createError.forbidden();
}
    const { validate = true, preserveIds = false, matchFields, mode = 'insert', onError = 'throw' } = options || {};
    const isPartial = mode === 'upsert' || mode === 'update';
    const validated: any[] = [];
    const errors: any[] = [];
    for (let i = 0; i < inputs.length; i++) {
      try {
        let data = inputs[i];
        const { id: _id, _id: _oid, ...payload } = data as any;
        const recordId = _id || _oid;
        if (validate) {
          data = isPartial
            ? updateUserSchema.parse(payload)
            : createUserSchema.parse(payload);
} else {
          data = payload;
}
        if (recordId) (data as any).id = recordId;
        validated.push(data);
} catch (error: any) {
        if (onError === 'throw') {
          throw new Error(`Validation failed at index ${i}: ${error.message}`);
}
        errors.push({ index: i, record: inputs[i], error: error.message });
}
}
    const resolved = validated.map(data =>
      resolveMacros(data, { userId: this.auth.userId })
    );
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
  // Archive (soft delete) user
  archive = async (id: string) => {
    return this.instrument('archive', async () => {
      this.guard.requireSignedIn();
      const item = await this.repo.get(id);
      if (!item) return null;
      // Check if user has permission to archive this item
      await this.checkArchivePermission(id);
      return this.repo.archive(id);
});
};
  // Restore user from archive
  restore = async (id: string) => {
    return this.instrument('restore', async () => {
      this.guard.requireSignedIn();
      // Get archived item (includeArchived = true)
      const items = await this.repo.listIncludingArchived({ id, limit: 1 });
      const item = items.items[0];
      if (!item) return null;
      // Check if user has permission to restore this item
      await this.checkRestorePermission(id);
      return this.repo.restore(id);
});
};
  // List archived users
  listArchived = async (input: unknown = {}) => {
    this.guard.requireSignedIn();
    // Validate input criteria
    const criteria = userCriteriaSchema.parse(input);
    // Check if user has permission to view archived users
    const hasViewAll = await this.hasPermission(`user:view:all`);
    const hasViewOwn = await this.hasPermission(`user:view:own`);
    if (!hasViewAll && !hasViewOwn) {
      throw createError.forbidden();
}
    // If user only has 'own' permission, scope to their own user record (users own themselves)
    const filter = hasViewAll ? criteria : { ...criteria, id: this.auth.userId };
    return this.repo.listArchived(filter);
};
  // List all users including archived
  listIncludingArchived = async (input: unknown = {}) => {
    this.guard.requireSignedIn();
    // Validate input criteria
    const criteria = userCriteriaSchema.parse(input);
    // Check if user has permission to view users
    const hasViewAll = await this.hasPermission(`user:view:all`);
    const hasViewOwn = await this.hasPermission(`user:view:own`);
    if (!hasViewAll && !hasViewOwn) {
      throw createError.forbidden();
}
    // If user only has 'own' permission, scope to their own user record (users own themselves)
    const filter = hasViewAll ? criteria : { ...criteria, id: this.auth.userId };
    return this.repo.listIncludingArchived(filter as any);
};
  // Permission check methods
  private async checkArchivePermission(id: string) {
    const hasArchiveAll = await this.hasPermission(`user:archive:all`);
    const hasArchiveOwn = await this.hasPermission(`user:archive:own`);
    if (!hasArchiveAll && !hasArchiveOwn) {
      throw createError.forbidden();
}
    // If user only has 'own' permission, check ownership (users own themselves)
    if (hasArchiveOwn && !hasArchiveAll) {
      if (id !== this.auth.userId) {
        throw createError.forbidden();
}
}
}
  private async checkRestorePermission(id: string) {
    const hasRestoreAll = await this.hasPermission(`user:restore:all`);
    const hasRestoreOwn = await this.hasPermission(`user:restore:own`);
    if (!hasRestoreAll && !hasRestoreOwn) {
      throw createError.forbidden();
}
    // If user only has 'own' permission, check ownership (users own themselves)
    if (hasRestoreOwn && !hasRestoreAll) {
      if (id !== this.auth.userId) {
        throw createError.forbidden();
}
}
}
  /**
   * Archive entity and cascade to dependent entities
   */
  archiveCascade = async (id: string) => {
    // Check permissions - same as regular archive
    await this.checkArchivePermission(id);
    const profileService = new ProfileService(this.auth);
    const apikeyService = new ApiKeyService(this.auth);
    const passwordresettokenService = new PasswordResetTokenService(this.auth);
    const invitationService = new InvitationService(this.auth);
    const settingService = new SettingService(this.auth);
    const jobexecutionService = new JobExecutionService(this.auth);
    // Archive all Profile records with userId
    // Drain, do not page: archive() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Archive all Profile records with userId: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await profileService.list({ userId: id, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await profileService.archive(item.id);
}
}
    // Archive all ApiKey records with userId
    // Drain, do not page: archive() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Archive all ApiKey records with userId: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await apikeyService.list({ userId: id, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await apikeyService.archive(item.id);
}
}
    // Archive all PasswordResetToken records with userId
    // Drain, do not page: archive() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Archive all PasswordResetToken records with userId: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await passwordresettokenService.list({ userId: id, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await passwordresettokenService.archive(item.id);
}
}
    // Archive all Invitation records with acceptedUserId
    // Drain, do not page: archive() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Archive all Invitation records with acceptedUserId: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await invitationService.list({ acceptedUserId: id, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await invitationService.archive(item.id);
}
}
    // Archive all Invitation records with invitedBy
    // Drain, do not page: archive() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Archive all Invitation records with invitedBy: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await invitationService.list({ invitedBy: id, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await invitationService.archive(item.id);
}
}
    // Archive all Setting records with userId
    // Drain, do not page: archive() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Archive all Setting records with userId: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await settingService.list({ userId: id, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await settingService.archive(item.id);
}
}
    // Archive all JobExecution records with triggeredByUserId
    // Drain, do not page: archive() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Archive all JobExecution records with triggeredByUserId: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await jobexecutionService.list({ triggeredByUserId: id, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await jobexecutionService.archive(item.id);
}
}
    // Finally archive this entity
    return this.archive(id);
};
  /**
   * Restore entity and cascade to dependent entities
   */
  restoreCascade = async (id: string) => {
    // Check permissions - same as regular restore
    await this.checkRestorePermission(id);
    const profileService = new ProfileService(this.auth);
    const apikeyService = new ApiKeyService(this.auth);
    const passwordresettokenService = new PasswordResetTokenService(this.auth);
    const invitationService = new InvitationService(this.auth);
    const settingService = new SettingService(this.auth);
    const jobexecutionService = new JobExecutionService(this.auth);
    // First restore this entity
    await this.restore(id);
    // Restore all Profile records with userId
    // Drain, do not page: restore() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Restore all Profile records with userId: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await profileService.listIncludingArchived({ userId: id, archivedAt: { $ne: null }, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await profileService.restore(item.id);
}
}
    // Restore all ApiKey records with userId
    // Drain, do not page: restore() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Restore all ApiKey records with userId: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await apikeyService.listIncludingArchived({ userId: id, archivedAt: { $ne: null }, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await apikeyService.restore(item.id);
}
}
    // Restore all PasswordResetToken records with userId
    // Drain, do not page: restore() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Restore all PasswordResetToken records with userId: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await passwordresettokenService.listIncludingArchived({ userId: id, archivedAt: { $ne: null }, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await passwordresettokenService.restore(item.id);
}
}
    // Restore all Invitation records with acceptedUserId
    // Drain, do not page: restore() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Restore all Invitation records with acceptedUserId: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await invitationService.listIncludingArchived({ acceptedUserId: id, archivedAt: { $ne: null }, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await invitationService.restore(item.id);
}
}
    // Restore all Invitation records with invitedBy
    // Drain, do not page: restore() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Restore all Invitation records with invitedBy: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await invitationService.listIncludingArchived({ invitedBy: id, archivedAt: { $ne: null }, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await invitationService.restore(item.id);
}
}
    // Restore all Setting records with userId
    // Drain, do not page: restore() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Restore all Setting records with userId: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await settingService.listIncludingArchived({ userId: id, archivedAt: { $ne: null }, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await settingService.restore(item.id);
}
}
    // Restore all JobExecution records with triggeredByUserId
    // Drain, do not page: restore() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Restore all JobExecution records with triggeredByUserId: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await jobexecutionService.listIncludingArchived({ triggeredByUserId: id, archivedAt: { $ne: null }, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await jobexecutionService.restore(item.id);
}
}
    return { ok: true };
};
  /**
   * Hard delete entity and cascade to dependent entities
   */
  removeCascade = async (id: string) => {
    this.guard.requireSignedIn();
    const profileService = new ProfileService(this.auth);
    const apikeyService = new ApiKeyService(this.auth);
    const passwordresettokenService = new PasswordResetTokenService(this.auth);
    const invitationService = new InvitationService(this.auth);
    const settingService = new SettingService(this.auth);
    const jobexecutionService = new JobExecutionService(this.auth);
    // Delete dependents first
    // Remove all Profile records with userId
    // Drain, do not page: remove() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Remove all Profile records with userId: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await profileService.list({ userId: id, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await profileService.remove(item.id);
}
}
    // Remove all ApiKey records with userId
    // Drain, do not page: remove() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Remove all ApiKey records with userId: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await apikeyService.list({ userId: id, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await apikeyService.remove(item.id);
}
}
    // Remove all PasswordResetToken records with userId
    // Drain, do not page: remove() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Remove all PasswordResetToken records with userId: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await passwordresettokenService.list({ userId: id, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await passwordresettokenService.remove(item.id);
}
}
    // Remove all Invitation records with acceptedUserId
    // Drain, do not page: remove() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Remove all Invitation records with acceptedUserId: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await invitationService.list({ acceptedUserId: id, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await invitationService.remove(item.id);
}
}
    // Remove all Invitation records with invitedBy
    // Drain, do not page: remove() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Remove all Invitation records with invitedBy: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await invitationService.list({ invitedBy: id, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await invitationService.remove(item.id);
}
}
    // Remove all Setting records with userId
    // Drain, do not page: remove() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Remove all Setting records with userId: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await settingService.list({ userId: id, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await settingService.remove(item.id);
}
}
    // Remove all JobExecution records with triggeredByUserId
    // Drain, do not page: remove() removes the row from this query, so a page window
    // would stride over the rows sliding back into it. See cascadeDrain() in the generator.
    for (let round = 0; ; round++) {
      if (round >= 500) {
        throw createError.internal(
          'Remove all JobExecution records with triggeredByUserId: still finding records after 500 rounds of 200. Refusing to ' +
          'continue rather than half-apply the cascade.'
        );
}
      const page = await jobexecutionService.list({ triggeredByUserId: id, limit: 200 });
      if (page.items.length === 0) break;
      for (const item of page.items) {
        await jobexecutionService.remove(item.id);
}
}
    // Finally delete this entity
    return this.remove(id);
};
  getFieldsMetadata = async () => {
    this.guard.requireSignedIn();
    const metadata = await import('@datalayer/contracts/metadata/user.metadata');
    const allFields = metadata.UserFieldsMetadata;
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
};

  // ── Child relations (generated from the inverse relations) ──
  protected childRelations(): Record<string, ChildRelation> {
    return {
      "apiKeys": {
        foreignField: "userId",
        justOne: false,
        load: async () => (await import('./apikey.service')).ApiKeyService
      },
      "invitations": {
        foreignField: "acceptedUserId",
        justOne: false,
        load: async () => (await import('./invitation.service')).InvitationService
      },
      "jobExecutions": {
        foreignField: "triggeredByUserId",
        justOne: false,
        load: async () => (await import('./jobexecution.service')).JobExecutionService
      },
      "passwordResetTokens": {
        foreignField: "userId",
        justOne: false,
        load: async () => (await import('./passwordresettoken.service')).PasswordResetTokenService
      },
      "profile": {
        foreignField: "userId",
        justOne: true,
        load: async () => (await import('./profile.service')).ProfileService
      },
      "settings": {
        foreignField: "userId",
        justOne: false,
        load: async () => (await import('./setting.service')).SettingService
      }
    };
  }

  /** ApiKey records whose userId is this User. Paginated; pass criteria as you would to list(). */
  listApiKeys = (id: string, criteria: unknown = {}) => this.listChildren("apiKeys", id, criteria);

  /** Invitation records whose acceptedUserId is this User. Paginated; pass criteria as you would to list(). */
  listInvitations = (id: string, criteria: unknown = {}) => this.listChildren("invitations", id, criteria);

  /** JobExecution records whose triggeredByUserId is this User. Paginated; pass criteria as you would to list(). */
  listJobExecutions = (id: string, criteria: unknown = {}) => this.listChildren("jobExecutions", id, criteria);

  /** PasswordResetToken records whose userId is this User. Paginated; pass criteria as you would to list(). */
  listPasswordResetTokens = (id: string, criteria: unknown = {}) => this.listChildren("passwordResetTokens", id, criteria);

  /** Profile records whose userId is this User. Paginated; pass criteria as you would to list(). */
  listProfile = (id: string, criteria: unknown = {}) => this.listChildren("profile", id, criteria);

  /** Setting records whose userId is this User. Paginated; pass criteria as you would to list(). */
  listSettings = (id: string, criteria: unknown = {}) => this.listChildren("settings", id, criteria);
}
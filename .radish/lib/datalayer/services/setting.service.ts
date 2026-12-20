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
import { encryptField, decryptField, isV2 } from '@core/util/field-crypto';
import { SettingRepo } from '@core/repos/setting.repo';
import type { ServiceAuth } from '@core/auth/guard';
export class SettingService extends BaseService {
  private repo = new SettingRepo(this.tenantScopeForRepo());
  constructor(auth: ServiceAuth) {
    super(auth);
}
  // ========================================
  // Field-level encryption — AES-256-CBC
  // Same algorithm as encryptedKey fields on entity services.
  // Driven by the setting's `fieldSchema` field: any sub-field declared
  // as "encryptedKey" is encrypted at rest, decrypted server-side,
  // and masked as "[ENCRYPTED]" in API responses.
  // ========================================
  // Field encryption lives in @core/util/field-crypto — one implementation shared by every
  // service, rather than a private copy per service. These thin wrappers keep the call
  // sites in this file reading the same as before.
  private encrypt(text: string): Promise<string> {
    return encryptField(text);
}
  private decrypt(encryptedText: string): Promise<string> {
    return decryptField(encryptedText);
}
  /**
   * Does this value look already-encrypted?
   *
   * BOTH formats, and the v2 half is asked of field-crypto rather than re-described
   * here. This recognised only the legacy `<32 hex>:<hex>` shape while encryptField had
   * moved to `v2.gcm.…`, so encryption and detection disagreed about their own output —
   * and the damage ran in both directions:
   *
   *   read  — decryptFields saw a v2 value, concluded it was not encrypted, and returned
   *           the ciphertext AS the secret. Every consumer got `v2.gcm.…` where a
   *           credential belonged; an OAuth client secret fetched this way comes back
   *           invalid_client.
   *   write — encryptFields saw a v2 value, concluded it needed encrypting, and wrapped
   *           it again. Saving a setting twice double-encrypted it.
   *
   * Legacy stays recognised: apps generated before v2 hold values in the old format, and
   * decryptField already falls back for them.
   */
  private isEncryptedFormat(value: string): boolean {
    if (typeof value !== 'string') return false;
    return isV2(value) || /^[0-9a-f]{32}:[0-9a-f]+$/i.test(value);
}
  /**
   * Encrypt encryptedKey fields in an object according to its schema.
   * Returns a shallow copy with encrypted values — original is not mutated.
   */
  private async encryptFields(obj: Record<string, any>, schema: Record<string, any>): Promise<Record<string, any>> {
    const result = { ...obj };
    for (const [field, type] of Object.entries(schema)) {
      const fieldType = typeof type === 'string' ? type : type?.type;
      if (fieldType === 'encryptedKey' && result[field] != null && !this.isEncryptedFormat(String(result[field]))) {
        result[field] = await this.encrypt(String(result[field]));
}
}
    return result;
}
  /**
   * Decrypt encryptedKey fields in an object according to its schema.
   * Used for server-side reads (get, getAll, getDecrypted).
   */
  private async decryptFields(obj: Record<string, any>, schema: Record<string, any>): Promise<Record<string, any>> {
    const result = { ...obj };
    for (const [field, type] of Object.entries(schema)) {
      const fieldType = typeof type === 'string' ? type : type?.type;
      if (fieldType === 'encryptedKey' && result[field] && this.isEncryptedFormat(result[field])) {
        result[field] = await this.decrypt(result[field]);
}
}
    return result;
}
  /**
   * Mask encryptedKey fields in an object according to its schema.
   * Used for API responses (list, getById).
   */
  private maskFields(obj: Record<string, any>, schema: Record<string, any>): Record<string, any> {
    const result = { ...obj };
    for (const [field, type] of Object.entries(schema)) {
      const fieldType = typeof type === 'string' ? type : type?.type;
      if (fieldType === 'encryptedKey' && result[field] != null) {
        result[field] = '[ENCRYPTED]';
}
}
    return result;
}
  /**
   * Check if a setting has a schema with any encryptedKey fields.
   */
  private hasEncryptedFields(setting: any): boolean {
    if (!setting.fieldSchema || typeof setting.fieldSchema !== 'object') return false;
    return Object.values(setting.fieldSchema).some((type: any) => {
      const fieldType = typeof type === 'string' ? type : type?.type;
      return fieldType === 'encryptedKey';
});
}
  /**
   * Get a setting value (server-side).
   * encryptedKey fields in schema-backed settings are automatically decrypted.
   * For API responses, use list() which masks encrypted values.
   *
   * When tenantId is provided, uses cascade resolution (user → tenant → system):
   * the most specific scope that has a value wins.
   *
   * Without tenantId, behaves as a direct scope lookup (backwards-compatible).
   */
  async get(key: string, userId?: string, tenantId?: string): Promise<any> {
    this.guard.requireSignedIn();
    // When tenantId is provided, use cascade resolution
    if (tenantId) {
      return this.getWithCascade(key, userId, tenantId);
}
    // Direct scope lookup (original behavior)
    const criteria: any = { key };
    if (userId) {
      criteria.userId = userId;
      criteria.scope = 'user';
} else {
      criteria.scope = 'system';
      criteria.userId = { $exists: false };
}
    const settings = await this.repo.list(criteria);
    if (settings.items.length === 0) return null;
    return await this.extractValue(settings.items[0]);
}
  /**
   * Cascade resolution: user → tenant → system.
   * Returns the value from the most specific scope that has it.
   */
  private async getWithCascade(key: string, userId?: string, tenantId?: string): Promise<any> {
    // 1. Try user-scoped (most specific)
    if (userId) {
      const userResult = await this.repo.list({ key, userId, scope: 'user' });
      if (userResult.items.length > 0) return await this.extractValue(userResult.items[0]);
}
    // 2. Try tenant-scoped
    if (tenantId) {
      const tenantResult = await this.repo.list({ key, tenantId, scope: 'tenant' });
      if (tenantResult.items.length > 0) return await this.extractValue(tenantResult.items[0]);
}
    // 3. Fall back to system
    const systemResult = await this.repo.list({ key, scope: 'system', userId: { $exists: false }, tenantId: { $exists: false } });
    if (systemResult.items.length > 0) return await this.extractValue(systemResult.items[0]);
    return null;
}
  /**
   * Extract, coerce, and decrypt a setting's value.
   */
  private async extractValue(setting: any): Promise<any> {
    let value = this.coerceValue(setting.value, setting.dataType || 'string');
    // Decrypt encryptedKey fields for server-side use
    if (setting.fieldSchema && typeof value === 'object' && value !== null) {
      value = await this.decryptFields(value, setting.fieldSchema);
}
    return value;
}
  /**
   * Get decrypted value for a specific setting (explicit server-side use).
   * Use this when you need a credential for an outbound API call.
   *
   * @example
   *   const config = await settingService.getDecrypted('erp-credentials');
   *   // { serverUrl: "https://...", clientSecret: "plaintext", ... }
   *
   *   // With tenant cascade:
   *   const config = await settingService.getDecrypted('smtp', undefined, 'tenant-abc');
   *   // Resolves: user → tenant → system
   */
  async getDecrypted(key: string, userId?: string, tenantId?: string): Promise<any> {
    return this.get(key, userId, tenantId);
}
  // Set a setting value
  async set(key: string, value: any, options: {
    userId?: string;
    tenantId?: string;
    category?: string;
    dataType?: string;
    encrypted?: boolean;
    fieldSchema?: Record<string, any>;
    description?: string;
} = {}): Promise<void> {
    this.guard.requireSignedIn();
    // Resolve the target scope first — the authorisation rules differ per scope, and
    // conflating them let a tenant admin edit global configuration.
    const activeTenant = this.auth.tenantId;
    const targetTenant = options.tenantId ?? (options.userId ? undefined : activeTenant);
    const scope = options.userId ? 'user' : targetTenant ? 'tenant' : 'system';
    if (scope === 'system') {
      // Global configuration, shared by every tenant. Always system:admin.
      const hasAdmin = await this.hasPermission('system:admin');
      if (!hasAdmin) {
        const e: any = new Error('FORBIDDEN');
        e.status = 403;
        throw e;
}
} else if (scope === 'user') {
      // Somebody's own preferences — and `options.userId` says whose, from the caller.
      // It was never compared against the caller, so any signed-in principal could write
      // any user's settings. The rule is not in question: the id-based `remove()` below
      // already refuses to delete a setting whose `userId` is not yours unless you hold
      // system:admin. This is the same row, reached by the other door, and it was open.
      const hasAdmin = await this.hasPermission('system:admin');
      if (!hasAdmin && options.userId !== this.ownerIdOrThrow()) {
        const e: any = new Error('FORBIDDEN');
        e.status = 403;
        throw e;
}
} else if (scope === 'tenant') {
      // A tenant's own configuration. An admin within the tenant may write it — requiring
      // system:admin here would have forced tenant admins to hold a global permission,
      // which is what made editing global config possible in the first place.
      await this.requireAdminOr('setting:edit:all');
      // The tenant is NOT caller-supplied when the request carries one. Honouring
      // options.tenantId against an active tenant lets a tenant admin write settings into
      // somebody else's tenant — the write-side mirror of forcing the tenant on the
      // entity path. Crossing deliberately requires system:admin.
      if (activeTenant && options.tenantId && options.tenantId !== activeTenant) {
        const hasAdmin = await this.hasPermission('system:admin');
        if (!hasAdmin) {
          const e: any = new Error('FORBIDDEN');
          e.status = 403;
          throw e;
}
}
}
    // Force the resolved tenant through to persistence, so the checks above cannot be
    // bypassed by the criteria built further down.
    if (scope === 'tenant') {
      options = { ...options, tenantId: activeTenant ?? options.tenantId };
}
    // Encrypt encryptedKey fields before serializing
    let processedValue = value;
    if (options.fieldSchema && typeof value === 'object' && value !== null) {
      processedValue = await this.encryptFields(value, options.fieldSchema);
}
    const stringValue = this.serializeValue(processedValue, options.dataType);
    const criteria: any = { key, scope };
    if (options.userId) {
      criteria.userId = options.userId;
}
    if (options.tenantId) {
      criteria.tenantId = options.tenantId;
}
    const existing = await this.repo.list(criteria);
    if (existing.items.length > 0) {
      const updateData: any = {
        value: stringValue,
    dataType: options.dataType || this.inferDataType(value),
    category: options.category,
    description: options.description
};
      if (options.fieldSchema) updateData.fieldSchema = options.fieldSchema;
      if (options.encrypted != null) updateData.encrypted = options.encrypted;
      await this.repo.update(existing.items[0].id, updateData);
} else {
      await this.repo.create({
        key,
    value: stringValue,
    scope,
    userId: options.userId,
    tenantId: options.tenantId,
    category: options.category || 'general',
    dataType: options.dataType || this.inferDataType(value),
    encrypted: options.encrypted || false,
    fieldSchema: options.fieldSchema,
    description: options.description
});
}
}
  /**
   * Get all settings for a scope as a key-value map (server-side).
   * encryptedKey fields are automatically decrypted.
   *
   * When tenantId is provided, merges settings with cascade resolution:
   * system settings first, overlaid by tenant settings, overlaid by user settings.
   * More specific scopes override less specific for the same key.
   *
   * Without tenantId, returns settings for the requested scope only (backwards-compatible).
   */
  async getAll(userId?: string, tenantId?: string): Promise<Record<string, any>> {
    this.guard.requireSignedIn();
    // When tenantId is provided, merge with cascade
    if (tenantId) {
      return this.getAllWithCascade(userId, tenantId);
}
    // Direct scope lookup (original behavior)
    const criteria: any = {};
    if (userId) {
      criteria.userId = userId;
      criteria.scope = 'user';
} else {
      const hasAdmin = await this.hasPermission('system:admin');
      if (!hasAdmin) {
        const e: any = new Error('FORBIDDEN');
        e.status = 403;
        throw e;
}
      criteria.scope = 'system';
      criteria.userId = { $exists: false };
}
    const settings = await this.repo.list(criteria);
    const result: Record<string, any> = {};
    for (const setting of settings.items as any[]) {
      result[setting.key] = await this.extractValue(setting);
}
    return result;
}
  /**
   * Cascade merge: start with system, overlay tenant, overlay user.
   * Each more specific scope overrides the same key from a less specific scope.
   */
  private async getAllWithCascade(userId?: string, tenantId?: string): Promise<Record<string, any>> {
    const result: Record<string, any> = {};
    // 1. System settings (base layer)
    const systemSettings = await this.repo.list({ scope: 'system', userId: { $exists: false }, tenantId: { $exists: false } });
    for (const setting of systemSettings.items as any[]) {
      result[setting.key] = await this.extractValue(setting);
}
    // 2. Tenant settings (override system)
    if (tenantId) {
      const tenantSettings = await this.repo.list({ scope: 'tenant', tenantId });
      for (const setting of tenantSettings.items as any[]) {
        result[setting.key] = await this.extractValue(setting);
}
}
    // 3. User settings (override tenant + system)
    if (userId) {
      const userSettings = await this.repo.list({ scope: 'user', userId });
      for (const setting of userSettings.items as any[]) {
        result[setting.key] = await this.extractValue(setting);
}
}
    return result;
}
  // Delete a setting by key
  async removeByKey(key: string, userId?: string, tenantId?: string): Promise<void> {
    this.guard.requireSignedIn();
    if (!userId) {
      // System and tenant settings require admin permission.
      const hasAdmin = await this.hasPermission('system:admin');
      if (!hasAdmin) {
        const e: any = new Error('FORBIDDEN');
        e.status = 403;
        throw e;
}
} else {
      // A user-scoped row, and `userId` says whose. Unchecked, this deleted any user's
      // setting for any signed-in caller — while `remove(id)` for the very same row
      // refused it. Two doors to one row and a lock on one of them.
      const hasAdmin = await this.hasPermission('system:admin');
      if (!hasAdmin && userId !== this.ownerIdOrThrow()) {
        const e: any = new Error('FORBIDDEN');
        e.status = 403;
        throw e;
}
}
    const criteria: any = { key };
    if (userId) {
      criteria.userId = userId;
      criteria.scope = 'user';
} else if (tenantId) {
      criteria.tenantId = tenantId;
      criteria.scope = 'tenant';
} else {
      criteria.scope = 'system';
      criteria.userId = { $exists: false };
}
    const settings = await this.repo.list(criteria);
    if (settings.items.length > 0) {
      await this.repo.remove(settings.items[0].id);
}
}
  // ========================================
  // Standard CRUD methods for HTTP handlers
  // ========================================
  /**
   * List settings for HTTP responses.
   * encryptedKey fields are masked as '[ENCRYPTED]' — use get() or getDecrypted() for real values.
   */
  async list(criteria: any = {}) {
    this.guard.requireSignedIn();
    const hasAdmin = await this.hasPermission('system:admin');
    if (!hasAdmin) {
      // Non-admin users can only see their own user-scoped settings
      criteria.userId = this.ownerIdOrThrow();
      criteria.scope = 'user';
      // Clear tenantId — non-admins access tenant settings via get() cascade, not list()
      delete criteria.tenantId;
}
    const result = await this.repo.list(criteria);
    // Mask encrypted fields in API responses
    result.items = result.items.map((item: any) => {
      if (!this.hasEncryptedFields(item)) return item;
      const parsed = this.coerceValue(item.value, item.dataType || 'string');
      if (typeof parsed !== 'object' || parsed === null) return item;
      const masked = this.maskFields(parsed, item.fieldSchema);
      return { ...item, value: JSON.stringify(masked) };
});
    return result;
}
  async count(criteria: any = {}) {
    this.guard.requireSignedIn();
    const hasAdmin = await this.hasPermission('system:admin');
    if (!hasAdmin) {
      // Non-admin users can only count their own settings
      criteria.userId = this.ownerIdOrThrow();
      criteria.scope = 'user';
}
    return this.repo.count(criteria);
}
  /**
   * Get setting by ID (admin only).
   * encryptedKey fields are masked in the response.
   */
  getById = async (id: string) => {
    this.guard.requireSignedIn();
    const hasAdmin = await this.hasPermission('system:admin');
    if (!hasAdmin) {
      const e: any = new Error('FORBIDDEN');
      e.status = 403;
      throw e;
}
    const setting = await this.repo.get(id) as any;
    if (!setting || !this.hasEncryptedFields(setting)) return setting;
    const parsed = this.coerceValue(setting.value, setting.dataType || 'string');
    if (typeof parsed !== 'object' || parsed === null) return setting;
    const masked = this.maskFields(parsed, setting.fieldSchema);
    return { ...setting, value: JSON.stringify(masked) };
};
  /**
   * Archive setting (soft delete) - admin only
   */
  archive = async (id: string) => {
    this.guard.requireSignedIn();
    const hasAdmin = await this.hasPermission('system:admin');
    if (!hasAdmin) {
      const e: any = new Error('FORBIDDEN');
      e.status = 403;
      throw e;
}
    return this.repo.archive(id);
};
  /**
   * Restore setting from archive - admin only
   */
  restore = async (id: string) => {
    this.guard.requireSignedIn();
    const hasAdmin = await this.hasPermission('system:admin');
    if (!hasAdmin) {
      const e: any = new Error('FORBIDDEN');
      e.status = 403;
      throw e;
}
    return this.repo.restore(id);
};
  /**
   * List archived settings (admin only)
   */
  listArchived = async (criteria: any = {}) => {
    this.guard.requireSignedIn();
    const hasAdmin = await this.hasPermission('system:admin');
    if (!hasAdmin) {
      const e: any = new Error('FORBIDDEN');
      e.status = 403;
      throw e;
}
    return this.repo.listArchived(criteria);
};
  /**
   * List including archived settings (admin only)
   */
  listIncludingArchived = async (criteria: any = {}) => {
    this.guard.requireSignedIn();
    const hasAdmin = await this.hasPermission('system:admin');
    if (!hasAdmin) {
      const e: any = new Error('FORBIDDEN');
      e.status = 403;
      throw e;
}
    return this.repo.listIncludingArchived(criteria);
};
  async create(input: unknown) {
    this.guard.requireSignedIn();
    const data = await this.enforceWritePolicy(input as any); // Settings have flexible schema
    // Determine scope and permissions
    if (data.userId) {
      data.scope = 'user';
      data.userId = this.ownerIdOrThrow(); // Ensure user can only create their own settings
} else if (data.tenantId) {
      // Tenant-scoped settings require admin
      const hasAdmin = await this.hasPermission('system:admin');
      if (!hasAdmin) {
        const e: any = new Error('FORBIDDEN');
        e.status = 403;
        throw e;
}
      data.scope = 'tenant';
} else {
      // System-scoped settings require admin
      const hasAdmin = await this.hasPermission('system:admin');
      if (!hasAdmin) {
        const e: any = new Error('FORBIDDEN');
        e.status = 403;
        throw e;
}
      data.scope = 'system';
}
    data.ownerId = data.userId || 'system'; // Settings use userId as ownerId
    // Encrypt encryptedKey fields before storing
    if (data.fieldSchema && data.value) {
      const parsed = typeof data.value === 'string' ? this.coerceValue(data.value, data.dataType || 'object') : data.value;
      if (typeof parsed === 'object' && parsed !== null) {
        data.value = JSON.stringify(await this.encryptFields(parsed, data.fieldSchema));
}
}
    return this.repo.create(data);
}
  async update(id: string, input: unknown) {
    this.guard.requireSignedIn();
    const setting = await this.repo.get(id) as any;
    if (!setting) return null;
    // Check permissions — system and tenant settings require admin
    const hasAdmin = await this.hasPermission('system:admin');
    if (!hasAdmin && (setting.scope === 'system' || setting.scope === 'tenant')) {
      const e: any = new Error('FORBIDDEN');
      e.status = 403;
      throw e;
}
    if (!hasAdmin && setting.userId !== this.ownerIdOrThrow()) {
      const e: any = new Error('FORBIDDEN');
      e.status = 403;
      throw e;
}
    // `setting` is already in hand, so a changed restricted field raises rather than
    // being dropped quietly.
    const data = await this.enforceWritePolicy(input as any, setting);
    // Use schema from update data or fall back to existing setting's schema
    const schema = data.fieldSchema || setting.fieldSchema;
    // Encrypt encryptedKey fields before storing
    if (schema && data.value != null) {
      const parsed = typeof data.value === 'string' ? this.coerceValue(data.value, setting.dataType || 'object') : data.value;
      if (typeof parsed === 'object' && parsed !== null) {
        data.value = JSON.stringify(await this.encryptFields(parsed, schema));
}
}
    return this.repo.update(id, data);
}
  // Remove by ID for HTTP handlers (overloaded)
  /**
   * Alias for remove(). Entity services emit both `delete` and `remove`; builtin
   * services emitted only `remove`, and the admin scaffold is written against the entity
   * shape — so deleting a setting from the admin panel threw.
   */
  async delete(idOrKey: string, userId?: string) {
    return this.remove(idOrKey, userId);
}
  async remove(idOrKey: string, userId?: string) {
    // If userId provided, it's the key-based remove
    if (userId !== undefined) {
      return this.removeByKey(idOrKey, userId);
}
    // Otherwise it's ID-based remove for handlers
    this.guard.requireSignedIn();
    const setting = await this.repo.get(idOrKey);
    if (!setting) return null;
    // Check permissions — system and tenant settings require admin
    const hasAdmin = await this.hasPermission('system:admin');
    if (!hasAdmin && (setting.scope === 'system' || setting.scope === 'tenant')) {
      const e: any = new Error('FORBIDDEN');
      e.status = 403;
      throw e;
}
    if (!hasAdmin && setting.userId !== this.ownerIdOrThrow()) {
      const e: any = new Error('FORBIDDEN');
      e.status = 403;
      throw e;
}
    return this.repo.remove(idOrKey);
}
  /**
   * Atomically increment (or decrement) numeric fields.
   */
  increment = async (id: string, fields: Record<string, number>) => {
    return this.instrument('increment', async () => {
      this.guard.requireSignedIn();
      await this.requireAdminOr('setting:edit:all');
      return this.repo.increment(id, fields);
});
};
  /**
   * Bulk create settings with optional validation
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
    this.guard.requireSignedIn();
    const hasAdmin = await this.hasPermission('system:admin');
    if (!hasAdmin) {
      const e: any = new Error('FORBIDDEN');
      e.status = 403;
      throw e;
}
    const { validate = true, preserveIds = false, matchFields, mode = 'insert', onError = 'throw' } = options || {};
    const validated: any[] = [];
    const errors: any[] = [];
    for (let i = 0; i < inputs.length; i++) {
      try {
        let data = inputs[i] as any;
        if (validate && mode === 'insert') {
          if (!data.key || !data.value) {
            throw new Error('Missing required fields: key and value');
}
}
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
  private coerceValue(value: string, dataType: string): any {
    switch (dataType) {
      case 'boolean':
        return value === 'true';
      case 'number':
        return parseFloat(value);
      case 'object':
      case 'array':
        try {
          return JSON.parse(value);
} catch {
          return value;
}
      default:
        return value;
}
}
  private serializeValue(value: any, dataType?: string): string {
    if (typeof value === 'string') return value;
    if (typeof value === 'boolean' || typeof value === 'number') {
      return value.toString();
}
    return JSON.stringify(value);
}
  private inferDataType(value: any): string {
    if (typeof value === 'boolean') return 'boolean';
    if (typeof value === 'number') return 'number';
    if (Array.isArray(value)) return 'array';
    if (typeof value === 'object' && value !== null) return 'object';
    return 'string';
}
  // ========================================
  // Metadata Methods Implementation
  // ========================================
  protected getEntityName(): string {
    return 'setting';
}
  protected async checkMetadataPermissions(): Promise<void> {
    await this.requireAdminOr('setting:edit:all');
}
  protected async loadEntityMetadata(): Promise<any> {
    const metadata = await import('@datalayer/contracts/metadata/setting.metadata');
    return metadata.SettingEntityMetadata;
}
  protected async loadFieldsMetadata(): Promise<any> {
    const metadata = await import('@datalayer/contracts/metadata/setting.metadata');
    const allFields = metadata.SettingFieldsMetadata;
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
// ════════════════════════════════════════════════════════════════════════════
// System-level setting reader — for use where no user session exists
// (login flows, background jobs, webhooks, seed scripts).
// ════════════════════════════════════════════════════════════════════════════
import { systemAuth } from '@core/auth/service-auth';
/**
 * Read a system Setting from internal code where no user session exists.
 * Decrypts encryptedKey fields automatically. Works identically whether the
 * setting has encrypted fields or not — safe for apps that haven't upgraded.
 *
 * **Never read Settings via SettingRepo directly** — it returns raw ciphertext
 * for encrypted fields, which fails silently (the ciphertext looks like a
 * plausible credential string but isn't one).
 *
 * @example
 *   const ldapConfig = await getSystemSetting('ldap');
 *   // → { url: "ldap://...", bindDN: "cn=...", bindPassword: "plaintext" }
 *
 *   const apiConfig = await getSystemSetting('my-api');
 *   // → { serverUrl: "https://...", apiKey: "plaintext" }
 *   // (same result whether apiKey is encrypted or not)
 */
export async function getSystemSetting<T = any>(key: string): Promise<T | null> {
  return new SettingService(systemAuth()).getDecrypted(key);
}
/**
 * Read a Setting with tenant cascade resolution from internal code.
 * Resolves: user → tenant → system (most specific wins).
 *
 * @example
 *   const smtp = await getTenantSetting('smtp-config', 'tenant-abc');
 *   // Returns tenant override if it exists, otherwise falls back to system
 *
 *   const smtp = await getTenantSetting('smtp-config', 'tenant-abc', 'user-123');
 *   // User override > tenant override > system default
 */
export async function getTenantSetting<T = any>(key: string, tenantId: string, userId?: string): Promise<T | null> {
  return new SettingService(systemAuth()).getDecrypted(key, userId, tenantId);
}
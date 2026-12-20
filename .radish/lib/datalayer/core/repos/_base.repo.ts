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

import mongoose from "mongoose";
const { Types } = mongoose;
// `Model` imported as a TYPE. It was destructured off the default export alongside
// `Types`, which binds a runtime constructor and cannot annotate `model: Model<TDoc>` —
// tsc reports "refers to a value, but is being used as a type here". A local
// `type Model<T> = mongoose.Model<T>` alias also compiles but pins only the first of
// mongoose's six generic parameters, which changed Query inference and produced five new
// errors elsewhere in this file. The type import preserves the original signature.
import type { Model } from "mongoose";
type Document = mongoose.Document;
type FilterQuery<T> = mongoose.FilterQuery<T>;
import type { CollationOptions } from "mongodb";
export function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
export interface PopulateSpec {
  path: string;
  depth?: number;
  select?: string[];
  populate?: PopulateSpec;  // For nested population
}
/**
 * Criteria keys the service layer uses to express access control (Layer 2 ownership,
 * Layer 3 scope, Layer 4 grants) rather than user-supplied field filters.
 *
 * These bypass schema-field validation in buildFilterQuery. They have to: `$or` is not
 * a schema path and `_id` is skipped by getFieldDefinitions(), so validating them
 * against the schema drops them — and a dropped access filter means the query matches
 * every record instead of failing. That was a live bypass from v0.16.0; see
 * workspace/planning/criteria-contract.md.
 *
 * Keep this list closed. Anything added here is trusted, unvalidated input to the
 * query, so it must only ever be composed by generated service code — never populated
 * from a request. Query params are parsed in gen/util/query-params.mjs, which does not
 * emit these keys.
 */
export const SECURITY_CRITERIA_KEYS: readonly string[] = ['$or', '$and', '$nor', '_id'];
export interface ListCriteria {
  limit?: number;
  page?: number;
  skip?: number;
  offset?: number;
  cursor?: string;
  q?: string;
  ownerId?: string;
  includeArchived?: boolean;
  /**
   * Archived records ONLY. Composed by the service layer, never parsed from a request —
   * gen/util/query-params.mjs does not emit it, for the same reason it does not emit
   * `includeArchived`.
   */
  archivedOnly?: boolean;
  select?: string[];
  populate?: string | string[] | { paths: string[]; depth?: number };
  sort?: string | {
    field: string;
    direction: 'asc' | 'desc';
    collation?: CollationOptions;  // Query-level collation override
};
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  dateFrom?: string;
  dateTo?: string;
  dateMonth?: string;
  dateField?: string;
  /**
   * Entity-specific filter fields (any key matching a schema path), plus the
   * access-control clauses in SECURITY_CRITERIA_KEYS, which are composed by the
   * service layer and never validated against the schema.
   */
  [key: string]: any;
}
/** Maximum page size for list() queries. Callers requesting more get this many. */
export const MAX_PAGE_SIZE = 200;
export interface ListResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  totalPages: number;
  limit: number;
  /**
   * True when this page is NOT the whole set — i.e. more records match than were
   * returned.
   *
   * It used to mean "your requested limit was larger than MAX_PAGE_SIZE and got clamped",
   * which is a fact about the REQUEST and not about the result. Measured: a default-limit
   * read of 25 records returned 20 with `truncated: false`. So the one flag a caller would
   * check to ask "did I get everything" answered no when five rows were missing, and could
   * answer yes when none were. Nothing read it, which is the only reason that was
   * survivable.
   *
   * Now it answers the question its name asks. `page < totalPages` says the same thing and
   * always did.
   */
  truncated: boolean;
  nextCursor?: string;
}
export abstract class BaseRepo<TDoc extends Document, TEntity> {
  private _hiddenPaths?: Set<string>;
  /**
   * Schema paths marked `select: false` — the fields a default read must never return.
   *
   * Derived from the Mongoose schema rather than a generated list, so it covers business,
   * builtin, system and synthesised entities identically and cannot fall out of date. That
   * matters here: only 20 of 29 generated services call `applyFieldExclusions`, and the
   * nine that do not include `apikey`, `user` and `setting`. A fix that lived in the
   * service templates would have had to be made in several and would have missed some.
   */
  protected hiddenPaths(): Set<string> {
    if (!this._hiddenPaths) {
      const paths = ((this.model as any)?.schema?.paths ?? {}) as Record<string, any>;
      this._hiddenPaths = new Set(
        Object.entries(paths).filter(([, p]) => p?.options?.select === false).map(([name]) => name)
      );
}
    return this._hiddenPaths;
}
  /**
   * Strip hidden fields from a caller-supplied projection.
   *
   * `select: false` is NOT a guarantee in Mongoose: naming the field in an *inclusive*
   * projection returns it, with or without a `+` prefix. The REST layer accepts
   * `?fields=` / `?select=` straight from the query string, so
   * `GET /api/v1/certificates?fields=privateKeyEncrypted` returned ciphertext. Verified
   * against a live Mongoose model, not inferred.
   *
   * That matters beyond the ciphertext itself: it made encrypted values reachable by an
   * attacker, which is what turns the padding-oracle weakness in AES-256-CBC from latent
   * into live.
   *
   * Returns undefined when nothing survives, which falls back to the default projection —
   * the caller gets a normal document rather than an error, and secrets stay out of it.
   * The legitimate read path is `getWithSecrets()`, which queries the model directly and
   * is unaffected by this.
   */
  protected sanitizeSelect(select?: string[] | null): string[] | undefined {
    if (!select || !select.length) return undefined;
    const hidden = this.hiddenPaths();
    if (!hidden.size) return select;
    const safe = select.filter((f) => !hidden.has(String(f).replace(/^[+-]/, '')));
    return safe.length ? safe : undefined;
}
  protected abstract model: Model<TDoc>;
  protected abstract toEntity(doc: TDoc): TEntity;
  /**
   * Tenant confinement for this repo instance, supplied by the service that owns it.
   *
   * It lives HERE rather than in the service because the service has eighteen public
   * methods and the repository has one way to reach the database. The first version
   * partitioned `list()` and nothing else — `get`, `getById`, `count`, `update`, `delete`,
   * the bulk operations and every metadata variant were all open across tenants, and
   * `list` being correct is exactly what made it look like it worked.
   *
   * Repos are constructed per service instance (`private repo = new XRepo(...)`), which
   * is per request, so this carries no cross-request state.
   *
   * `values: []` denies by construction: `$in: []` matches nothing. Absence and permission
   * do not share a representation here — null means "not partitioned", empty means "no
   * tenants, therefore nothing".
   */
  protected tenantScope: { field: string; values: string[]; optional?: boolean } | null = null;
  constructor(tenantScope?: { field: string; values: string[]; optional?: boolean } | null) {
    this.tenantScope = tenantScope ?? null;
}
  /**
   * The one tenant to stamp on a write, when unambiguous.
   *
   * Writes need a single value where reads span a set, so this is only usable when the
   * caller belongs to exactly one tenant. The service's withTenant() handles the general
   * case; this is the backstop for repo paths that bypass it — insertMany, bulkWrite,
   * upsert — which would otherwise write rows no query can return.
   */
  protected tenantValue(): string | null {
    const t = this.tenantScope;
    return t && t.values.length === 1 ? t.values[0] : null;
}
  /**
   * Spreadable tenant clause — `{}` when this entity is not partitioned.
   *
   * `optional` adds `null` to the `$in`, which in MongoDB matches a row whose field is
   * null AND a row that has no such field — the shape a collection partitioned after it
   * was populated actually has. One key rather than an `$or`, deliberately: this is
   * spread into caller-supplied filters at several call sites (`upsert`, `bulkWrite`),
   * and a second `$or` would silently replace theirs.
   *
   * Must agree with `BaseService.applyTenantPartition` exactly. A row written where the
   * repo can see it and the service cannot is the failure this pairing exists to prevent.
   */
  protected tenantFilter(): Record<string, any> {
    const t = this.tenantScope;
    if (!t) return {};
    return { [t.field]: { $in: t.optional ? [...t.values, null] : t.values } };
}
  /**
   * Parse populate configuration from various formats into PopulateSpec array
   */
  protected parsePopulateConfig(populate?: string | string[] | { paths: string[]; depth?: number }): PopulateSpec[] {
    if (!populate) return [];
    if (typeof populate === 'string') {
      // Handle comma-separated: "authorId,categoryId" or nested: "authorId.departmentId"
      return populate.split(',').map(p => this.parsePopulatePath(p.trim()));
}
    if (Array.isArray(populate)) {
      return populate.map(p => this.parsePopulatePath(p));
}
    // Handle config object: { paths: ['authorId.departmentId'], depth: 2 }
    return populate.paths.map(p => ({
      ...this.parsePopulatePath(p),
    depth: populate.depth
}));
}
  /**
   * Parse a single populate path which may include dot notation for nested population
   */
  private parsePopulatePath(path: string): PopulateSpec {
    if (!path.includes('.')) {
      return { path };
}
    // Handle nested population: "authorId.departmentId.managerId"
    const parts = path.split('.');
    let spec: PopulateSpec = { path: parts[parts.length - 1] };
    // Build nested structure from right to left
    for (let i = parts.length - 2; i >= 0; i--) {
      spec = { path: parts[i], populate: spec };
}
    return spec;
}
  /**
   * Apply population to a Mongoose query
   */
  protected applyPopulation<T>(query: T, populateSpecs: PopulateSpec[]): T {
    if (!populateSpecs || populateSpecs.length === 0) {
      return query;
}
    let populatedQuery = query as any;
    for (const spec of populateSpecs) {
      populatedQuery = populatedQuery.populate(this.buildPopulateOptions(spec));
}
    return populatedQuery as T;
}
  /**
   * Build Mongoose populate options from PopulateSpec
   */
  private buildPopulateOptions(spec: PopulateSpec): any {
    const opts: any = { path: spec.path };
    const specSelect = this.sanitizeSelect(spec.select);
    if (specSelect && specSelect.length > 0) {
      opts.select = specSelect.join(' ');
}
    if (spec.populate) {
      opts.populate = this.buildPopulateOptions(spec.populate);
}
    return opts;
}
  /**
   * Extract field definitions from Mongoose model schema
   */
  protected getFieldDefinitions(): Record<string, any> {
    const schema = this.model.schema;
    const fieldDefs: Record<string, any> = {};
    schema.eachPath((path: string, schemaType: mongoose.SchemaType) => {
      // Skip internal MongoDB fields and system fields
      if (path === '_id' || path === '__v' || path === 'id') {
        return;
}
      fieldDefs[path] = {
        type: this.getFieldTypeFromSchema(schemaType)
};
});
    return fieldDefs;
}
  /**
   * Convert Mongoose schema type to our field type format
   */
  private getFieldTypeFromSchema(schemaType: any): string {
    const constructor = schemaType.constructor.name;
    // Handle arrays - check both constructor name and if it has a caster (array element type)
    if (constructor === 'Array' || schemaType.caster) {
      // Get the array element type
      if (schemaType.caster) {
        const casterType = this.getFieldTypeFromSchema(schemaType.caster);
        return `${casterType}[]`;
}
      return 'array';
}
    // Handle schema arrays (nested schema arrays)
    if (schemaType.schema && schemaType.schema.constructor.name === 'Array') {
      const arrayType = schemaType.schema;
      if (arrayType.caster) {
        const casterType = this.getFieldTypeFromSchema(arrayType.caster);
        return `${casterType}[]`;
}
      return 'array';
}
    // Handle basic types
    switch (constructor) {
      case 'SchemaString':
        return 'string';
      case 'SchemaNumber':
        return 'number';
      case 'SchemaBoolean':
        return 'boolean';
      case 'SchemaDate':
        return 'isoDate';
      case 'SchemaObjectId':
        return 'objectId';
      case 'Mixed':
        return 'object';
      default:
        return 'string'; // Default fallback
}
}
  protected buildFilterQuery(criteria: ListCriteria, searchFields?: string[]): FilterQuery<any> {
    const find: FilterQuery<any> = {};
    const { q, ownerId, includeArchived, archivedOnly, sort, populate, ...filters } = criteria;
    // Access-control clauses composed by the service layer (ownership, scope, grants).
    // Collected separately and AND-ed in below — see SECURITY_CRITERIA_KEYS.
    const securityClauses: FilterQuery<any>[] = [];
    // Tenancy ANDs. Folded in with the other conjunctive clauses rather than ORed
    // alongside ownership, so no layer can widen past the boundary.
    if (this.tenantScope) securityClauses.push(this.tenantFilter() as FilterQuery<any>);
    // Add ownerId filter
    if (ownerId) find.ownerId = ownerId;
    // Add custom filters with smart type handling
    const fieldDefinitions = this.getFieldDefinitions();
    // Canonical source: src/generators/datalayer/gen/util/query-params.mjs
    const reservedKeys = ['limit', 'cursor', 'page', 'skip', 'offset', 'sort', 'sortBy', 'sortDir', 'select', 'fields', 'populate', 'dateFrom', 'dateTo', 'dateMonth', 'dateField', 'q', 'ownerId', 'includeArchived', 'archivedOnly'];
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && !reservedKeys.includes(key)) {
        // Support dotted paths (e.g. 'dimensions.item_id') when the root field
        // is a known schema field of type object/Mixed. Mongo handles nested
        // paths natively — we just need to pass them through.
        // Security clauses are composed by the service layer, never by user input.
        // They MUST bypass schema validation: `$or` is not a schema path and `_id` is
        // skipped by getFieldDefinitions(), so validating them drops them and the
        // query returns every record. Regression v0.16.0–v0.20.x; see
        // workspace/planning/criteria-contract.md.
        if (SECURITY_CRITERIA_KEYS.includes(key)) {
          securityClauses.push({ [key]: value } as FilterQuery<any>);
          return;
}
        const rootKey = key.includes('.') ? key.split('.')[0] : key;
        const fieldDef = fieldDefinitions[rootKey];
        const fieldType = fieldDef?.type;
        if (!fieldDef) {
          console.warn(`[repo] ${this.model.modelName}.list(): unknown criteria key "${key}" — not a schema field or reserved option. Ignored.`);
          return;
}
        if (typeof fieldType === 'string' && fieldType.endsWith('[]') && Array.isArray(value)) {
          // Array fields: use $in operator
          find[key] = { $in: value };
} else if (fieldType === 'isoDate' && typeof value === 'string') {
          // Date fields: coerce ISO strings to Date objects for MongoDB matching
          find[key] = new Date(value);
} else {
          find[key] = value;
}
}
});
    // Date range: dateFrom/dateTo with optional dateField target
    // Usage: { dateFrom: '2026-01-01', dateTo: '2026-03-31' }           → filters createdAt
    //        { dateFrom: '2026-01-01', dateTo: '2026-03-31', dateField: 'date' } → filters date
    const dateTarget = (filters.dateField as string) || 'createdAt';
    if (filters.dateFrom || filters.dateTo) {
      find[dateTarget] = find[dateTarget] || {};
      if (filters.dateFrom) find[dateTarget].$gte = new Date(filters.dateFrom);
      if (filters.dateTo) find[dateTarget].$lte = new Date(filters.dateTo);
}
    // Date month shorthand: dateMonth=2026-03 → target >= Mar 1 AND < Apr 1
    if (filters.dateMonth && typeof filters.dateMonth === 'string') {
      const [year, month] = filters.dateMonth.split('-').map(Number);
      if (year && month) {
        find[dateTarget] = find[dateTarget] || {};
        find[dateTarget].$gte = new Date(year, month - 1, 1);
        find[dateTarget].$lt = new Date(year, month, 1);
}
}
    // Add search query. Collected as a clause rather than assigned to find.$or:
    // a bare assignment overwrites an access-control $or, widening the result set.
    if (q && searchFields && searchFields.length > 0) {
      const rx = new RegExp(escapeRegExp(String(q)), 'i');
      securityClauses.push({ $or: searchFields.map(field => ({ [field]: rx })) });
}
    // Archived visibility, three states. `archivedOnly` is the narrower request, so it
    // wins over `includeArchived` if a caller somehow sets both.
    if (archivedOnly) {
      find.archivedAt = { $ne: null };
} else if (!includeArchived) {
      find.archivedAt = null;
}
    // Fold access-control and search clauses in conjunctively. Each clause keeps its
    // own $or, so an ownership OR cannot be clobbered by a search OR (or vice versa).
    if (securityClauses.length === 1) {
      Object.assign(find, securityClauses[0]);
} else if (securityClauses.length > 1) {
      find.$and = [...(find.$and ?? []), ...securityClauses];
}
    return find;
}
  /**
   * List entities with filtering, pagination, and sorting.
   *
   * Pagination (pick one):
   *   { limit, page }        — page-based (1-indexed, default)
   *   { limit, skip }        — offset-based (0-indexed, alias: offset)
   *
   * Sorting (pick one):
   *   { sortBy, sortDir }    — flat params from URL query strings
   *   { sort: '-date' }      — string shorthand ('-' prefix = desc)
   *   { sort: { field, direction, collation? } }  — structured format
   *
   * Max limit: 200. Default: 20.
   */
  async list(criteria: ListCriteria = {}, searchFields?: string[]): Promise<ListResult<TEntity>> {
    const requestedLimit = Math.max(1, Number(criteria.limit) || 20);
    // Computed after the query, from the result — see ListResult.truncated for why the
    // request-based version was worse than nothing.
    const limitWasClamped = requestedLimit > MAX_PAGE_SIZE;
    const limit = Math.min(MAX_PAGE_SIZE, requestedLimit);
    // Pagination: skip/offset → page conversion
    const rawSkip = criteria.skip ?? criteria.offset;
    let page: number;
    let skip: number;
    if (rawSkip !== undefined && rawSkip !== null) {
      skip = Math.max(0, Number(rawSkip));
      page = Math.floor(skip / limit) + 1;
} else {
      page = Math.max(1, Number(criteria.page) || 1);
      skip = (page - 1) * limit;
}
    // Sort normalization: string shorthand → structured format
    // Supports: '-date' (desc), '+name' (asc), 'createdAt' (asc)
    if (typeof criteria.sort === 'string') {
      const raw = criteria.sort.trim();
      if (raw.startsWith('-')) {
        criteria.sort = { field: raw.slice(1), direction: 'desc' };
} else if (raw.startsWith('+')) {
        criteria.sort = { field: raw.slice(1), direction: 'asc' };
} else {
        criteria.sort = { field: raw, direction: 'asc' };
}
}
    // Support flat sortBy/sortDir params from URL query strings
    if (!criteria.sort && criteria.sortBy) {
      criteria.sort = {
        field: criteria.sortBy as string,
    direction: (criteria.sortDir === 'desc' ? 'desc' : 'asc') as 'asc' | 'desc'
};
}
    const find = this.buildFilterQuery(criteria, searchFields);
    // Parse population config
    const populateSpecs = this.parsePopulateConfig(criteria.populate);
    // Build sort object — always include _id for consistent ordering
    let sortObj: any = { _id: 1 };
    const sortConfig = criteria.sort as { field?: string; direction?: string; collation?: any } | undefined;
    if (sortConfig?.field) {
      const { field, direction } = sortConfig;
      if (this.model.schema.paths[field]) {
        sortObj = {
          [field]: direction === 'desc' ? -1 : 1,
          _id: 1  // Secondary sort for consistent ordering when primary field has duplicates
};
}
      // Unknown field — silently fall back to default sort
}
    // Run count and query in parallel
    const [totalCount, docs] = await Promise.all([
      this.model.countDocuments(find).exec(),
      (() => {
        // `: any` on the query builder. Mongoose's Query generic changes shape as `.select()`
        // and `.populate()` are chained, so reassigning the same binding is a type error. It
        // was previously masked: `Model` was destructured as a value, inferred as `any`, and
        // that `any` silently suppressed these. Fixing the import revealed them.
        let query: any = this.model.find(find).sort(sortObj).skip(skip).limit(limit);
        const listSelect = this.sanitizeSelect(criteria.select);
        if (listSelect?.length) {
          query = query.select(listSelect.join(' '));
}
        query = this.applyPopulation(query, populateSpecs);
        if (sortConfig?.collation) {
          query = query.collation(sortConfig.collation);
}
        return query.exec();
})()
    ]);
    const totalPages = Math.ceil(totalCount / limit);
    const nextCursor = docs.length === limit && page < totalPages
      ? String(docs[docs.length - 1]._id)
      : undefined;
    const returned = docs.length;
    return {
      items: docs.map((d: any) => this.toEntity(d)),
    totalCount,
    page,
    totalPages,
    limit,
      // "Is this page the whole set" — the question the name asks, which the previous
      // definition (did the CALLER ask for too much) did not answer. A clamped request is
      // still worth knowing about, so it is OR'd in: either way the caller has less than
      // it may have expected.
      truncated: returned < totalCount || limitWasClamped,
    nextCursor
};
}
  async get(id: string, populate?: string | string[] | { paths: string[]; depth?: number }, select?: string[]): Promise<TEntity | null> {
    // findOne with the tenant clause, not findById: an id is guessable and findById
    // ignores every filter. This is the path requireParentAccess() relies on.
    let query: any = this.model.findOne({ _id: id, ...this.tenantFilter() } as FilterQuery<any>);
    // Parse and apply population if specified
    const populateSpecs = this.parsePopulateConfig(populate);
    query = this.applyPopulation(query, populateSpecs);
    // Apply field projection if specified
    const safeSelect = this.sanitizeSelect(select);
    if (safeSelect?.length) {
      query = query.select(safeSelect.join(' '));
}
    const doc = await query.exec();
    return doc ? this.toEntity(doc as any) : null;
}
  async create(input: any): Promise<TEntity> {
    const doc = await this.model.create(input);
    return this.toEntity(doc);
}
  /**
   * Bulk create entities for fast imports and seeding
   *
   * WARNING: Bypasses service-layer validation and versioning for performance.
   * Use for backup/restore, data migrations, and seeding operations.
   *
   * @param inputs - Array of entity data to create
   * @param options.preserveIds - Keep existing _id fields from input (default: false)
   * @param options.ordered - Stop on first error (default: false, continues on errors)
   * @returns Array of created entities
   *
   * @example
   * // Disaster recovery with preserved IDs
   * const restored = await repo.bulkCreate(backupData, { preserveIds: true });
   *
   * @example
   * // Fast seeding with auto-generated IDs
   * const seeded = await repo.bulkCreate(seedData);
   */
  async bulkCreate(inputs: any[], options?: {
    preserveIds?: boolean;
    ordered?: boolean;
}): Promise<TEntity[]> {
    const { preserveIds = false, ordered = false } = options || {};
    // Prepare documents - strip IDs unless preserveIds is true.
    // `let`, not `const`: the tenant stamp below rebinds it. As a const this threw at
    // runtime the moment a tenant scope was active, which is every partitioned insertMany.
    let docs = preserveIds
      ? inputs
      : inputs.map(input => {
          const { _id, id, ...rest } = input;
          return rest;
});
    // Use MongoDB insertMany for performance (100-250x faster than individual creates)
    const tvIns = this.tenantValue();
    if (tvIns && this.tenantScope) {
      const f = this.tenantScope.field;
      docs = docs.map((d: any) => ({ ...d, [f]: tvIns }));
}
    const inserted = await this.model.insertMany(docs, { ordered });
    return inserted.map((doc: any) => this.toEntity(doc));
}
  /**
   * Bulk upsert (update existing or insert new)
   * Safer for production restores - updates existing records, inserts new ones
   *
   * @example
   * // Restore backup with upsert (safe for production)
   * const result = await repo.bulkUpsert(backupData, { matchField: 'id', preserveIds: true });
   *
   * @example
   * // Sync data by unique key
   * const result = await repo.bulkUpsert(importData, { matchField: 'email' });
   */
  async bulkUpsert(inputs: any[], options?: {
    matchField?: string;
    matchFields?: string[];
    ordered?: boolean;
    preserveIds?: boolean;
}): Promise<{ inserted: number; updated: number; errors: any[] }> {
    const { matchField = 'id', matchFields, ordered = false, preserveIds = false } = options || {};
    const useCompound = Array.isArray(matchFields) && matchFields.length > 0;
    // `let`, not `const`: the tenant confinement below rebinds it. As a const this threw
    // at runtime on every partitioned bulkWrite.
    let operations = inputs.map(input => {
      let filter: any;
      if (useCompound) {
        // Compound key matching — build filter from all match fields
        filter = {};
        for (const field of matchFields!) {
          const value = input[field];
          if (value === undefined || value === null) {
            throw new Error(`Missing compound match field "${field}" in input`);
}
          if (field === 'id' || field === '_id') {
            filter._id = Types.ObjectId.isValid(value)
              ? new Types.ObjectId(value)
              : value;
} else {
            filter[field] = value;
}
}
} else {
        // Single-field matching (existing behaviour)
        const matchValue = input[matchField] || input._id;
        if (!matchValue) {
          throw new Error(`Missing match field "${matchField}" in input`);
}
        if (matchField === 'id' || matchField === '_id') {
          const oid = Types.ObjectId.isValid(matchValue)
            ? new Types.ObjectId(matchValue)
            : matchValue;
          filter = { _id: oid };
} else {
          filter = { [matchField]: matchValue };
}
}
      // Prepare update document (remove _id and id from update data)
      const { _id, id, ...updateData } = input;
      // Build update operation
      const update: any = { $set: updateData };
      // If preserveIds is true and we're matching by id/_id, preserve the original _id on insert
      // $setOnInsert only sets the field when creating a new document, not when updating
      const isIdMatch = useCompound
        ? matchFields!.includes('id') || matchFields!.includes('_id')
        : (matchField === 'id' || matchField === '_id');
      if (preserveIds && isIdMatch) {
        const idValue = input.id || input._id;
        const oid = Types.ObjectId.isValid(idValue)
          ? new Types.ObjectId(idValue)
          : idValue;
        update.$setOnInsert = { _id: oid };
}
      return {
        updateOne: {
          filter,
    update,
    upsert: true
}
};
});
    try {
      // Every filter in the batch is confined, and every inserted document stamped.
      // A bulk path that skipped this is how an app rewrites another tenant's rows in one
      // call.
      if (this.tenantScope) {
        const f = this.tenantScope.field;
        const tf = this.tenantFilter();
        const tv = this.tenantValue();
        operations = operations.map((op: any) => {
          for (const k of ['updateOne', 'updateMany', 'deleteOne', 'deleteMany', 'replaceOne']) {
            if (op?.[k]?.filter) op = { ...op, [k]: { ...op[k], filter: { ...op[k].filter, ...tf } } };
}
          if (tv && op?.insertOne?.document) {
            op = { ...op, insertOne: { document: { ...op.insertOne.document, [f]: tv } } };
}
          return op;
});
}
      const result = await this.model.bulkWrite(operations, { ordered });
      return {
        inserted: result.upsertedCount || 0,
    updated: result.modifiedCount || 0,
    errors: []
};
} catch (error: any) {
      // Handle bulk write errors
      if (error.writeErrors) {
        return {
          inserted: error.result?.nUpserted || 0,
    updated: error.result?.nModified || 0,
    errors: error.writeErrors.map((e: any) => ({
            index: e.index,
    code: e.code,
    message: e.errmsg
}))
};
}
      throw error;
}
}
  /**
   * Atomically increment (or decrement) numeric fields.
   * Uses MongoDB $inc — no read-modify-write race conditions.
   *
   * @param id - Document ID
   * @param fields - Map of field names to increment amounts (negative to decrement)
   * @returns Updated entity, or null if not found
   *
   * @example
   *   await repo.increment(id, { helpfulCount: 1 });
   *   await repo.increment(id, { stock: -1, sold: 1 });
   */
  async increment(id: string, fields: Record<string, number>): Promise<TEntity | null> {
    const doc = await this.model.findOneAndUpdate(
      { _id: id, ...this.tenantFilter() } as FilterQuery<any>,
      { $inc: fields },
      { new: true }
    ).exec();
    // findOneAndUpdate resolves to ModifyResult under some overloads; toEntity wants the doc.
    return doc ? this.toEntity(doc as any) : null;
}
  async update(id: string, patch: any): Promise<TEntity | null> {
    // A confined caller cannot rewrite the tenant field.
    //
    // The filter below decides WHICH document may be touched; `$set` decides what is
    // written to it, and the two were not held to the same rule. So a caller allowed to
    // edit one of their own records could include the tenant field in the patch and move
    // the row into another organisation — verified against Mongo: the document leaves
    // org A and appears in org B, with the tenant filter in place throughout. Not a read
    // escape, since you lose sight of what you moved, but a write into someone else's
    // data.
    //
    // Enforced HERE because every update funnels through it, including any service that
    // bypasses the generated contract. Only when `tenantScope` is set: an unconfined
    // principal — systemAuth, restore, migrations — legitimately assigns a tenant, and
    // that is the path withTenant() uses on create.
    const safePatch = (() => {
      const field = this.tenantScope?.field;
      if (!field || !patch || !(field in patch)) return patch;
      const { [field]: _tenantIgnored, ...rest } = patch;
      return rest;
})();
    const doc = await this.model.findOneAndUpdate(
      { _id: id, ...this.tenantFilter() } as FilterQuery<any>,
      { $set: safePatch },
      { new: true }
    ).exec();
    // findOneAndUpdate resolves to ModifyResult under some overloads; toEntity wants the doc.
    return doc ? this.toEntity(doc as any) : null;
}
  // Soft delete (archive)
  async archive(id: string): Promise<TEntity | null> {
    const doc = await this.model.findOneAndUpdate(
      { _id: id, ...this.tenantFilter() } as FilterQuery<any>,
      { archivedAt: new Date() },
      { new: true }
    ).exec();
    // findOneAndUpdate resolves to ModifyResult under some overloads; toEntity wants the doc.
    return doc ? this.toEntity(doc as any) : null;
}
  // Restore from archive
  async restore(id: string): Promise<TEntity | null> {
    const doc = await this.model.findOneAndUpdate(
      { _id: id, ...this.tenantFilter() } as FilterQuery<any>,
      { archivedAt: null },
      { new: true }
    ).exec();
    // findOneAndUpdate resolves to ModifyResult under some overloads; toEntity wants the doc.
    return doc ? this.toEntity(doc as any) : null;
}
  // Hard delete
  async remove(id: string): Promise<{ ok: boolean }> {
    await this.model.findOneAndDelete({ _id: id, ...this.tenantFilter() } as FilterQuery<any>).exec();
    return { ok: true };
}
  // List including archived items
  async listIncludingArchived(criteria: ListCriteria = {}, searchFields?: string[]): Promise<ListResult<TEntity>> {
    return this.list({ ...criteria, includeArchived: true }, searchFields);
}
  /**
   * Archived records only.
   *
   * Delegates to list(), and that is the whole point. This used to carry its own copy of
   * buildFilterQuery's filter loop — the reserved-key list, the field-definition lookup,
   * the security-clause branch — and the copy drifted: when tenancy landed in the shared
   * builder, this was the one read path that did not inherit it, so a principal with
   * `<entity>:view:all` could read every tenant's archived records. Archived is not empty;
   * it is the retention copy.
   *
   * Duplication is what defeats a choke point. Enumerating operations was the right fix
   * for the original gap and still missed this method, because it was not on the path the
   * clause was added to. So the fix is to delete the second implementation rather than to
   * add the clause to it, and the next clause added to buildFilterQuery covers this for
   * free.
   *
   * Four other defects went with it: `searchFields` was accepted and ignored, `totalCount`
   * reported the page size rather than the match count (so a paginator saw one page
   * however many records existed), `page`/`skip` were ignored entirely, and `populate` was
   * unsupported.
   */
  async listArchived(criteria: ListCriteria = {}, searchFields?: string[]): Promise<ListResult<TEntity>> {
    // Default sort kept from the previous implementation: most recently archived first,
    // which is the order anyone reviewing a retention list wants. An explicit sort still
    // wins, and list() falls back safely on a model with no archivedAt path.
    const sort = criteria.sort ?? (criteria.sortBy ? undefined : { field: 'archivedAt', direction: 'desc' as const });
    return this.list({ ...criteria, archivedOnly: true, sort }, searchFields);
}
  async count(criteria: ListCriteria = {}): Promise<number> {
    const { limit, cursor, sort, ...filterCriteria } = criteria;
    const filter = this.buildFilterQuery(filterCriteria);
    return await this.model.countDocuments(filter).exec();
}
  /**
   * Upsert a single document — update if filter matches, insert otherwise.
   * Uses findOneAndUpdate with { upsert: true, new: true }.
   *
   * @param filter - MongoDB filter to match existing document
   * @param data - Fields to set (merged with $set)
   * @returns The upserted document
   *
   * @example
   *   // Idempotent snapshot write
   *   await repo.upsert(
   *     { jobId, bucket, dimensionHash },
   *     { metrics: { qty: 781 }, capturedAt: new Date() }
   *   );
   */
  async upsert(filter: Record<string, any>, data: Record<string, any>): Promise<any> {
    // Both halves: the filter must not match another tenant's row, and the inserted
    // document must land in this one.
    filter = { ...filter, ...this.tenantFilter() };
    const tv = this.tenantValue();
    if (tv && this.tenantScope) data = { ...data, [this.tenantScope.field]: tv };
    const { _id, id, ...updateData } = data;
    const doc = await this.model.findOneAndUpdate(
      filter,
      // `as any` on the update document, not on the result: `updateData` is a plain
      // Record, and mongoose's UpdateQuery wants AnyKeys<TDoc>, which a Record<string,
      // any> does not satisfy under a model compiled without a document generic. The
      // shape is whatever the caller's entity is, so there is nothing more specific to
      // name here.
      { $set: updateData } as any,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).exec();
    // findOneAndUpdate resolves to ModifyResult under some overloads; toEntity wants the doc.
    return doc ? this.toEntity(doc as any) : null;
}
  /**
   * Run a raw aggregation pipeline.
   *
   * Adapter note: this is Mongo-specific (uses the Mongoose aggregate API).
   * When the PersistenceAdapter layer lands, this becomes an adapter concern.
   * SQLite/Postgres implementations would compile the pipeline descriptor
   * into an equivalent GROUP BY query.
   */
  async aggregate(pipeline: any[]): Promise<any[]> {
    // Prepended, not appended: a $match after a $group or $lookup has already read across
    // the boundary.
    if (this.tenantScope) pipeline = [{ $match: this.tenantFilter() }, ...pipeline];
    return this.model.aggregate(pipeline).exec();
}
  // ── Aliases ──────────────────────────────────────────────────────────
  // Names that developers and AI agents reach for instinctively.
  // Pure delegation — no new behaviour, just discoverability.
  /** Alias for get() */
  async findById(id: string, populate?: string | string[] | { paths: string[]; depth?: number }, select?: string[]): Promise<TEntity | null> {
    return this.get(id, populate, select);
}
  /** Alias for get() */
  async findOne(id: string, populate?: string | string[] | { paths: string[]; depth?: number }, select?: string[]): Promise<TEntity | null> {
    return this.get(id, populate, select);
}
  /** Alias for remove() */
  async delete(id: string): Promise<{ ok: boolean }> {
    return this.remove(id);
}
  /** Alias for remove() */
  async deleteOne(id: string): Promise<{ ok: boolean }> {
    return this.remove(id);
}
  /** Alias for list() */
  async paginate(criteria: ListCriteria = {}, searchFields?: string[]): Promise<ListResult<TEntity>> {
    return this.list(criteria, searchFields);
}
  /** Check whether at least one document matches the criteria. */
  async exists(criteria: ListCriteria = {}): Promise<boolean> {
    return (await this.count(criteria)) > 0;
}
  /**
   * Fetch ALL records matching the criteria, auto-paginating through
   * MAX_PAGE_SIZE pages. Returns a flat array, not a paginated envelope.
   *
   * Use for exports, migrations, reconciliation — anywhere you genuinely
   * need the full dataset. For display/UI, use list() with pagination.
   *
   * @param criteria - Same as list(), but `limit` and `page` are ignored
   * @param searchFields - Fields to search when `q` is provided
   * @returns All matching entities
   */
  async listAll(criteria: ListCriteria = {}, searchFields?: string[]): Promise<TEntity[]> {
    const all: TEntity[] = [];
    let page = 1;
    let hasMore = true;
    while (hasMore) {
      const result = await this.list(
        { ...criteria, limit: MAX_PAGE_SIZE, page },
    searchFields
      );
      all.push(...result.items);
      hasMore = page < result.totalPages;
      page++;
}
    return all;
}
  /** Alias for listAll() */
  async findAll(criteria: ListCriteria = {}, searchFields?: string[]): Promise<TEntity[]> {
    return this.listAll(criteria, searchFields);
}
  /** Alias for listAll() */
  async fetchAll(criteria: ListCriteria = {}, searchFields?: string[]): Promise<TEntity[]> {
    return this.listAll(criteria, searchFields);
}
}
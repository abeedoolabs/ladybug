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

/**
 * MongoDB index inventory and one-at-a-time migration, without a shell.
 *
 * Deployments run with `autoIndex` on, so newly declared indexes are built at boot — but
 * nothing ever DROPS the ones the generator stopped declaring. They accumulate, and an
 * undeclared *unique* index keeps rejecting writes the application believes are legal.
 * Fixing that has meant a mongo shell, which a container does not offer.
 *
 * ── Why this is authoritative and `radish-cli doctor` is not ──────────────────────────
 *
 * doctor runs outside the app, so it cannot import the models; it learns what is declared
 * by parsing the generated model SOURCE with regular expressions. That approach has been
 * wrong twice in one release: once when the generator moved to `compileModel()` and the
 * pattern stopped matching at all, and once because the field matcher was anchored to two
 * spaces of indentation while fields are emitted with four — which made a declared
 * `unique: true` read as undeclared and printed a `dropIndex()` for it.
 *
 * This reads `schema.indexes()` off the registered Mongoose schema: the very object that
 * built the index. What it calls "declared" is what the application declares, and it
 * cannot drift from the generator's output formatting. Prefer this page when the two
 * disagree.
 *
 * Backported from an app that built it first, where it had to live in the app's own
 * `src/lib/server/` because nothing generated it.
 */
import { mongoose } from './mongoose';
// ── Model registration is the CALLER's job, deliberately ──────────────────────────────
//
// Mongoose only knows a model after the module defining it has been imported, and nothing
// in the datalayer imports all of them — services pull in only what they use. An
// inventory taken before they register reports "no registered model" for whatever happened
// not to be loaded, which is the failure mode where a check reports clean because it
// examined nothing.
//
// The original forced it with `import.meta.glob` over the models directory. Not reused
// here for two reasons: the glob is a Vite feature, and core/ is also imported by things
// Vite never touches (the fastify adapter, scripts, scheduled jobs); and this module sits
// in core/, so reaching up into services/ to trigger registration would invert the layer
// it belongs to.
//
// MetadataService already statically imports every entity service, and each service pulls
// in its repo, which imports its model. So a caller that imports MetadataService has
// registered all of them without anything new having to track the list — see the generated
// admin page at (admin)/admin/utilities/indexes.
//
// `summary.modelsRegistered` is reported so a caller that forgot can tell: compare it
// against the entity count and the shortfall is visible rather than silent.
/** Mongo's own index; never a drift finding and never droppable. */
const PRIMARY_KEY = '_id_';
export type IndexState = 'declared' | 'undeclared' | 'missing';
export interface IndexInfo {
  /** Absent for `missing` — the index does not exist yet, so it has no name. */
  name: string | null;
  key: Record<string, 1 | -1 | string>;
  unique: boolean;
  sparse: boolean;
  partial: boolean;
  state: IndexState;
  /** Set on undeclared uniques: these reject writes and regeneration will not remove them. */
  rejectsWrites: boolean;
  /**
   * Canonical identity of this index, as `createDeclaredIndex` expects it back.
   *
   * Included in the payload so the page does not have to recompute it. The original had
   * the signature logic in both the server module and the Svelte component, which is two
   * implementations of "are these the same index" that have to agree for the create
   * button to find anything.
   */
  signature: string;
}
export interface CollectionIndexes {
  collection: string;
  modelName: string | null;
  estimatedDocs: number;
  indexes: IndexInfo[];
}
export interface IndexInventory {
  collections: CollectionIndexes[];
  summary: {
    collections: number;
    declared: number;
    undeclared: number;
    undeclaredUnique: number;
    missing: number;
    /** Live collections with no registered model — reported, never skipped. */
    unmatched: string[];
    modelsRegistered: number;
};
}
/**
 * Canonical form of an index key, so a declared spec and a live index compare equal.
 *
 * Field order is significant in a compound index and is preserved; direction is
 * normalised because Mongo stores -1 while a schema may say 'desc'.
 */
function keySignature(key: Record<string, any>): string {
  return Object.entries(key)
    .map(([field, dir]) => {
      const d =
        dir === -1 || dir === '-1' || dir === 'desc'
          ? -1
          : dir === 1 || dir === '1' || dir === 'asc'
            ? 1
            : String(dir);
      return `${field}:${d}`;
})
    .join(',');
}
/** Uniqueness is part of identity: {a} and {a} unique are different indexes. */
export function indexSignature(key: Record<string, any>, unique: boolean): string {
  return keySignature(key) + (unique ? '|u' : '');
}
export async function getIndexInventory(): Promise<IndexInventory> {
  const db = mongoose.connection.db;
  if (!db) throw new Error('No database connection');
  // collection name -> declared indexes, read off the live schema objects.
  const declaredBy = new Map<
    string,
    {
      modelName: string;
      specs: { key: Record<string, any>; unique: boolean; sparse: boolean; partial: boolean }[];
}
  >();
  for (const model of Object.values(mongoose.models)) {
    const specs = (model.schema.indexes() as [Record<string, any>, Record<string, any>][]).map(
      ([key, opts]) => ({
        key,
    unique: !!opts?.unique,
    sparse: !!opts?.sparse,
    partial: !!opts?.partialFilterExpression
})
    );
    declaredBy.set(model.collection.name, { modelName: model.modelName, specs });
}
  const live = (await db.listCollections().toArray()).map((c) => c.name).sort();
  const collections: CollectionIndexes[] = [];
  const unmatched: string[] = [];
  let declared = 0;
  let undeclared = 0;
  let undeclaredUnique = 0;
  let missing = 0;
  for (const name of live) {
    const decl = declaredBy.get(name);
    if (!decl) unmatched.push(name);
    const liveIdx = await db.collection(name).indexes().catch(() => []);
    const estimatedDocs = await db.collection(name).estimatedDocumentCount().catch(() => 0);
    const seen = new Set<string>();
    const indexes: IndexInfo[] = [];
    for (const idx of liveIdx) {
      if (idx.name === PRIMARY_KEY) continue;
      const unique = !!idx.unique;
      const sig = indexSignature(idx.key as any, unique);
      seen.add(sig);
      const isDeclared = !!decl?.specs.some((s) => indexSignature(s.key, s.unique) === sig);
      if (isDeclared) declared++;
      else {
        undeclared++;
        if (unique) undeclaredUnique++;
}
      indexes.push({
        name: idx.name ?? null,
    key: idx.key as any,
    unique,
    sparse: !!idx.sparse,
    partial: !!idx.partialFilterExpression,
    state: isDeclared ? 'declared' : 'undeclared',
    rejectsWrites: !isDeclared && unique,
    signature: sig
});
}
    // Declared but absent. autoIndex normally builds these at boot, so one showing up here
    // means the build FAILED — a unique that collides with existing data is the usual
    // cause — or autoIndex is off in this environment.
    for (const s of decl?.specs ?? []) {
      const sig = indexSignature(s.key, s.unique);
      if (seen.has(sig)) continue;
      missing++;
      indexes.push({
        name: null,
    key: s.key as any,
    unique: s.unique,
    sparse: s.sparse,
    partial: s.partial,
    state: 'missing',
    rejectsWrites: false,
    signature: sig
});
}
    collections.push({
      collection: name,
    modelName: decl?.modelName ?? null,
    estimatedDocs,
    indexes
});
}
  return {
    collections,
    summary: {
      collections: collections.length,
    declared,
    undeclared,
    undeclaredUnique,
    missing,
    unmatched,
    modelsRegistered: Object.keys(mongoose.models).length
}
};
}
/**
 * Drop one index by name.
 *
 * `expectedName` must be typed back by the caller and match. This is the destructive
 * operation on the page, and the confirmation is the only thing between a misread row and
 * a dropped index on production — so it is enforced here, on the server. A disabled button
 * is not a guardrail.
 */
export async function dropIndex(
  collection: string,
    name: string,
    expectedName: string
): Promise<string> {
  const db = mongoose.connection.db;
  if (!db) throw new Error('No database connection');
  if (name === PRIMARY_KEY) throw new Error('The _id_ index cannot be dropped.');
  if (name !== expectedName) {
    throw new Error('The typed index name does not match the one being dropped.');
}
  const exists = (await db.listCollections({ name: collection }).toArray()).length > 0;
  if (!exists) throw new Error(`No collection named "${collection}".`);
  const present = (await db.collection(collection).indexes()).some((i) => i.name === name);
  if (!present) throw new Error(`"${collection}" has no index named "${name}".`);
  await db.collection(collection).dropIndex(name);
  return `Dropped ${collection}.${name}`;
}
/**
 * Build one declared-but-absent index.
 *
 * Deliberately not `syncIndexes()`, which would also drop everything undeclared in a
 * single unreviewable step — precisely the blast radius this exists to avoid. This builds
 * exactly the index asked for, carrying its declared options. `partialFilterExpression`
 * matters: a compound unique declared sparse cannot build at all when some rows omit a
 * field.
 */
export async function createDeclaredIndex(
  collection: string,
    wantedSignature: string
): Promise<string> {
  const db = mongoose.connection.db;
  if (!db) throw new Error('No database connection');
  const model = Object.values(mongoose.models).find((m) => m.collection.name === collection);
  if (!model) throw new Error(`No registered model for "${collection}".`);
  const spec = (model.schema.indexes() as [Record<string, any>, Record<string, any>][]).find(
    ([key, opts]) => indexSignature(key, !!opts?.unique) === wantedSignature
  );
  if (!spec) throw new Error(`"${collection}" declares no index matching ${wantedSignature}.`);
  const [key, opts] = spec;
  const options: Record<string, any> = {};
  if (opts?.unique) options.unique = true;
  if (opts?.sparse) options.sparse = true;
  if (opts?.partialFilterExpression) options.partialFilterExpression = opts.partialFilterExpression;
  if (opts?.expireAfterSeconds !== undefined) options.expireAfterSeconds = opts.expireAfterSeconds;
  const name = await db.collection(collection).createIndex(key as any, options);
  return `Created ${collection}.${name}`;
}
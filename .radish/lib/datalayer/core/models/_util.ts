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
const { Schema } = mongoose;
function safeISODate(val: any): string {
  if (!val) return new Date().toISOString();
  try {
    const d = val instanceof Date ? val : new Date(val);
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
} catch { return new Date().toISOString(); }
}
export const toBase = (doc: any, kind: any) => {
  const base: any = {
    id: doc._id?.toString?.() ?? String(doc._id),
    kind,
    createdAt: safeISODate(doc.createdAt),
    updatedAt: safeISODate(doc.updatedAt)
};
  // Only include ownerId if it exists (system entities don't have ownerId)
  if (doc.ownerId !== undefined) {
    base.ownerId = doc.ownerId;
}
  // Include archivedAt if it exists (null means not archived)
  if (doc.archivedAt !== undefined) {
    base.archivedAt = doc.archivedAt ?
      (doc.archivedAt instanceof Date ? doc.archivedAt : new Date(doc.archivedAt)).toISOString() :
      null;
}
  return base;
};
export function withBaseOptions(def: any, collation?: any) {
  // Add archivedAt field to base schema (null = not archived, Date = archived)
  const baseFields = {
    ...def,
    archivedAt: { type: Date, default: null, index: true }
};
  // Build schema options with timestamps and optional collation
  const schemaOptions: any = { timestamps: true };
  if (collation) {
    schemaOptions.collation = collation;
}
  const s = new Schema(baseFields, schemaOptions);
  return s;
}
/**
 * Compile a model, replacing whatever mongoose already holds under this name.
 *
 * The pattern this replaces — `models.X || model('X', schema)` — reuses the cached
 * model, and in dev that cache outlives regeneration. Vite DOES re-evaluate a model file
 * after a restart, but it never re-imports mongoose: an externalised dependency keeps its
 * native-ESM instance, so `mongoose.models` still holds the model compiled from the
 * previous version of this file. The schema on disk and the schema in use diverge.
 *
 * What that costs is silent data loss. `strict: true` discards unknown paths without an
 * error, so every field added since the stale model was compiled is dropped on write and
 * the request reports success. Measured, not inferred: a document built from the stale
 * model returns `undefined` for the new path.
 *
 * Production evaluates each model module exactly once, so there is nothing cached to
 * replace — the delete cannot fire there, and the early return makes that explicit
 * rather than relying on it.
 */
export function compileModel(name: string, schema: any) {
  // NOT `(mongoose.models as any)[name]`. That cast makes one branch `any`, which makes
  // the inferred return type `any`, which makes every XModel in the datalayer untyped —
  // `UserModel.findById(…).lean<T>()` then fails with "untyped function calls may not
  // accept type arguments". mongoose already declares `models` as Model<any>, so the
  // cast bought nothing and cost the type safety of all 28 models.
  const cached = mongoose.models[name];
  if (cached) {
    if (process.env.NODE_ENV === 'production') return cached;
    mongoose.deleteModel(name);
}
  return mongoose.model(name, schema);
}
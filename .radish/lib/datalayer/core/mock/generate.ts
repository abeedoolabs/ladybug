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
 * Field-metadata-driven record generation.
 *
 * A port of the CLI's old `MockDataGenerator`, with two changes that matter:
 *
 *  1. It runs INSIDE the app, so the records it produces are written through services and
 *     therefore inherit validation, hooks, ownership and the tenant partition. The CLI
 *     wrote with `db.collection().insertMany()` — straight past all of it. On a tenanted
 *     app that produced rows with no tenant, visible to nobody.
 *  2. It has no faker dependency; see ./random.
 *
 * It generates values only — it never writes. ./run owns persistence.
 */

import * as r from './random';

export interface FieldMeta {
  type?: string;
  values?: Array<string | { key: string; label?: string }>;
  ref?: string;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  optional?: boolean;
  internal?: boolean;
  expose?: { read?: boolean; write?: boolean };
  default?: unknown;
  fields?: Record<string, FieldMeta>;
  items?: FieldMeta;
}

export interface GenerateOptions {
  /** Known ids per entity name, so refs point at real rows instead of inventing ids. */
  refIdPool?: Record<string, string[]>;
  /** Values forced on every record — the tenant field, typically. */
  overrides?: Record<string, unknown>;
  /** Chance an optional field is left unset, 0..1. Exercises nullability. */
  optionalSkipRate?: number;
}

/** Fields the store owns. Generating them produces conflicts, not realism. */
const NEVER_GENERATE = new Set([
  '_id', 'id', 'createdAt', 'updatedAt', 'deletedAt', '__v',
]);

export function generateRecord(
  fields: Record<string, FieldMeta>,
  options: GenerateOptions = {},
): Record<string, unknown> {
  const { refIdPool = {}, overrides = {}, optionalSkipRate = 0.3 } = options;
  const record: Record<string, unknown> = {};

  for (const [name, meta] of Object.entries(fields || {})) {
    if (NEVER_GENERATE.has(name)) continue;

    // An override wins unconditionally, including over `required`. This is how the tenant
    // is stamped, so it must not be skippable.
    if (Object.prototype.hasOwnProperty.call(overrides, name)) {
      record[name] = overrides[name];
      continue;
    }

    if (meta?.internal && !meta?.expose?.read) continue;

    // Leave some optionals unset. Sample data where every field is populated hides exactly
    // the null-handling bugs that sample data is for.
    if (meta?.optional && Math.random() < optionalSkipRate) continue;

    const value = generateValue(name, meta || {}, refIdPool);
    if (value !== undefined) record[name] = value;
  }

  return record;
}

export function generateRecords(
  fields: Record<string, FieldMeta>,
  count: number,
  options: GenerateOptions = {},
): Array<Record<string, unknown>> {
  return Array.from({ length: Math.max(0, count) }, () => generateRecord(fields, options));
}

function generateValue(
  name: string,
  meta: FieldMeta,
  pool: Record<string, string[]>,
): unknown {
  // A declared default is a real statement about the domain; prefer it over invention.
  // 'now' is a sentinel the store resolves, not a literal.
  if (meta.default !== undefined && meta.default !== 'now') return meta.default;

  const t = meta.type;

  switch (t) {
    case 'string':   return generateString(name, meta);
    case 'int':
    case 'integer':  return r.int(meta.min ?? 0, meta.max ?? 1000);
    case 'float':
    case 'number':   return r.float(meta.min ?? 0, meta.max ?? 1000);
    case 'boolean':
    case 'bool':     return r.bool();

    case 'enum': {
      const vals = (meta.values || []).map((v) => (typeof v === 'object' && v && 'key' in v ? v.key : v));
      // An enum with no values is a blueprint error, not something to paper over with a
      // fabricated option that will fail validation downstream.
      return vals.length ? r.pick(vals as string[]) : undefined;
    }

    case 'objectId':   return refValue(meta.ref, pool);
    case 'objectId[]': {
      const n = r.int(1, 3);
      const out: string[] = [];
      for (let i = 0; i < n; i++) {
        const v = refValue(meta.ref, pool);
        if (typeof v === 'string') out.push(v);
      }
      return out;
    }

    case 'isoDate':
    case 'date':     return r.recentDate(30);
    case 'email':    return r.email();
    case 'url':      return r.url();

    case 'string[]':  return Array.from({ length: r.int(1, 5) }, () => r.word());
    case 'int[]':     return Array.from({ length: r.int(1, 5) }, () => r.int(0, 1000));
    case 'float[]':   return Array.from({ length: r.int(1, 5) }, () => r.float(0, 1000));
    case 'boolean[]': return Array.from({ length: r.int(1, 3) }, () => r.bool());
    case 'url[]':     return Array.from({ length: r.int(1, 4) }, () => r.url());

    case 'object':
    case 'any':      return generateObject(meta, pool);
    case 'array':    return generateArray(meta, pool);

    // Write-only by construction. Generating a plausible-looking secret is worse than
    // omitting it: it would be stored, and it would look real.
    case 'secretKey':
    case 'encryptedKey': return undefined;

    default:         return r.words(3);
  }
}

/**
 * Prefer a real id from the pool. Returns undefined when there is none, so the field is
 * omitted rather than filled with an id that resolves to nothing — a dangling reference
 * is harder to notice than a missing one.
 */
function refValue(ref: string | undefined, pool: Record<string, string[]>): string | undefined {
  if (ref && pool[ref]?.length) return r.pick(pool[ref]);
  if (!ref) return r.objectIdLike();
  return undefined;
}

function generateObject(meta: FieldMeta, pool: Record<string, string[]>): Record<string, unknown> {
  const shape = meta.fields;
  if (!shape) return { key: r.word(), value: r.words(3) };
  const out: Record<string, unknown> = {};
  for (const [k, sub] of Object.entries(shape)) {
    const v = generateValue(k, sub || {}, pool);
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function generateArray(meta: FieldMeta, pool: Record<string, string[]>): unknown[] {
  const n = r.int(1, 5);
  if (!meta.items) return Array.from({ length: n }, () => r.word());
  return Array.from({ length: n }, (_, i) => generateValue('item_' + i, meta.items as FieldMeta, pool))
    .filter((v) => v !== undefined);
}

/** Field-name heuristics, so a `city` column reads like a city. */
function generateString(name: string, meta: FieldMeta): string {
  const n = name.toLowerCase();

  if (n.includes('email')) return r.email();
  if (n.includes('phone')) return r.phone();
  if (n.includes('url') || n.includes('website')) return r.url();
  if (n.includes('slug')) return r.word() + '-' + r.word() + '-' + r.int(100, 999);
  if (n.includes('name')) return n.includes('company') ? r.companyName() : r.fullName();
  if (n.includes('title')) return r.sentence(3, 8);
  if (n.includes('description') || n.includes('summary')) return r.paragraph();
  if (n.includes('address')) return r.streetAddress();
  if (n.includes('city')) return r.city();
  if (n.includes('state')) return r.state();
  if (n.includes('country')) return r.country();
  if (n.includes('zip') || n.includes('postal')) return r.zipCode();
  if (n.includes('company')) return r.companyName();
  if (n.includes('color') || n.includes('colour')) return r.color();

  // Respect declared length limits — overrunning maxLength fails validation, which with
  // the CLI's raw writes used to surface as a Mongoose error mid-run.
  const max = meta.maxLength;
  if (max && max <= 10) return r.word().slice(0, max);
  if (max && max <= 50) return r.words(3).slice(0, max);
  if (max && max <= 100) return r.sentence().slice(0, max);

  return r.words(5);
}

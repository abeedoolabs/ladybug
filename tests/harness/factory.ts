/**
 * A record this app will actually accept, built from the generated field metadata.
 *
 * Driven by `AllEntities` rather than by per-entity fixtures written out at generation
 * time, because a fixture is a second copy of the schema and the copy is what goes stale.
 * Add a required field to a blueprint and every fixture that predates it is quietly
 * invalid; read the metadata instead and the payload follows the blueprint by
 * construction.
 *
 * **An unknown field type throws rather than guessing.** A factory that invents `null` for
 * a type it does not recognise produces a record the contract rejects, and the failure
 * surfaces three layers away as a validation error about the wrong thing.
 */
import { AllEntities } from '@generated/datalayer/metadata';

type FieldMeta = {
  type?: string;
  required?: boolean;
  optional?: boolean;
  enum?: unknown[];
  values?: unknown[];
  default?: unknown;
  ref?: string;
};

let seq = 0;
const unique = () => `${Date.now().toString(36)}-${(seq += 1)}`;

function valueFor(name: string, meta: FieldMeta): unknown {
  if (meta.default !== undefined) return meta.default;

  const choices = (meta.enum ?? meta.values) as unknown[] | undefined;
  if (choices?.length) {
    const first = choices[0] as any;
    return first?.value ?? first?.key ?? first;
  }

  // Array types are spelled with a suffix in the blueprint — string[], objectId[], int[] —
  // so one element of the base type is the whole answer. A required array field with an
  // empty array in it satisfies the contract and asserts nothing about the element type.
  const type = meta.type ?? '';
  if (type.endsWith('[]')) return [valueFor(name, { ...meta, type: type.slice(0, -2), default: undefined })];

  switch (type) {
    case 'string':
    case 'text':
    case 'richtext':
    case 'slug':
    case 'any':
      return `${name}-${unique()}`;
    // Opaque by design, and the contract only asks for a string. What the service does
    // with it — hashing, masking to last four — is its own test.
    case 'secretKey':
    case 'encryptedKey':
    case 'password':
      return `secret-${unique()}`;
    case 'email':
      return `${name}-${unique()}@example.test`;
    case 'url':
      return `https://example.test/${name}`;
    case 'int':
    case 'integer':
    case 'number':
    case 'float':
    case 'decimal':
    case 'currency':
      return 1;
    case 'boolean':
      return false;
    // `z.string().datetime()`, so an ISO 8601 string with an offset — not a Date, which
    // the contract rejects, and not a bare date, which fails the same way.
    case 'isoDate':
      return new Date().toISOString();
    case 'date':
    case 'datetime':
    case 'timestamp':
      return new Date().toISOString();
    case 'objectId':
    case 'reference':
      // A syntactically valid ObjectId. Referential integrity is a different test: this
      // one is about whether access control admits the write at all.
      return '0'.repeat(24);
    case 'json':
    case 'object':
      return {};
    case 'array':
      return [];
    case 'enum':
      throw new Error(`tests: field ${name} is an enum with no values in the metadata`);
    default:
      throw new Error(
        `tests: factory has no value for field type "${meta.type}" (field ${name}). ` +
        'Add it to tests/harness/factory.ts — guessing would produce a record the ' +
        'contract rejects and a failure about the wrong thing.'
      );
  }
}

/**
 * The minimum payload for `<entity>.create()`: every required field and nothing else.
 * Overrides win, so a test can pin the one field it cares about.
 */
export function build(entity: string, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const definition = (AllEntities as any)[entity];
  if (!definition) {
    throw new Error(`tests: no metadata for entity "${entity}" — known: ${Object.keys(AllEntities).join(', ')}`);
  }

  const record: Record<string, unknown> = {};
  for (const [name, raw] of Object.entries<FieldMeta>(definition.fields ?? {})) {
    const meta = raw ?? {};
    const required = meta.required === true || meta.optional === false;
    if (!required) continue;
    if (name in overrides) continue;
    record[name] = valueFor(name, meta);
  }
  return { ...record, ...overrides };
}

/** The fields the factory would fill, for a test that wants to report them. */
export const requiredFields = (entity: string): string[] =>
  Object.entries<FieldMeta>(((AllEntities as any)[entity]?.fields ?? {}))
    .filter(([, meta]) => meta?.required === true || meta?.optional === false)
    .map(([name]) => name);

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
 * Self-contained random data primitives.
 *
 * This replaces the twenty `@faker-js/faker` calls the old CLI mock command used. It is
 * deliberately NOT a dependency: mock data generation moved from the CLI into the running
 * app, and adding a package to every generated app — one that only ever produces
 * throwaway data — is not worth the supply-chain surface. Everything here is arithmetic
 * over fixed word lists.
 *
 * Not cryptographically random, and must never be used for tokens, ids or secrets.
 * `Math.random()` is correct for sample data and wrong for anything else.
 */

const WORDS = [
  'alpha', 'amber', 'anchor', 'atlas', 'aurora', 'basin', 'beacon', 'birch', 'bloom',
  'bramble', 'bridge', 'canyon', 'cedar', 'cinder', 'clay', 'cobalt', 'coral', 'cove',
  'crest', 'delta', 'drift', 'ember', 'fable', 'fern', 'flint', 'forge', 'gale', 'garnet',
  'glade', 'granite', 'harbor', 'hazel', 'hollow', 'indigo', 'ivory', 'juniper', 'kestrel',
  'lantern', 'larch', 'laurel', 'ledger', 'linen', 'marble', 'meadow', 'mesa', 'mica',
  'morrow', 'nimbus', 'oakum', 'onyx', 'orchard', 'pebble', 'pine', 'quarry', 'quill',
  'ridge', 'rill', 'sable', 'sage', 'sandbar', 'shale', 'slate', 'solstice', 'spruce',
  'summit', 'tarn', 'thicket', 'thorn', 'tide', 'timber', 'topaz', 'trellis', 'umber',
  'vale', 'verdant', 'vesper', 'willow', 'wren', 'zephyr',
];

const FIRST_NAMES = [
  'Ada', 'Amara', 'Bo', 'Camille', 'Dara', 'Elias', 'Freya', 'Gideon', 'Hana', 'Idris',
  'Jun', 'Kiran', 'Lena', 'Mateo', 'Nadia', 'Omar', 'Priya', 'Quinn', 'Rohan', 'Sora',
  'Tomas', 'Uma', 'Vera', 'Wren', 'Xiomara', 'Yusuf', 'Zoe',
];

const LAST_NAMES = [
  'Abbott', 'Baptiste', 'Carver', 'Delacroix', 'Eriksen', 'Farrow', 'Grainger', 'Hollis',
  'Ibarra', 'Jovanovic', 'Kettle', 'Lindqvist', 'Mbeki', 'Nakamura', 'Oyelaran', 'Pradhan',
  'Quintero', 'Rasmussen', 'Solberg', 'Tanaka', 'Underhill', 'Vasquez', 'Whitlock', 'Yabuki',
];

const CITIES = [
  'Ashford', 'Belhaven', 'Calder', 'Dunmore', 'Eastport', 'Fairhill', 'Glenmara',
  'Havensea', 'Ironwood', 'Kingsbridge', 'Lakemont', 'Marbury', 'Northgate', 'Oakhaven',
  'Pinecrest', 'Riverton', 'Stonebrook', 'Thornbury', 'Westmere',
];

const STATES = [
  'Avonshire', 'Blackwood', 'Carrowmore', 'Dunhollow', 'Eastmarch', 'Fallowfield',
  'Greystone', 'Highmoor', 'Lochmara', 'Northvale', 'Redcliffe', 'Westfold',
];

const COUNTRIES = [
  'Aldoria', 'Bratteland', 'Caldenia', 'Dravia', 'Eskeland', 'Fjordmark', 'Grenwall',
  'Haldora', 'Ilvaria', 'Jorvik', 'Kalmaria', 'Lysander', 'Morrowind', 'Norvault',
];

const STREET_TYPES = ['Street', 'Avenue', 'Lane', 'Road', 'Way', 'Terrace', 'Close', 'Drive'];

const COMPANY_SUFFIX = ['Holdings', 'Group', 'Industries', 'Labs', 'Partners', 'Systems', 'Works'];

const COLORS = [
  'red', 'orange', 'amber', 'yellow', 'lime', 'green', 'teal', 'cyan', 'blue', 'indigo',
  'violet', 'magenta', 'pink', 'brown', 'grey', 'black', 'white',
];

const TLDS = ['example.com', 'example.org', 'example.net', 'test.dev'];

/** Integer in [min, max], inclusive at both ends. */
export function int(min = 0, max = 1000): number {
  const lo = Math.ceil(min);
  const hi = Math.floor(max);
  if (hi < lo) return lo;
  return lo + Math.floor(Math.random() * (hi - lo + 1));
}

/** Float in [min, max] rounded to `digits` decimal places. */
export function float(min = 0, max = 1000, digits = 2): number {
  const v = min + Math.random() * (max - min);
  const f = Math.pow(10, digits);
  return Math.round(v * f) / f;
}

export function bool(): boolean {
  return Math.random() < 0.5;
}

/** Uniform pick. Returns undefined only for an empty list, which callers must handle. */
export function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function word(): string {
  return pick(WORDS);
}

export function words(count = 3): string {
  return Array.from({ length: count }, () => pick(WORDS)).join(' ');
}

/** Capitalised, ends with a period. */
export function sentence(min = 4, max = 10): string {
  const s = words(int(min, max));
  return s.charAt(0).toUpperCase() + s.slice(1) + '.';
}

export function paragraph(sentences = 4): string {
  return Array.from({ length: sentences }, () => sentence()).join(' ');
}

export function fullName(): string {
  return pick(FIRST_NAMES) + ' ' + pick(LAST_NAMES);
}

/**
 * Always on a reserved example/test domain (RFC 2606), so seeded data can never
 * accidentally send mail to a real address.
 */
export function email(): string {
  const user = pick(FIRST_NAMES).toLowerCase() + '.' + pick(LAST_NAMES).toLowerCase() + int(1, 999);
  return user + '@' + pick(TLDS);
}

export function url(): string {
  return 'https://' + pick(WORDS) + '.' + pick(TLDS) + '/' + pick(WORDS);
}

/** Reserved 555 exchange, for the same reason as email(). */
export function phone(): string {
  return '+1-555-' + String(int(100, 999)) + '-' + String(int(1000, 9999));
}

export function city(): string { return pick(CITIES); }
export function state(): string { return pick(STATES); }
export function country(): string { return pick(COUNTRIES); }
export function color(): string { return pick(COLORS); }

export function streetAddress(): string {
  return String(int(1, 9999)) + ' ' + pick(WORDS).replace(/^./, (c) => c.toUpperCase()) + ' ' + pick(STREET_TYPES);
}

export function zipCode(): string {
  return String(int(10000, 99999));
}

export function companyName(): string {
  return pick(LAST_NAMES) + ' ' + pick(COMPANY_SUFFIX);
}

/** A date within the last `days`, as an ISO string. */
export function recentDate(days = 30): string {
  const ms = Date.now() - int(0, days * 24 * 60 * 60 * 1000);
  return new Date(ms).toISOString();
}

/**
 * A 24-character hex string — the shape of a Mongo ObjectId.
 *
 * Only for fields with no resolvable reference target. A real id is always preferred;
 * see the ref pool in generate.ts.
 */
export function objectIdLike(): string {
  let out = '';
  for (let i = 0; i < 24; i++) out += '0123456789abcdef'[Math.floor(Math.random() * 16)];
  return out;
}

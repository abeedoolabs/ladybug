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

import crypto from 'crypto';
/**
 * Field encryption — one implementation, shared by every service that stores a secret.
 *
 * This replaces a `private encrypt()` that was emitted byte-identically into every service
 * with encrypted fields (five of them in a mid-sized app, from three different templates:
 * entity, system-entity and setting). Duplication was not causing divergence, because the
 * copies were deterministic — but it made security review scale with entity count, taxed
 * every agent read of an unrelated method, and turned a one-line crypto change into an
 * N-file diff. Mechanism belongs in a module; narrative stays inline.
 *
 * ## Format
 *
 *     v2.gcm.<keyId>.<iv-b64url>.<tag-b64url>.<ciphertext-b64url>
 *
 * Dots separate, because base64url's alphabet (A-Za-z0-9-_) contains none. Anything not
 * starting with `v2.` is the legacy format — `<iv-hex>:<ciphertext-hex>`, AES-256-CBC —
 * and decrypts on the legacy path. A prefix test, not sniffing.
 *
 * ## Why GCM
 *
 * CBC gives confidentiality and nothing else. Anyone with database write access could
 * alter ciphertext and decryption would return *something* without complaint; a truncated
 * write or a partial restore was indistinguishable from a wrong key. GCM's authentication
 * tag makes tampering and corruption both fail loudly, which for private key material is
 * an operational win as much as a security one.
 *
 * ## Keys
 *
 *     RADISH_ENCRYPTION_KEYS=k2:<64-hex>,k1:<64-hex>
 *
 * First entry is primary and encrypts all new values; every entry can decrypt, selected by
 * the keyId embedded in the ciphertext. That is what makes online rotation possible — see
 * `radish-cli rotate-keys`.
 *
 * Falls back to the single `RADISH_ENCRYPTION_KEY`, which is derived exactly as the old
 * code derived it so existing ciphertext still opens, registered under keyId `legacy`.
 * **New writes become v2 even on that path**, so upgrading the generator alone buys
 * authenticated encryption with no config change and no migration.
 *
 * Fail-closed with no key, as before. There is deliberately no default passphrase.
 */
const V2_PREFIX = 'v2.gcm.';
const LEGACY_KEY_ID = 'legacy';
/** A 64-character hex string is already 256 bits of key. Running a KDF over it buys nothing. */
const FULL_ENTROPY_HEX = /^[0-9a-fA-F]{64}$/;
interface Keyring {
  /** Encrypts new values. */
  primaryId: string;
  /** keyId → 32-byte key. Every entry can decrypt. */
  keys: Map<string, Buffer>;
}
let _keyring: Keyring | null = null;
/* ─────────────────────────── Key provider seam ───────────────────────────
 *
 * Key resolution is pluggable so an application can decide custody without
 * regenerating or forking this file. The default reads the environment keyring below;
 * an app that wants KMS, Vault, per-tenant or per-shard keys implements this interface
 * and calls `setKeyProvider()` from its server bootstrap.
 *
 * Asynchronous on purpose. Every interesting provider — KMS unwrap, Vault fetch, a
 * database lookup for a wrapped data key — is IO, and a synchronous interface would have
 * forced every one of them into a cache-or-throw shape.
 *
 * `keyId` is deliberately OPAQUE. `k2`, `t:<orgId>:1`, `shard-eu:3` and a KMS key ARN are
 * all the same to the reader, because the id travels inside each ciphertext. That is what
 * lets a deployment change its keying scheme without a format change or a migration, and
 * what lets `radish-cli rotate-keys` work against any of them unmodified.
 *
 * Note what per-tenant keys do and do not buy before reaching for them: an application
 * process that serves every tenant must be able to resolve every tenant's key, so it does
 * NOT contain a compromise of that process. It buys crypto-shredding (drop one key and
 * that tenant's data is irrecoverable), customer-held keys, and real blast-radius limits
 * when the DEPLOYMENT is partitioned too — sharded storage with per-shard compute.
 */
export interface KeyProvider {
  /** The key new values are encrypted under. */
  primary(): Promise<{ id: string; key: Buffer }>;
  /** Resolve by the id embedded in a stored value. Throw if unavailable. */
  resolve(keyId: string): Promise<Buffer>;
}
let _provider: KeyProvider | null = null;
/**
 * Install a custom provider. Call once, from server bootstrap, before any encrypted field
 * is read or written.
 */
export function setKeyProvider(provider: KeyProvider | null): void {
  _provider = provider;
}
/** The environment-backed default: RADISH_ENCRYPTION_KEYS, falling back to the single key. */
export const envKeyProvider: KeyProvider = {
  async primary() {
    const { primaryId, keys } = keyring();
    return { id: primaryId, key: keys.get(primaryId)! };
  },
    async resolve(keyId: string) {
    const { keys } = keyring();
    const key = keys.get(keyId);
    if (!key) {
      // Naming the key is the difference between a five-minute fix and an afternoon.
      throw new Error(
        `No key "${keyId}" available to decrypt this value. Add it to RADISH_ENCRYPTION_KEYS ` +
        '(keep retired keys listed until `radish-cli rotate-keys` has re-encrypted everything).'
      );
}
    return key;
},
};
function provider(): KeyProvider {
  return _provider ?? envKeyProvider;
}
/**
 * Parsed once on first use, not at import.
 *
 * Tests and some runtimes set the environment after module load, and the previous lazy
 * getter accommodated that. Keeping the property deliberately.
 */
function keyring(): Keyring {
  if (_keyring) return _keyring;
  const multi = process.env.RADISH_ENCRYPTION_KEYS;
  if (multi && multi.trim()) {
    const keys = new Map<string, Buffer>();
    let primaryId = '';
    for (const entry of multi.split(',').map((s) => s.trim()).filter(Boolean)) {
      const idx = entry.indexOf(':');
      if (idx <= 0) {
        throw new Error(
          `RADISH_ENCRYPTION_KEYS entry "${entry}" is malformed. Expected "<keyId>:<64-hex>", ` +
          'comma-separated, primary first.'
        );
}
      const id = entry.slice(0, idx);
      const raw = entry.slice(idx + 1);
      if (!FULL_ENTROPY_HEX.test(raw)) {
        // Refused rather than stretched. A short passphrase here would be silently weaker
        // than it looks, and the fix is free: generate 32 bytes.
        throw new Error(
          `RADISH_ENCRYPTION_KEYS key "${id}" must be 64 hex characters (32 bytes). ` +
          'Generate one with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"'
        );
}
      if (keys.has(id)) {
        // `k1:<a>,k1:<b>` used to validate and silently keep the second value while the
        // primary id still pointed at the first entry — so the keyring would encrypt under
        // a key the operator did not think was primary, and the shadowed key would be
        // unavailable to decrypt anything written under it.
        throw new Error(
          `RADISH_ENCRYPTION_KEYS contains "${id}" more than once. Key ids must be unique: ` +
          'each one names the key a stored value was encrypted under.'
        );
}
      if (!primaryId) primaryId = id;
      keys.set(id, Buffer.from(raw, 'hex'));
}
    if (!keys.size) throw new Error('RADISH_ENCRYPTION_KEYS is set but contains no usable keys.');
    // The single-key variable is ALSO honoured when the keyring is set, registered under
    // `legacy` with the old scrypt derivation.
    //
    // Without this, migrating from RADISH_ENCRYPTION_KEY to RADISH_ENCRYPTION_KEYS strands
    // every existing value: keyring entries are used raw, but v1 ciphertext was encrypted
    // with scrypt(passphrase, 'salt', 32), so the same 64 hex characters produce a
    // different key on each path. Found by rotating real records — the unit tests passed
    // because they exercised each path alone and never the migration between them.
    //
    // So during a migration both variables stay set. `radish-cli rotate-keys` rewrites
    // everything onto the primary, after which RADISH_ENCRYPTION_KEY can be dropped.
    const legacySingle = process.env.RADISH_ENCRYPTION_KEY;
    if (legacySingle && !keys.has(LEGACY_KEY_ID)) {
      keys.set(LEGACY_KEY_ID, crypto.scryptSync(legacySingle, 'salt', 32));
}
    _keyring = { primaryId, keys };
    return _keyring;
}
  const single = process.env.RADISH_ENCRYPTION_KEY;
  if (single) {
    // Derived EXACTLY as the previous implementation derived it — scrypt with the literal
    // salt 'salt' — because existing ciphertext was produced with that key and must still
    // open. This is the one place the old hardcoded salt survives, and only for reading.
    // New installs should use RADISH_ENCRYPTION_KEYS, where no KDF runs at all.
    // Unconditionally scrypt'd, even for a full-entropy hex value. Using the raw bytes
    // when they look like hex would be faster and would also fail to decrypt every
    // existing record, because the old code always derived. Compatibility wins; the
    // derivation runs once, memoised.
    const key = crypto.scryptSync(single, 'salt', 32);
    _keyring = { primaryId: LEGACY_KEY_ID, keys: new Map([[LEGACY_KEY_ID, key]]) };
    return _keyring;
}
  throw new Error(
    'RADISH_ENCRYPTION_KEY environment variable is required for field encryption. ' +
    'Generate one with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"'
  );
}
/** Test seam, and used by `rotate-keys` after it mutates the environment. */
export function resetKeyringCache(): void {
  _keyring = null;
}
/** The keyId new writes will carry. Rotation uses this to know what is already current. */
export async function primaryKeyId(): Promise<string> {
  return (await provider().primary()).id;
}
const b64u = (b: Buffer) => b.toString('base64url');
const unb64u = (s: string) => Buffer.from(s, 'base64url');
/**
 * @param aad Optional additional authenticated data, bound into the tag. Passing
 *   `"<entity>.<field>"` stops a ciphertext being moved between fields or records, which
 *   GCM alone does not prevent — someone with database write access can today lift a value
 *   from one encrypted column into another and have it decrypt cleanly.
 *
 *   **Currently unused: every generated call site passes no AAD.** That is a recorded
 *   decision, not an oversight — see workspace/planning/field-encryption-hardening.md.
 *   Enabling it needs `radish-cli rotate-keys` to re-encrypt with the matching AAD, since
 *   rotation decrypts and re-encrypts every value and would otherwise fail on all of them.
 *   Until that exists, turning this on would convert a rotation into an outage.
 */
export async function encryptField(plaintext: string, aad?: string): Promise<string> {
  const { id: primaryId, key } = await provider().primary();
  const iv = crypto.randomBytes(12);                   // 96 bits, the GCM standard
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  if (aad) cipher.setAAD(Buffer.from(aad, 'utf8'));
  const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${V2_PREFIX}${primaryId}.${b64u(iv)}.${b64u(tag)}.${b64u(ct)}`;
}
/** True for anything this module wrote in the current format. */
export function isV2(stored: string): boolean {
  return typeof stored === 'string' && stored.startsWith(V2_PREFIX);
}
/** The keyId a stored value was encrypted under — `legacy` for v1. Used by rotation. */
export function keyIdOf(stored: string): string {
  if (!isV2(stored)) return LEGACY_KEY_ID;
  return stored.slice(V2_PREFIX.length).split('.')[0] ?? LEGACY_KEY_ID;
}
export async function decryptField(stored: string, aad?: string): Promise<string> {
  if (!isV2(stored)) return await decryptLegacy(stored);
  const parts = stored.slice(V2_PREFIX.length).split('.');
  if (parts.length !== 4) throw new Error('Encrypted value is malformed (expected 4 segments after v2.gcm.).');
  const [keyId, ivS, tagS, ctS] = parts;
  const key = await provider().resolve(keyId);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, unb64u(ivS));
  if (aad) decipher.setAAD(Buffer.from(aad, 'utf8'));
  decipher.setAuthTag(unb64u(tagS));
  try {
    return Buffer.concat([decipher.update(unb64u(ctS)), decipher.final()]).toString('utf8');
} catch (err) {
    // GCM failing means the ciphertext, the tag, the key or the AAD do not agree. Unlike
    // CBC, that is detected rather than returning plausible garbage. Node's message here
    // is uninformative ("unable to authenticate data"), but it is preserved rather than
    // discarded so a cause chain survives to the logs.
    throw new Error(
      `Failed to decrypt value encrypted under key "${keyId}": authentication failed. ` +
      'The value was altered, truncated, or the wrong key is configured.',
      { cause: err }
    );
}
}
/** AES-256-CBC, `<iv-hex>:<ciphertext-hex>`. Read-only: nothing writes this format now. */
async function decryptLegacy(stored: string): Promise<string> {
  // Resolved through the provider, like every other key.
  //
  // This called keyring() directly, so an app that installed a KMS provider and still held
  // v1 ciphertext was told "RADISH_ENCRYPTION_KEY environment variable is required" — the
  // env keyring it had just replaced. That is precisely the migration the seam exists for.
  //
  // And it used to fall back to `keys.values().next().value` when no legacy key was
  // present: decrypting v1 CBC with an arbitrary keyring key. CBC is unauthenticated, so
  // the likely outcome is a padding error and the possible outcome is plausible garbage
  // returned as a secret — the exact failure this work set out to remove, surviving on the
  // one path still using CBC. It now throws and names the cause.
  let key: Buffer;
  try {
    key = await provider().resolve(LEGACY_KEY_ID);
} catch (err) {
    // The provider's own error is preserved as `cause`, and quoted, because this catch
    // cannot tell a missing key from a transient one. A KMS timeout and an unconfigured
    // keyring both arrive here, and reporting both as misconfiguration sends someone to
    // check environment variables while the real problem is the network.
    const reason = err instanceof Error ? err.message : String(err);
    throw new Error(
      'Cannot decrypt a legacy (v1) value: resolving key "' + LEGACY_KEY_ID + '" failed — ' +
      reason + '. If that is a configuration problem, set RADISH_ENCRYPTION_KEY to the ' +
      'passphrase these values were encrypted with (it is honoured alongside ' +
      'RADISH_ENCRYPTION_KEYS) or have your KeyProvider resolve "' + LEGACY_KEY_ID + '". ' +
      'If it is transient, retry. The key is never guessed: v1 is unauthenticated, so the ' +
      'wrong one can return plausible-looking data instead of failing.',
      { cause: err }
    );
}
  const sep = stored.indexOf(':');
  if (sep < 0) throw new Error('Encrypted value is malformed (expected "<iv>:<ciphertext>").');
  const iv = Buffer.from(stored.slice(0, sep), 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
  let out = decipher.update(stored.slice(sep + 1), 'hex', 'utf8');
  out += decipher.final('utf8');
  return out;
}
/**
 * A display reference for a stored secret.
 *
 * Last-4 is the convention for API tokens and fine for them. For a PEM it captures the tail
 * of `-----END PRIVATE KEY-----`, so every record showed the same useless string — a short
 * fingerprint of the content is used instead. Never derived from ciphertext, so it stays
 * stable across rotation.
 */
export function secretReference(plaintext: string): string {
  if (/-----BEGIN /.test(plaintext)) {
    return crypto.createHash('sha256').update(plaintext).digest('hex').slice(0, 8);
}
  return plaintext.slice(-4);
}
/**
 * The hash algorithms a `secretKey` field may be stored under.
 *
 * `sha256` is the default and the right answer for a machine-generated credential: an API
 * key, an enrollment token, a gift code. Those have full entropy, so there is nothing for
 * an attacker to guess and no work factor worth paying — and being *deterministic* is the
 * whole point, because it is what lets a unique index on the hash field find the record
 * from the presented secret. That is how the builtin `ApiKey.tokenHash` has always worked
 * (`core/auth/verify.ts`).
 *
 * `bcrypt` is the right answer for a secret a human chose, where the work factor is the
 * only thing standing between a leaked table and the plaintext. It is salted, so the same
 * input hashes differently every time: a lookup by hash **cannot work**, and a unique
 * index over the field is inert — it will never collide and never reject anything.
 *
 * Picking the wrong one does not fail loudly in either direction, which is why the choice
 * is declared in the blueprint rather than inferred. See `docs/blueprints/fields.md`.
 */
export type SecretHashAlgo = 'sha256' | 'bcrypt';
/**
 * Hash a `secretKey` field value for storage.
 *
 * One implementation, called from both service templates. It used to be two: the
 * entity-service template hashed with bcrypt and the system-entity template with SHA-256,
 * so **`ownership: "system"` silently chose the algorithm** — the same field declaration
 * produced a lookupable digest on one entity and a salted one on another. Two apps in the
 * fleet landed on opposite sides of that and each built a unique index on the hash field;
 * one of those indexes can never match anything.
 */
export async function hashSecret(plaintext: string, algo: SecretHashAlgo = 'sha256'): Promise<string> {
  if (algo === 'bcrypt') {
    const bcrypt = (await import('bcryptjs')).default;
    return bcrypt.hash(plaintext, 10);
}
  return crypto.createHash('sha256').update(plaintext).digest('hex');
}
/**
 * Verify a presented secret against a stored `secretKey` digest.
 *
 * The SHA-256 branch compares with `timingSafeEqual` rather than `===`. Both operands are
 * fixed-length hex digests of the same algorithm, so the length check cannot leak anything
 * an attacker does not already know, and a short-circuiting string compare on a credential
 * check is the kind of thing that is only ever cheap to avoid.
 *
 * For `sha256` you will usually not call this at all: hash the presented secret yourself
 * and query the indexed hash field, which is the point of a deterministic digest. This
 * exists for the case where you already hold the record.
 */
export async function verifySecret(
  plaintext: string,
    stored: string,
    algo: SecretHashAlgo = 'sha256'
): Promise<boolean> {
  if (!plaintext || !stored) return false;
  if (algo === 'bcrypt') {
    const bcrypt = (await import('bcryptjs')).default;
    try {
      return await bcrypt.compare(plaintext, stored);
} catch {
      return false;
}
}
  const a = Buffer.from(crypto.createHash('sha256').update(plaintext).digest('hex'), 'utf8');
  const b = Buffer.from(stored, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
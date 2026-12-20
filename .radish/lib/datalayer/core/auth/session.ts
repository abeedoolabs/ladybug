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
 * Signed Session Tokens
 *
 * HMAC-signed session cookies that prevent session forgery.
 * The cookie value is: userId.timestamp.signature
 *
 * - userId: the MongoDB ObjectId of the user
 * - timestamp: when the session was created (epoch seconds)
 * - signature: HMAC-SHA256(userId.timestamp, SESSION_SECRET)
 *
 * This replaces the old pattern of storing raw userId in the cookie,
 * which allowed anyone who knew a userId to forge a session.
 *
 * Uses SESSION_SECRET env var if set (dedicated signing key).
 * Falls back to RADISH_ENCRYPTION_KEY (already deployed in most apps).
 */
import { createHmac, randomBytes } from 'crypto';
const SEPARATOR = '.';
/** Known placeholder values that must never be used for signing. */
const PLACEHOLDER_SECRETS = new Set([
  'dev-secret-change-in-production',
  'change-this-to-a-secure-random-string',
  'your-32-byte-secret-key-here',
  'your-32-byte-secret-key-here!!!',
  'change-me',
  'secret',
  'password',
]);
function getSecret(): string {
  const secret = process.env.SESSION_SECRET || process.env.RADISH_ENCRYPTION_KEY;
  if (!secret) {
    throw new Error(
      'SESSION_SECRET (or RADISH_ENCRYPTION_KEY) environment variable is required for session signing. ' +
      'Generate one with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"'
    );
}
  if (PLACEHOLDER_SECRETS.has(secret)) {
    throw new Error(
      `SESSION_SECRET is set to a known placeholder ("${secret}"). ` +
      'This value is public and must not be used for signing. ' +
      'Generate a real secret: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"'
    );
}
  return secret;
}
function sign(payload: string): string {
  return createHmac('sha256', getSecret()).update(payload).digest('hex');
}
/**
 * Create a signed session token from a userId.
 *
 * @param userId - MongoDB ObjectId string
 * @returns Signed token: userId.timestamp.signature
 *
 * @example
 *   import { signSession } from '@core/auth/session';
 *   cookies.set(COOKIE, signSession(user.id), { ... });
 */
export function signSession(userId: string): string {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const payload = `${userId}${SEPARATOR}${timestamp}`;
  const sig = sign(payload);
  return `${payload}${SEPARATOR}${sig}`;
}
/**
 * Verify a signed session token and extract the userId.
 * Returns null if the token is invalid, tampered, or missing.
 *
 * @param token - Cookie value (signed token)
 * @returns userId string, or null if invalid
 *
 * @example
 *   import { verifySession } from '@core/auth/session';
 *   const userId = verifySession(cookies.get(COOKIE));
 *   if (!userId) return null; // invalid session
 */
export function verifySession(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split(SEPARATOR);
  if (parts.length === 3) {
    // Signed token: userId.timestamp.signature
    const [userId, timestamp, sig] = parts;
    const payload = `${userId}${SEPARATOR}${timestamp}`;
    const expected = sign(payload);
    // Constant-time comparison to prevent timing attacks
    if (sig.length !== expected.length) return null;
    let mismatch = 0;
    for (let i = 0; i < sig.length; i++) {
      mismatch |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
}
    if (mismatch !== 0) return null;
    return userId;
}
  // Reject unsigned tokens — no backward compatibility with raw ObjectId cookies.
  // All users must re-authenticate after this security update.
  return null;
}
/**
 * Generate a random session secret.
 * Use this to create a SESSION_SECRET for .env.
 */
export function generateSessionSecret(): string {
  return randomBytes(32).toString('hex');
}
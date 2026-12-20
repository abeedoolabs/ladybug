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

// packages/server/auth/verify.ts
import crypto from 'crypto';
import type { Principal, UserPrincipal, ApiPrincipal } from './types';
// Dynamic imports to handle cases where models might not exist yet
let UserModel: any;
let ApiKeyModel: any;
async function getUserModel() {
  if (!UserModel) {
    try {
      const module = await import('../models/user.model');
      UserModel = module.UserModel;
} catch {
      // User model not available
      return null;
}
}
  return UserModel;
}
async function getApiKeyModel() {
  if (!ApiKeyModel) {
    try {
      const module = await import('../models/apikey.model');
      ApiKeyModel = module.ApiKeyModel;
} catch {
      // ApiKey model not available - this is optional
      return null;
}
}
  return ApiKeyModel;
}
const OID = /^[a-f0-9]{24}$/i;
function sha256Hex(s: string) {
  return crypto.createHash('sha256').update(s).digest('hex');
}
/**
 * Verify a user session from cookies.
 * Cookie contains a signed token: userId.timestamp.hmacSignature
 * Prevents session forgery — knowing a userId is not enough to authenticate.
 */
/** Name of the session cookie. Single source of truth for reads and deletes. */
export function sessionCookieName(): string {
  return process.env.AUTH_USER_COOKIE || 'ladybug_uid';
}
/**
 * Remove the session cookie, with the attributes it was set with.
 *
 * Exported so callers cannot get the name or the path wrong: a delete whose
 * attributes do not match the original leaves the cookie in place.
 */
export function clearSessionCookie(cookies: { delete: (name: string, opts: { path: string }) => void }): void {
  cookies.delete(sessionCookieName(), { path: '/' });
}
/**
 * Roles the caller holds **right now, here**.
 *
 * `User.roles` may be either shape:
 *
 *   ["ADMIN"]                              global — these roles in EVERY tenant
 *   { global: ["USER"], "<id>": ["ORG_ADMIN"] }   per tenant, with an optional global bucket
 *
 * A flat array keeps exactly its historical meaning, so an app that has not opted in
 * needs no migration and behaves as before.
 *
 * ## Why the flattening happens here and nowhere else
 *
 * The STORED shape may be polymorphic; the PRINCIPAL must not be. Roughly forty call
 * sites across the generated code do `roles.includes(...)`, plus whatever each app
 * writes, and handing any of them an object throws. Resolving at the edge means not one
 * of them learns that roles became conditional.
 *
 * ## Why `global` is safe as a key
 *
 * Tenant keys are ObjectId strings — 24 hex characters — so a key named `global` cannot
 * collide with one. It is spelled in English rather than as `*` deliberately: a sentinel
 * that looks like an id ends up in `{ tenantId: value }` somewhere and matches nothing,
 * which reads as an empty result rather than a misconfiguration.
 *
 * ## No active tenant
 *
 * Under the object shape, only the global bucket applies. That is fail-closed: a request
 * that has not said which tenant it is acting in does not get tenant authority. Under the
 * flat shape nothing changes, because a flat array is global by definition.
 */
export const GLOBAL_ROLE_KEY = 'global';
export function resolveRoles(raw: unknown, activeTenant?: string): string[] {
  if (Array.isArray(raw)) return raw.filter((r) => typeof r === 'string');
  if (!raw || typeof raw !== 'object') return [];
  const map = raw as Record<string, unknown>;
  const pick = (k: string) => {
    const v = map[k];
    return Array.isArray(v) ? v.filter((r) => typeof r === 'string') : [];
};
  const out = pick(GLOBAL_ROLE_KEY);
  if (activeTenant) out.push(...pick(activeTenant));
  return Array.from(new Set(out));
}
/** The tenants a role map mentions, excluding the global bucket. */
export function tenantsFromRoleMap(raw: unknown): string[] | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  return Object.keys(raw as Record<string, unknown>).filter((k) => k !== GLOBAL_ROLE_KEY);
}
/**
 * The caller's tenants, read off the already-loaded user document.
 *
 * Replaced by the generator with the blueprint's membership field when a tenancy boundary
 * is declared. Returns undefined otherwise, so a non-tenanted app carries no field and
 * every partition check is a no-op.
 */
function tenantsOf(user: any): string[] | undefined {
  // Org is the tenancy boundary; User.orgIds is the membership.
  const raw = user?.["orgIds"];
  if (raw == null) return [];
  return (Array.isArray(raw) ? raw : [raw]).map(String).filter(Boolean);
}
/**
 * @param activeTenant The tenant this request is acting in, resolved by the app in
 *   hooks.server.ts (subdomain, path segment, session claim — the generator cannot know
 *   which). Only consulted when `User.roles` is keyed by tenant; a flat array is global
 *   and ignores it.
 */
export async function verifySessionCookie(
  event: { cookies: { get: (k: string) => string | undefined } },
    activeTenant?: string
): Promise<UserPrincipal | null> {
  const cookieName = process.env.AUTH_USER_COOKIE || 'ladybug_uid';
  const token = event.cookies.get(cookieName);
  if (!token) return null;
  // Verify signature and extract userId
  const { verifySession } = await import('./session');
  const uid = verifySession(token);
  if (!uid) return null;
  const UserModelClass = await getUserModel();
  if (!UserModelClass) return null;
  try {
    const user = await UserModelClass.findById(uid).lean().exec();
    if (!user) return null;
    const rawRoles = (user as any).roles;
    const roles = resolveRoles(rawRoles, activeTenant);
    // The same resolver with no active tenant, which is exactly the `global` bucket. Not
    // a second rule — asking the one rule a narrower question, so the two cannot drift.
    const globalRoles = resolveRoles(rawRoles, undefined);
    // Membership from the role map when the app uses it, because then being in the map IS
    // the membership — one fact, so rank and membership cannot drift apart. That drift is
    // the bug this shape exists to remove: `User.roles` and `User.<tenant>Ids` were two
    // arrays with nothing relating them, so a role granted for one tenant applied in all.
    const tenants = tenantsFromRoleMap(rawRoles) ?? tenantsOf(user);
    return { type: 'user', id: String(user._id), roles, globalRoles, tenants, tenantId: activeTenant };
} catch {
    return null;
}
}
/**
 * Verify an API bearer token.
 * - Parse "Authorization: Bearer <token>"
 * - Hash with SHA-256 and look up ApiKey.tokenHash
 * - Enforce revoked/expired flags
 * - If linked to a user, merge that user's roles
 */
export async function verifyBearer(authHeader: string | null | undefined): Promise<ApiPrincipal | null> {
  if (!authHeader) return null;
  const m = /^Bearer\s+(.+)$/.exec(authHeader);
  if (!m) return null;
  const token = m[1].trim();
  if (!token) return null;
  const ApiKeyModelClass = await getApiKeyModel();
  if (!ApiKeyModelClass) return null;
  const hash = sha256Hex(token);
  const now = new Date();
  try {
    const key = await ApiKeyModelClass.findOne({
      tokenHash: hash,
    revoked: { $ne: true },
      $or: [{ expiresAt: { $exists: false } }, { expiresAt: { $gt: now } }]
}).lean().exec();
    if (!key) return null;
    // A key acts in the tenant it was issued for. Unlike a browser request there is no
    // resolver to write — the tenant is a property of the key, which is why this path can
    // be correct on its own. `allTenants` is the declared, greppable span; neither field
    // means the legacy behaviour below, the holder's whole set.
    const keyTenant: string | undefined =
      (key as any).tenantId ? String((key as any).tenantId) : undefined;
    const keySpans: boolean = (key as any).allTenants === true;
    let roles: string[] = ['API'];
    // 'API' is not global authority, so the floor is empty rather than ['API']: a key with
    // no linked user administers no platform.
    let globalRoles: string[] = [];
    let tenants: string[] | undefined;
    if (key.userId && OID.test(String(key.userId))) {
      const UserModelClass = await getUserModel();
      if (UserModelClass) {
        try {
          const user = await UserModelClass.findById(key.userId).lean().exec();
          if (user) {
            // Resolved FOR THE KEY'S TENANT, so a key cannot carry authority its holder
            // does not have there. A holder demoted in that tenant weakens every key they
            // issued for it, at the next request rather than at the next rotation.
            roles = Array.from(new Set([...resolveRoles((user as any).roles, keyTenant), 'API']));
            // The holder's GLOBAL bucket, for the operations that are not tenant-scoped at
            // all — see UserPrincipal.globalRoles. A key issued for one tenant must not
            // confer platform authority just because its holder administers that tenant.
            globalRoles = resolveRoles((user as any).roles, undefined);
            // Same document, already loaded — carry the tenant set so an API caller is
            // partitioned exactly like the user it acts for.
            tenants = tenantsFromRoleMap((user as any).roles) ?? tenantsOf(user);
            // A key outliving its holder's membership would be a way to keep authority
            // you no longer have. Checked at USE time, not only when the key was issued.
            if (keyTenant && Array.isArray(tenants) && !tenants.includes(keyTenant)) {
              return null;
}
}
} catch {
          // User lookup failed, just use API role
}
}
}
    const scopes: string[] = Array.isArray((key as any).scopes) ? (key as any).scopes : [];
    const permissions: string[] = Array.isArray((key as any).permissions) ? (key as any).permissions : [];
    return {
      type: 'api', id: String(key._id),
    userId: key.userId ? String(key.userId) : undefined,
    roles, globalRoles, scopes, permissions, tenants,
    tenantId: keyTenant,
      ...(keySpans ? { allTenants: true } : {})
};
} catch {
    return null;
}
}
// NOTE: isDevBypassEnabled() and verifyDev() were removed in v0.13.1.
// They auto-authenticated as ADMIN whenever NODE_ENV !== 'production' — including
// on any host where NODE_ENV was simply unset. The setup wizard creates a real admin
// account, so there is no longer a reason for an auth bypass to exist at all.
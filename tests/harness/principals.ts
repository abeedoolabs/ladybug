/**
 * Principals for the behavioural suites.
 *
 * Built by hand on purpose. The alternative is to drive a real request through the auth
 * stack, which means sessions, cookies and a password hash, and which would make every
 * access-control test depend on the layer it is not testing.
 *
 * `tenants` is mandatory, and that is a generated-code decision worth knowing:
 * `tenantSet()` THROWS when a principal carries no `tenants` field rather than returning
 * `[]`, because "has not been through verify.ts" and "belongs to no tenant" used to deny
 * identically — safe and undiagnosable. So this helper cannot default it, and a suite that
 * forgets it gets a sentence telling it what to do instead of an empty result set.
 */
import type { ServiceAuth } from '@core/auth/guard';

export interface PrincipalOptions {
  userId?: string;
  /** Membership. `[]` is a real answer: belongs to nowhere. */
  tenants: string[];
  /** The ACTIVE tenant — narrows within membership, never widens it. */
  tenantId?: string;
  roles?: string[];
  permissions?: string[];
}

export function user({
  userId = 'u1',
  tenants,
  tenantId,
  roles = ['USER'],
  permissions = []
}: PrincipalOptions): ServiceAuth {
  if (!Array.isArray(tenants)) {
    throw new Error('tests: user({ tenants }) is required — see the note in principals.ts');
  }
  return {
    principalType: 'user',
    userId,
    ownerId: userId,
    roles,
    scopes: [],
    permissions,
    tenantId,
    principal: { id: userId, tenants }
  } as unknown as ServiceAuth;
}

/** A platform operator. ADMIN spans every tenant by design. */
export const admin = (o: Partial<PrincipalOptions> = {}): ServiceAuth =>
  user({ roles: ['ADMIN'], tenants: [], ...o });

/** Somebody holding exactly one role, and nothing else. The shape most tests want. */
export const withRole = (role: string, o: Partial<PrincipalOptions> = {}): ServiceAuth =>
  user({ userId: `u-${role.toLowerCase()}`, roles: [role], tenants: [], ...o });

/** Nobody. Denied, legitimately. */
export const anonymous = (): ServiceAuth =>
  ({ principalType: 'anonymous', roles: [], scopes: [], permissions: [] }) as unknown as ServiceAuth;

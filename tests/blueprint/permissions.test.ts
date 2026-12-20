/**
 * Does this app's roles blueprint actually do anything?
 *
 * Radish generates four layers of access control, a wildcard permission matcher and
 * field-conditional permissions, and until this suite existed none of it had ever been run
 * against the roles of the app it was generated for. When that check was finally made
 * across the 15-project corpus, every single project failed it, and radish-commerce failed
 * it for 158 of the 220 permissions its roles grant.
 *
 * Two independent questions, and a permission can pass either and fail the other:
 *
 *   GRANTABLE  A permission the registry does not know can only ever enter through the
 *              roles blueprint. `seedRoles()` writes through the model precisely because
 *              `RoleService` refuses such a key, so it cannot be added to a role from the
 *              admin panel or the API — `exists()` raises `Invalid permissions: …`. An
 *              existing role keeps it across edits (the editor renders it, and `update()`
 *              validates only what is being added), but the blueprint is the single door
 *              it can come in by. That is survivable; it is listed because a permission
 *              outside the registry is almost always a typo or a scope mistake, and the
 *              EFFECTIVE check below is what tells you which.
 *
 *   EFFECTIVE  A permission only confers something if some generated code asks a question
 *              it answers. `matches()` does NOT treat a scopeless grant as covering a
 *              scoped question, so `application:view` answers neither
 *              `application:view:all` nor `application:view:own` — the two questions the
 *              generated service actually asks. The grant is spelled correctly, seeds
 *              correctly, reads as capable, and grants nothing. Reads come back empty
 *              rather than forbidden, because callers tend to `.catch(() => ({ items: [] }))`.
 */
import { describe, expect, it } from 'vitest';
import { PermissionRegistry } from '@core/auth/permissions';
import { grantedPermissions, questionSuffixes, questionsAsked } from '../harness/blueprint';

const granted = grantedPermissions();
const describeGrant = (p: string) => `${p} (granted to ${granted.get(p)!.join(', ')})`;

describe('the roles blueprint', () => {
  it('grants at least one permission, or this suite is vacuous', () => {
    expect(granted.size, 'no role grants any permission — nothing below asserts anything')
      .toBeGreaterThan(0);
  });

  it('grants only permissions the registry knows', () => {
    const registered = PermissionRegistry.getKeys();
    const folded = new Map(registered.map((k) => [k.toLowerCase(), k]));

    const caseOnly: string[] = [];
    const unregistered: string[] = [];

    for (const permission of granted.keys()) {
      if (PermissionRegistry.exists(permission)) continue;
      // `matches()` folds case deliberately — multi-word entity names (dnsProvider vs
      // dnsprovider) otherwise conferred nothing. `exists()` never got the same fix, so
      // these differ only in case and are a one-line bug in the registry, not a blueprint
      // mistake.
      (folded.has(permission.toLowerCase()) ? caseOnly : unregistered)
        .push(describeGrant(permission));
    }

    // The offenders go in the MESSAGE, not only in the compared value. Vitest truncates a
    // diff to `{ differsOnlyInCase: [], …(1) }`, which tells you a list is non-empty and
    // not one thing that is in it — so the first run of this suite explained the mechanism
    // perfectly and named none of the permissions.
    const unholdable = [...caseOnly, ...unregistered];
    expect(
      unholdable,
      [
        `${unholdable.length} of ${granted.size} granted permissions are not in the registry.`,
        '',
        'These can only enter through the roles blueprint. seedRoles() writes through the',
        'model, so the Sync button plants them; RoleService refuses them, so nobody can',
        'add one to a role from the admin panel or the API. A role that already holds one',
        'keeps it across edits.',
        '',
        'Not fatal on its own — but a key outside the registry is usually a typo or a',
        'scope mistake, and if it is, the next assertion will also name it.',
        '',
        caseOnly.length
          ? `DIFFERS ONLY IN CASE (${caseOnly.length}) — exists() is case-sensitive, matches() is not:\n` +
            caseOnly.map((p) => `  ${p}`).join('\n')
          : '',
        unregistered.length
          ? `NOT REGISTERED (${unregistered.length}):\n` +
            unregistered.map((p) => `  ${p}`).join('\n')
          : ''
      ].filter(Boolean).join('\n')
    ).toEqual([]);
  });

  it('grants only permissions some generated code consults', () => {
    const questions = [...questionsAsked()];
    expect(questions.length, 'no permission questions found in the generated tree')
      .toBeGreaterThan(0);

    const inert = [...granted.keys()]
      .filter((permission) => !questions.some((q) => PermissionRegistry.matches(q, [permission])))
      .map(describeGrant);

    expect(
      inert,
      [
        `${inert.length} of ${granted.size} granted permissions answer no question this app`,
        'asks, so holding one confers nothing — silently, as empty results rather than as a',
        '403, because callers tend to .catch(() => ({ items: [] })).',
        '',
        ...inert.map((p) => `  ${p}`),
        '',
        'The questions the generated services ask, and the only ones worth granting:',
        ...questionSuffixes().map((suffix) => `  <entity>:${suffix}`),
        '',
        'Nearly every miss is a scope: `view` where `view:all` or `view:own` is asked,',
        '`create:own` where `create` takes no scope, or `:scoped`, which is not a',
        'permission at all — scope is resolved from configuration, not from a grant.',
        '`read` and `update` are the two synonyms that catch people: this app asks `view`',
        'and `edit`.'
      ].join('\n')
    ).toEqual([]);
  });

  it('spells every permission the way the registry can parse', () => {
    const malformed = [...granted.keys()]
      .filter((p) => !PermissionRegistry.validatePermissionKey(p).valid)
      .map((p) => `${describeGrant(p)} — ${PermissionRegistry.validatePermissionKey(p).error}`);

    expect(malformed, 'permission keys are entity:action[:scope] or entity:action:field:value[:scope]')
      .toEqual([]);
  });
});

describe('the permission registry', () => {
  it('answers exists() and matches() with the same case sensitivity', () => {
    // The two halves of one question, and they disagree today. `matches()` carries a
    // comment explaining that case cost certhub 18 permissions across three roles;
    // `exists()` is still `permissions.has(key)`. Any key that differs only in case is
    // simultaneously held and unsaveable.
    const divergent = PermissionRegistry.getKeys()
      .filter((key) => key !== key.toLowerCase())
      .filter((key) => PermissionRegistry.matches(key.toLowerCase(), [key])
        && !PermissionRegistry.exists(key.toLowerCase()));

    expect(divergent, 'matches() folds case and exists() does not — the same key is both held and unsaveable')
      .toEqual([]);
  });

  it('registers system:admin, which every layer treats as a bypass', () => {
    expect(PermissionRegistry.exists('system:admin')).toBe(true);
    expect(PermissionRegistry.matches('anything:at:all', ['system:admin'])).toBe(true);
  });
});

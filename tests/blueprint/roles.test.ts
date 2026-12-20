/**
 * Can a role survive being edited?
 *
 * A role's permissions arrive from the roles blueprint through `seedRoles()`, which writes
 * through the model precisely because `RoleService` refuses keys the permission registry
 * does not list. So "held but not registered" is a NORMAL state for a blueprint-declared
 * role — and it used to make that role impossible to edit without destroying it:
 *
 *   The admin Roles editor rendered its checkboxes from `PermissionRegistry.getAll()`
 *   alone, so such a permission had no checkbox. `updateRole` posts what was checked and
 *   `update()` replaced the array with it, so renaming a role's label silently emptied its
 *   permissions. Measured on a role seeded from its own blueprint: four in, zero out, and
 *   the page reported success. The card beside it rendered the four it had just dropped.
 *
 * Both halves of the fix are asserted here, because either alone is wrong: the editor must
 * be able to REPRESENT what the role holds, and the service must validate what is being
 * ADDED rather than the whole array. With only the first, saving raises `Invalid
 * permissions` and the rename is blocked instead; with only the second, the form still has
 * no checkbox to post.
 *
 * `RETIRED` below stands for any key the registry does not list — a blueprint verb, or an
 * entity that has since been removed from the types blueprint. Fabricated on purpose so
 * this holds whatever your roles blueprint happens to say.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { RoleService } from '@generated/datalayer/services';
import { PermissionRegistry } from '@core/auth/permissions';
import { user } from '../harness/principals';
import * as store from '../harness/store';

const RETIRED = 'zzretired:view:all';
const operator = () =>
  user({ userId: 'ops-1', roles: ['ADMIN'], tenants: [], permissions: ['system:admin'] });

async function seedRoleHolding(permissions: string[]) {
  const { RoleModel } = await import('@core/models/role.model');
  await RoleModel.deleteOne({ key: 'TESTEDITABLE' });
  const role: any = await RoleModel.create({
    key: 'TESTEDITABLE', label: 'Editable', description: 'fixture', isSystem: false, permissions
  });
  return String(role._id);
}

async function heldBy(id: string): Promise<string[]> {
  const { RoleModel } = await import('@core/models/role.model');
  const role: any = await RoleModel.findById(id).lean();
  return role?.permissions ?? [];
}

beforeAll(async () => { await store.connect(); });
beforeEach(async () => { await store.clear(); });
afterAll(async () => { await store.teardown(); });

describe('editing a role', () => {
  it('is a precondition of this suite that RETIRED is not registered', () => {
    expect(PermissionRegistry.exists(RETIRED), `${RETIRED} is registered — pick another fixture key`)
      .toBe(false);
  });

  it('keeps a permission the registry does not list when something else is edited', async () => {
    const id = await seedRoleHolding(['user:view:all', RETIRED]);
    await new RoleService(operator()).update(id, {
      label: 'Renamed',
      permissions: ['user:view:all', RETIRED]
    });
    expect(
      await heldBy(id),
      'renaming a role destroyed the permissions it was holding'
    ).toEqual(['user:view:all', RETIRED]);
  });

  it('still refuses a permission that is merely invented', async () => {
    // The guarantee the whole-array check was there for, and it has to survive the fix:
    // you may preserve what the blueprint gave the role, not introduce anything.
    const id = await seedRoleHolding(['user:view:all']);
    await expect(
      new RoleService(operator()).update(id, { permissions: ['user:view:all', 'nonsense:fabricated'] })
    ).rejects.toThrow(/Invalid permissions/);
  });

  it('still removes a permission that is left out', async () => {
    // Unchecking has to keep working: the fix must not silently re-add held keys, which
    // is why it belongs in the editor's option list rather than in the action.
    const id = await seedRoleHolding(['user:view:all', RETIRED]);
    await new RoleService(operator()).update(id, { permissions: ['user:view:all'] });
    expect(await heldBy(id)).toEqual(['user:view:all']);
  });
});

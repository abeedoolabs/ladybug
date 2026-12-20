import type { PageServerLoad, Actions } from './$types';
import { fromLocals } from '@core/auth/guard';
import { isPlatformAdmin } from '@core/auth/route-guards';
import { fail } from '@sveltejs/kit';
import { RoleService } from '@generated/datalayer/services';
import { PermissionRegistry } from '@core/auth/permissions';
import { compareRolesWithBlueprint, seedRoles } from '@core/seeds/roles.seed';

export const load: PageServerLoad = async ({ locals }) => {
  try {
    const auth = fromLocals(locals);
    const result = await new RoleService(auth).list({});
    const permissions = PermissionRegistry.getAll();
    // How the stored roles differ from the roles blueprint. A failure here only
    // hides the sync panel; it must not take the roles list down with it.
    const blueprint = await compareRolesWithBlueprint().catch((err) => {
      console.error('Failed to compare roles with the blueprint:', err);
      return null;
    });

    return {
      roles: result.items,
      permissions,
      blueprint
    };
  } catch (err: any) {
    console.error('Failed to load roles:', err);
    return {
      roles: [],
      permissions: [],
      blueprint: null
    };
  }
};

export const actions: Actions = {
  createRole: async ({ request, locals }) => {
    const auth = fromLocals(locals);
    const formData = await request.formData();
    const label = formData.get('label') as string;
    const key = formData.get('key') as string;
    const description = formData.get('description') as string;
    const permissions = formData.getAll('permissions') as string[];

    if (!key || !label) {
      return fail(400, { error: 'Key and label are required.' });
    }

    try {
      await new RoleService(auth).create({ key, label, description, permissions, isSystem: false });
      return { success: true, message: 'Role created' };
    } catch (err: any) {
      return fail(400, { error: err.message || 'Failed to create role.' });
    }
  },

  updateRole: async ({ request, locals }) => {
    const auth = fromLocals(locals);
    const formData = await request.formData();
    const roleId = formData.get('roleId') as string;
    const label = formData.get('label') as string;
    const description = formData.get('description') as string;
    const permissions = formData.getAll('permissions') as string[];

    if (!roleId) {
      return fail(400, { error: 'Role ID is required.' });
    }

    try {
      await new RoleService(auth).update(roleId, { label, description, permissions });
      return { success: true, message: 'Role updated' };
    } catch (err: any) {
      return fail(400, { error: err.message || 'Failed to update role.' });
    }
  },

  /**
   * Bring the stored roles back in line with the roles blueprint.
   *
   * seedRoles() writes through the model, not RoleService — the blueprint must be
   * able to set permissions the PermissionRegistry does not list and to change
   * system roles, both of which RoleService refuses. So the admin check is made
   * here: a form action does not run the layout's load, and nothing downstream
   * checks it.
   */
  syncRoles: async ({ locals }) => {
    // Platform-wide, and this one is not a judgement call: `Role` is in NEVER_PARTITIONED,
    // so a role's permission list applies in every tenant. An admin of one organisation
    // re-seeding roles changes what every other organisation's members may do. The
    // predicate rather than the guard because this returns fail() so the form re-renders.
    if (!isPlatformAdmin(locals)) {
      return fail(403, { error: 'Administrator access required for the whole platform.' });
    }

    try {
      const { created, updated, unchanged } = await seedRoles();
      const parts = [
        created.length && `created ${created.join(', ')}`,
        updated.length && `updated ${updated.join(', ')}`
      ].filter(Boolean);
      return {
        success: true,
        message: parts.length ? `Roles synced: ${parts.join('; ')}` : `All ${unchanged.length} roles already match the blueprint`
      };
    } catch (err: any) {
      return fail(500, { error: err.message || 'Failed to sync roles.' });
    }
  },

  deleteRole: async ({ request, locals }) => {
    const auth = fromLocals(locals);
    const formData = await request.formData();
    const roleId = formData.get('roleId') as string;

    if (!roleId) {
      return fail(400, { error: 'Role ID is required.' });
    }

    try {
      await new RoleService(auth).remove(roleId);
      return { success: true, message: 'Role deleted' };
    } catch (err: any) {
      return fail(400, { error: err.message || 'Failed to delete role.' });
    }
  }
};

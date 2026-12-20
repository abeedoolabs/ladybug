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

import { RoleModel } from '../models/role.model';
import { PermissionRegistry } from '../auth/permissions';
/**
 * The roles in the roles blueprint, as of the last generation.
 *
 * Exported so an app can compare the database against them and sync without a
 * direct database connection — the admin Roles page does both. `radish-cli seed
 * --sync-roles` writes the same thing from outside, but a deployed install does
 * not expose its database.
 */
export type BlueprintRole = {
  key: string;
  label: string;
  description?: string;
  permissions: string[];
  isSystem: boolean;
};
export const BLUEPRINT_ROLES: BlueprintRole[] = [
  {
    "key": "ADMIN",
    "label": "Platform administrator",
    "description": "Operates the install: global settings, organisations, users. Holds system:admin.",
    "permissions": [],
    "isSystem": true
},
  {
    "key": "ORG_ADMIN",
    "label": "Organisation admin",
    "description": "Everything inside their organisation, including backends, tracker tokens and notification channels",
    "permissions": [
      "project:create",
      "project:view:all",
      "project:edit:all",
      "backend:create",
      "backend:view:all",
      "backend:edit:all",
      "channel:create",
      "channel:view:all",
      "channel:edit:all",
      "clientkey:create",
      "clientkey:view:all",
      "clientkey:edit:all",
      "routingrule:create",
      "routingrule:view:all",
      "routingrule:edit:all",
      "delivery:view:all",
      "delivery:edit:all",
      "pendingreport:view:all"
    ],
    "isSystem": true
},
  {
    "key": "MEMBER",
    "label": "Member",
    "description": "Manages projects, client keys, routing rules and deliveries; can see backends but not set them up",
    "permissions": [
      "project:create",
      "project:view:all",
      "project:edit:all",
      "backend:view:all",
      "channel:view:all",
      "clientkey:create",
      "clientkey:view:all",
      "clientkey:edit:all",
      "routingrule:create",
      "routingrule:view:all",
      "routingrule:edit:all",
      "delivery:view:all",
      "delivery:edit:all"
    ],
    "isSystem": true
},
  {
    "key": "VIEWER",
    "label": "Viewer",
    "description": "Read-only access to their organisation",
    "permissions": [
      "project:view:all",
      "backend:view:all",
      "channel:view:all",
      "clientkey:view:all",
      "routingrule:view:all",
      "delivery:view:all"
    ],
    "isSystem": true
}
];
/**
 * ADMIN always keeps system:admin. $set writes the whole document, so without this
 * a re-seed resets ADMIN to the blueprint's (normally empty) permission list and
 * strips it — and generated guards call requirePermission(auth, 'system:admin'), so
 * that can lock the only administrator out of the admin panel. The CLI's own role
 * sync in seed.mjs makes the same guarantee; both must, or the order they ran in
 * decides whether the app works.
 */
function toWrite(role: BlueprintRole): BlueprintRole {
  return role.key === 'ADMIN' && !(role.permissions || []).includes('system:admin')
    ? { ...role, permissions: [...(role.permissions || []), 'system:admin'] }
    : role;
}
export interface RoleSyncRow {
  key: string;
  label: string;
  inDb: boolean;
  /** Permissions the blueprint grants (ADMIN includes system:admin). */
  want: string[];
  /** In the blueprint, not in the database. */
  missing: string[];
  /** In the database, not in the blueprint — a sync removes these. */
  extra: string[];
  /** The stored isSystem flag disagrees with the blueprint. */
  systemMismatch: boolean;
  /** The stored label or description disagrees with the blueprint. */
  textMismatch: boolean;
  needsSync: boolean;
}
/**
 * Compare the stored roles with the blueprint. Reads only.
 *
 * Roles in the database but not the blueprint are reported as orphaned and never
 * touched by a sync — they may be custom roles an admin created on purpose. The
 * code-managed builtins (ADMIN, USER, API) are not orphans and are left out.
 */
export async function compareRolesWithBlueprint(): Promise<{ rows: RoleSyncRow[]; orphaned: { key: string; label?: string }[] }> {
  const stored = (await RoleModel.find({}).lean().exec()) as any[];
  const rows = BLUEPRINT_ROLES.map((bp) => {
    const role = toWrite(bp);
    const db = stored.find((d) => d.key === role.key);
    const have: string[] = db?.permissions || [];
    const missing = role.permissions.filter((p) => !have.includes(p));
    const extra = have.filter((p) => !role.permissions.includes(p));
    const systemMismatch = !!db && !!db.isSystem !== !!role.isSystem;
    const textMismatch = !!db && (db.label !== role.label || (db.description || '') !== (role.description || ''));
    return {
      key: role.key,
    label: role.label,
    inDb: !!db,
    want: role.permissions,
    missing,
    extra,
    systemMismatch,
    textMismatch,
    needsSync: !db || missing.length > 0 || extra.length > 0 || systemMismatch || textMismatch
};
});
  const known = new Set([...BLUEPRINT_ROLES.map((r) => r.key), 'ADMIN', 'USER', 'API']);
  const orphaned = stored.filter((d) => !known.has(d.key)).map((d) => ({ key: d.key, label: d.label }));
  return { rows, orphaned };
}
/**
 * Write every blueprint role to the database — create it, or replace its label,
 * description, permissions and isSystem with the blueprint's.
 *
 * Goes through RoleModel, not RoleService, on purpose: RoleService rejects
 * permissions the PermissionRegistry does not list and refuses to modify system
 * roles, and the blueprint is the authority on both. Callers must check the
 * caller is an administrator first.
 */
export async function seedRoles(): Promise<{ created: string[]; updated: string[]; unchanged: string[] }> {
  console.log('🌱 Seeding roles with code-defined permissions...');
  const before = new Map((await compareRolesWithBlueprint()).rows.map((r) => [r.key, r]));
  const result = { created: [] as string[], updated: [] as string[], unchanged: [] as string[] };
  for (const bp of BLUEPRINT_ROLES) {
    const role = toWrite(bp);
    // Validate permissions for custom roles only (builtin roles are resolved in code)
    if (!role.isSystem && role.permissions.length > 0) {
      const invalidPermissions = role.permissions.filter(p => !PermissionRegistry.exists(p));
      if (invalidPermissions.length > 0) {
        console.warn(`Role ${role.key} has invalid permissions: ${invalidPermissions.join(', ')}`);
}
}
    // Each role carries its own isSystem flag — custom roles from the blueprint are
    // isSystem: false. Forcing true here silently promoted every custom role to a
    // system role, contradicting the branch above that treats them differently.
    await RoleModel.findOneAndUpdate(
      { key: role.key },
      { $set: role },
      { upsert: true, new: true }
    );
    const was = before.get(role.key);
    if (!was?.inDb) result.created.push(role.key);
    else if (was.needsSync) result.updated.push(role.key);
    else result.unchanged.push(role.key);
}
  const allPermissions = PermissionRegistry.getAll();
  console.log(`✅ Seeded ${BLUEPRINT_ROLES.length} roles with ${allPermissions.length} code-defined permissions`);
  return result;
}
// Auto-run if called directly.
// The datalayer package is "type": "module", where `require` is undefined, so the
// previous `require.main === module` guard threw a ReferenceError on import and made
// this file unusable as a module. This is the ESM equivalent.
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  import('../db/mongoose').then(() => {
    seedRoles().then(() => {
      console.log('🎉 Role seeding complete!');
      process.exit(0);
}).catch(console.error);
});
}
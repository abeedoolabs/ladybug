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
 * Application Bootstrap
 *
 * Ensures builtin roles and permissions exist on startup.
 * Idempotent — safe to call on every app start. Uses upsert
 * so existing roles keep their permissions and missing ones
 * get created with defaults.
 *
 * Called automatically after MongoDB connects. Also called
 * during setup wizard for redundancy.
 */
import mongoose from 'mongoose';
const { connection } = mongoose;
/** Builtin roles that must exist for the app to function */
const BUILTIN_ROLES: Array<{
  key: string;
  label: string;
  description: string;
  isSystem: boolean;
  permissions: string[];
}> = [
  {
    key: 'ADMIN',
    label: 'Administrator',
    description: 'Full system access',
    isSystem: true,
    permissions: ['system:admin']
},
  {
    key: 'USER',
    label: 'Standard User',
    description: 'Can manage own content and view shared content',
    isSystem: true,
    permissions: []
},
  {
    key: 'API',
    label: 'API Access',
    description: 'Programmatic access via API keys',
    isSystem: true,
    permissions: []
},
  {
    key: 'ANONYMOUS',
    label: 'Anonymous',
    description: 'Unauthenticated access — add permissions to make entities public',
    isSystem: true,
    permissions: []
}
];
declare global {
  // Survives Vite HMR — prevents duplicate bootstrap on hot reload
  // eslint-disable-next-line no-var
  var __bootstrapped: boolean | undefined;
}
/**
 * Ensure all builtin roles exist in the database.
 * Uses updateOne with upsert — creates if missing, no-op if exists.
 * Only runs once per app lifecycle (guarded by globalThis flag).
 */
export async function ensureBuiltinRoles(): Promise<void> {
  if (globalThis.__bootstrapped) return;
  try {
    const db = connection.db;
    if (!db) return; // not connected yet
    const roles = db.collection('roles');
    for (const role of BUILTIN_ROLES) {
      await roles.updateOne(
        { key: role.key },
        {
          $setOnInsert: {
            key: role.key,
    label: role.label,
    description: role.description,
    isSystem: role.isSystem,
    permissions: role.permissions,
    createdAt: new Date(),
    updatedAt: new Date()
}
},
        { upsert: true }
      );
}
    globalThis.__bootstrapped = true;
} catch (err) {
    // Non-critical — app can still function, roles may be created by setup wizard
    console.warn('[bootstrap] Failed to ensure builtin roles:', (err as Error).message);
}
}
/**
 * Run all bootstrap routines.
 * Add additional bootstrap steps here as needed.
 */
export async function bootstrap(): Promise<void> {
  await ensureBuiltinRoles();
}
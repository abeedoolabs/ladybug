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
 * Ambient declarations for the optional LDAP peer dependencies.
 *
 * `ldapjs` and `ldap-authentication` are intentionally NOT installed: LDAP is opt-in, the
 * build marks them external, and `loadLdapPackage()` fails with an actionable message if an
 * app enables LDAP without adding them. Without this file every generated app carries five
 * type errors for a feature it is not using.
 *
 * It must be a standalone `.d.ts` with no imports or exports. Putting these inside
 * `ldap.ts` made them module *augmentations* — "Invalid module name in augmentation,
 * module 'ldapjs' cannot be found" — because a file with imports is itself a module and
 * can only augment what already resolves.
 *
 * Deliberately `any`: declaring real shapes here would be a second, drifting copy of
 * someone else's types. Install `@types/ldapjs` alongside the package for real ones, and
 * these declarations will be superseded.
 */
declare module 'ldapjs' {
  // `export =`, not `export default`: ldapjs is CommonJS, and the adapter reaches for
  // `ldap.createClient(...)` on the module object itself. A default export would put
  // everything behind `.default` and trade one error for another.
  const value: any;
  export = value;
}
declare module 'ldap-authentication' {
  export const authenticate: any;
}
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
 * Ambient declaration for the optional nodemailer peer dependency.
 *
 * Same arrangement as `auth/adapters/ldap-modules.d.ts`, for the same reasons. nodemailer
 * is intentionally NOT installed: an app that never sends mail should not carry a
 * transport and its dependency tree, and `loadNodemailer()` fails with an actionable
 * message if SMTP is configured without it. Without this file every generated app would
 * carry type errors for a package it is not using.
 *
 * It must be a standalone `.d.ts` with no imports or exports. Putting this inside
 * `index.ts` would make it a module *augmentation* — "Invalid module name in
 * augmentation, module 'nodemailer' cannot be found" — because a file with imports is
 * itself a module and can only augment what already resolves.
 *
 * Deliberately `any`: declaring real shapes here would be a second, drifting copy of
 * someone else's types. Install `@types/nodemailer` alongside the package for real ones,
 * and this declaration is superseded.
 */
declare module 'nodemailer' {
  const value: any;
  export = value;
}
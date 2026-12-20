/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     PasswordResetToken
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

import { PasswordResetTokenService } from "@services/passwordresettoken.service";
import { createEntityHandlers } from "./generic-handlers";
import { registerService } from "../adapters/sveltekit/route-factory";
// Register service for dynamic route creation
registerService('passwordresettoken', PasswordResetTokenService);
/**
 * PasswordResetToken handlers using generic factory
 * Eliminates code duplication while maintaining same API
 */
export function makePasswordResetTokenHandlers() {
  return createEntityHandlers(PasswordResetTokenService);
}
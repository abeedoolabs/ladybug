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

import { PasswordResetTokenService } from '../../../services/passwordresettoken.service';
import { createMetadataHandlers } from './generic-handlers';
/**
 * PasswordResetToken metadata handlers using generic factory
 * Eliminates code duplication while maintaining same API
 */
export function makePasswordResetTokenMetadataHandlers() {
  return createMetadataHandlers(PasswordResetTokenService);
}
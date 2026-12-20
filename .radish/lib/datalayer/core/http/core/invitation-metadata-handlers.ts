/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Invitation
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

import { InvitationService } from '../../../services/invitation.service';
import { createMetadataHandlers } from './generic-handlers';
/**
 * Invitation metadata handlers using generic factory
 * Eliminates code duplication while maintaining same API
 */
export function makeInvitationMetadataHandlers() {
  return createMetadataHandlers(InvitationService);
}
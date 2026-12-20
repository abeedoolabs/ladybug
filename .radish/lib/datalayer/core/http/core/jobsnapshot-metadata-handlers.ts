/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     JobSnapshot
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

import { JobSnapshotService } from '../../../services/jobsnapshot.service';
import { createMetadataHandlers } from './generic-handlers';
/**
 * JobSnapshot metadata handlers using generic factory
 * Eliminates code duplication while maintaining same API
 */
export function makeJobSnapshotMetadataHandlers() {
  return createMetadataHandlers(JobSnapshotService);
}
/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     JobExecution
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

import { JobExecutionService } from '../../../services/jobexecution.service';
import { createMetadataHandlers } from './generic-handlers';
/**
 * JobExecution metadata handlers using generic factory
 * Eliminates code duplication while maintaining same API
 */
export function makeJobExecutionMetadataHandlers() {
  return createMetadataHandlers(JobExecutionService);
}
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

import { makeGlobalMetadataHandlers } from '@core/http/core/metadata-handlers';
import { adaptHandler } from '@core/http/adapters/sveltekit';
const handlers = makeGlobalMetadataHandlers();
// GET /api/v1/schema/metadata/list - Lightweight entity list for backup/restore UIs
export const GET = adaptHandler(handlers.getEntityList);
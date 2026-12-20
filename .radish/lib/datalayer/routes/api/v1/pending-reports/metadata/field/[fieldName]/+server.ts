/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     PendingReport
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

import { makePendingReportMetadataHandlers } from '@core/http/core/pendingreport-metadata-handlers.js';
import { adaptHandler } from '@core/http/adapters/sveltekit/index.js';
const handlers = makePendingReportMetadataHandlers();
// GET /api/v1/pendingreport/metadata/field/[fieldName] - Get metadata for a specific field
export const GET = adaptHandler(handlers.getField);
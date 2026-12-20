/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     IdempotencyKey
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

import { makeIdempotencyKeyMetadataHandlers } from '@core/http/core/idempotencykey-metadata-handlers.js';
import { adaptHandler } from '@core/http/adapters/sveltekit/index.js';
const handlers = makeIdempotencyKeyMetadataHandlers();
// GET /api/v1/idempotencykey/metadata/field/[fieldName] - Get metadata for a specific field
export const GET = adaptHandler(handlers.getField);
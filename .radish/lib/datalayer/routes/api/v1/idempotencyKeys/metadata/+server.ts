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

import { createMetadataRouteHandlers } from '@core/http/adapters/sveltekit/route-factory';
import '@core/http/core/idempotencykey-handlers'; // Import to register service
// GET /api/v1/idempotencykey/metadata - Get complete metadata for this entity type
export const { GET } = createMetadataRouteHandlers('idempotencykey', ['getEntity']);
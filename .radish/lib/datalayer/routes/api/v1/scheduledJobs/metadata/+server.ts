/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     ScheduledJob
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
import '@core/http/core/scheduledjob-handlers'; // Import to register service
// GET /api/v1/scheduledjob/metadata - Get complete metadata for this entity type
export const { GET } = createMetadataRouteHandlers('scheduledjob', ['getEntity']);
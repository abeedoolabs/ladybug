/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     RoutingRule
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

import { makeRoutingRuleMetadataHandlers } from '@core/http/core/routingrule-metadata-handlers.js';
import { adaptHandler } from '@core/http/adapters/sveltekit/index.js';
const handlers = makeRoutingRuleMetadataHandlers();
// GET /api/v1/routingrule/metadata/fields - Get all field metadata for this entity
export const GET = adaptHandler(handlers.getFields);
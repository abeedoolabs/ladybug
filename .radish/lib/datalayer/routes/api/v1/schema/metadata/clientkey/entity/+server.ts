/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     ClientKey
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

import { makeClientKeyMetadataHandlers } from '@core/http/core/clientkey-metadata-handlers';
import { adaptHandler } from '@core/http/adapters/sveltekit';
const handlers = makeClientKeyMetadataHandlers();
export const GET = adaptHandler(handlers.getEntity);
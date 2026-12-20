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

import { adaptHandler } from '@core/http/adapters/sveltekit/index.js';
import { makeContentHandlers } from '@core/http/core/content-handlers.js';
const handlers = makeContentHandlers();
// GET /api/v1/content/tags - Get all unique tags
// GET /api/v1/content/tags?tags=tag1,tag2 - Get content by tags
export const GET = adaptHandler(async (ctx) => {
  const { query } = ctx;
  if (query.tags) {
    // Get content by tags
    return await handlers.getByTags(ctx);
} else {
    // Get all tags
    return await handlers.getAllTags(ctx);
}
});
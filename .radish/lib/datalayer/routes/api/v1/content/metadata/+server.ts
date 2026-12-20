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
// GET /api/v1/content/metadata - Discover which entity types extend ContentBase
export const GET = adaptHandler(async (ctx) => {
  // List of all content entity types that extend ContentBase
  const contentTypes = [
    {
      type: 'profile',
    label: "Profile",
    plural: 'profiles',
    endpoints: {
        collection: '/api/v1/profiles',
    metadata: '/api/v1/profiles/metadata'
}
}
  ];
  return {
    baseType: 'ContentBase',
    description: 'Content types that extend ContentBase and support cross-entity operations',
    contentTypes,
    contentOperations: {
      feed: '/api/v1/content',
    search: '/api/v1/content/search',
    tags: '/api/v1/content/tags',
    byStatus: '/api/v1/content/status/{status}',
    bulkStatusUpdate: '/api/v1/content/bulk/status'
  },
    apiVersion: 'v1'
};
});
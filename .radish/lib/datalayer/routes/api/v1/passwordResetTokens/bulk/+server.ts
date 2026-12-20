/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     PasswordResetToken
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

import { createRouteHandlers } from '@core/http/adapters/sveltekit/route-factory';
import '@core/http/core/passwordresettoken-handlers'; // Import to register service
// POST /api/v1/{plural}/bulk - Bulk create with validation
// Body: { records: [...], validate?: boolean, preserveIds?: boolean, onError?: 'throw' | 'collect' }
// Returns: { inserted: [...], errors: [...] }
export const { POST } = createRouteHandlers('passwordresettoken', ['bulkCreateWithValidation']);
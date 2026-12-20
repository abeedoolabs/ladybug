/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     ApiKey
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

import { z } from "zod";

import { systemEntityBaseSchema, criteriaBaseSchema } from './common';
import type { SystemEntityBase, CriteriaBase } from './common';

// Business fields only
export const apikeyFieldsSchema = z.object({
  ownerId: z.string(),
  name: z.string(),
  lastEight: z.string().optional(),
  userId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  scopes: z.array(z.string()).optional(),
  lastUsedAt: z.string().datetime().optional(),
  expiresAt: z.string().datetime().optional(),
  revoked: z.boolean().optional(),
  note: z.string().optional(),
  tenantId: z.string().optional(),
  allTenants: z.boolean().optional(),
  permissions: z.array(z.string()).optional(),
}).strict();

// Full entity with base fields
// Base first, entity fields second: zod's merge lets the RIGHT side win, so this is what
// makes the blueprint authoritative. The previous order had the base overriding declared
// types on the READ type only — an entity declaring `status: boolean` got
// `'draft'|'published'|'archived'` here while create, update and criteria all kept
// boolean. The resulting type contradicted the blueprint AND the stored data, so a
// correct access-control check comparing `status === false` was reported as having no
// overlap and looked like a bug.
export const apikeySchema = systemEntityBaseSchema.merge(apikeyFieldsSchema).strict();

export const createApiKeySchema = z.object({
  name: z.string(),
  lastEight: z.string().optional(),
  userId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  scopes: z.array(z.string()).optional(),
  lastUsedAt: z.string().datetime().optional(),
  expiresAt: z.string().datetime().optional(),
  revoked: z.boolean().optional(),
  note: z.string().optional(),
  tenantId: z.string().optional(),
  allTenants: z.boolean().optional(),
  permissions: z.array(z.string()).optional(),
}).strict();

export const updateApiKeySchema = z.object({
  name: z.string().optional(),
  lastEight: z.string().optional(),
  userId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").nullable().optional(),
  scopes: z.array(z.string()).optional(),
  lastUsedAt: z.string().datetime().optional(),
  expiresAt: z.string().datetime().optional(),
  revoked: z.boolean().optional(),
  note: z.string().optional(),
  tenantId: z.string().optional(),
  allTenants: z.boolean().optional(),
  permissions: z.array(z.string()).optional(),
}).strict();

export const apiKeyCriteriaSchema = criteriaBaseSchema.extend({
  userId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  revoked: z.coerce.boolean().optional(),
  scopes: z.array(z.string()).optional(),
}).strict();

export type ApiKeyFields = z.infer<typeof apikeyFieldsSchema>;
export type ApiKey = z.infer<typeof apikeySchema>;
export type CreateApiKey = z.infer<typeof createApiKeySchema>;
export type UpdateApiKey = z.infer<typeof updateApiKeySchema>;
export type ApiKeyCriteria = z.infer<typeof apiKeyCriteriaSchema>;

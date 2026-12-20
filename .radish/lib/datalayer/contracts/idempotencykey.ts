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

import { z } from "zod";

import { systemEntityBaseSchema, criteriaBaseSchema } from './common';
import type { SystemEntityBase, CriteriaBase } from './common';

// Business fields only
export const idempotencykeyFieldsSchema = z.object({
  /** Client-provided UUID sent via Idempotency-Key header */
  key: z.string(),
  method: z.string(),
  path: z.string(),
  /** SHA-256 of the request body — ensures same key + different body is rejected */
  requestHash: z.string(),
  statusCode: z.number().int().optional(),
  /** JSON-serialized response */
  responseBody: z.string().optional(),
  status: z.enum(["processing","completed","error"]).optional(),
  expiresAt: z.string().datetime(),
}).strict();

// Full entity with base fields
// Base first, entity fields second: zod's merge lets the RIGHT side win, so this is what
// makes the blueprint authoritative. The previous order had the base overriding declared
// types on the READ type only — an entity declaring `status: boolean` got
// `'draft'|'published'|'archived'` here while create, update and criteria all kept
// boolean. The resulting type contradicted the blueprint AND the stored data, so a
// correct access-control check comparing `status === false` was reported as having no
// overlap and looked like a bug.
export const idempotencykeySchema = systemEntityBaseSchema.merge(idempotencykeyFieldsSchema).strict();

export const createIdempotencyKeySchema = z.object({
  key: z.string(),
  method: z.string(),
  path: z.string(),
  requestHash: z.string(),
  statusCode: z.number().int().optional(),
  responseBody: z.string().optional(),
  status: z.enum(["processing","completed","error"]).optional(),
  expiresAt: z.string().datetime(),
}).strict();

export const updateIdempotencyKeySchema = z.object({
  key: z.string().optional(),
  method: z.string().optional(),
  path: z.string().optional(),
  requestHash: z.string().optional(),
  statusCode: z.number().int().optional(),
  responseBody: z.string().optional(),
  status: z.enum(["processing","completed","error"]).optional(),
  expiresAt: z.string().datetime().optional(),
}).strict();

export const idempotencyKeyCriteriaSchema = criteriaBaseSchema.extend({
  key: z.string().optional(),
  status: z.enum(["processing","completed","error"]).optional(),
}).strict();

export type IdempotencyKeyFields = z.infer<typeof idempotencykeyFieldsSchema>;
export type IdempotencyKey = z.infer<typeof idempotencykeySchema>;
export type CreateIdempotencyKey = z.infer<typeof createIdempotencyKeySchema>;
export type UpdateIdempotencyKey = z.infer<typeof updateIdempotencyKeySchema>;
export type IdempotencyKeyCriteria = z.infer<typeof idempotencyKeyCriteriaSchema>;

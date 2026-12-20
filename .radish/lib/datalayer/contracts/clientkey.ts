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

import { z } from "zod";

import { systemEntityBaseSchema, criteriaBaseSchema } from './common';
import type { SystemEntityBase, CriteriaBase } from './common';

// Business fields only
export const clientkeyFieldsSchema = z.object({
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  name: z.string(),
  kind: z.enum(["web","app","agent","cli"]),
  labels: z.array(z.string()).optional(),
  titlePrefix: z.string().optional(),
  allowedOrigins: z.array(z.string()).optional(),
  ratePerHour: z.number().int().optional(),
  active: z.boolean().optional(),
  lastUsedAt: z.string().datetime().optional(),
  expiresAt: z.string().datetime().optional(),
  keyLastChars: z.string().optional(),
}).strict();

// Full entity with base fields
// Base first, entity fields second: zod's merge lets the RIGHT side win, so this is what
// makes the blueprint authoritative. The previous order had the base overriding declared
// types on the READ type only — an entity declaring `status: boolean` got
// `'draft'|'published'|'archived'` here while create, update and criteria all kept
// boolean. The resulting type contradicted the blueprint AND the stored data, so a
// correct access-control check comparing `status === false` was reported as having no
// overlap and looked like a bug.
export const clientkeySchema = systemEntityBaseSchema.merge(clientkeyFieldsSchema).strict();

export const createClientKeySchema = z.object({
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  name: z.string(),
  kind: z.enum(["web","app","agent","cli"]),
  key: z.string(),
  labels: z.array(z.string()).optional(),
  titlePrefix: z.string().optional(),
  allowedOrigins: z.array(z.string()).optional(),
  ratePerHour: z.number().int().optional(),
  active: z.boolean().optional(),
  expiresAt: z.string().datetime().optional(),
  keyLastChars: z.string().optional(),
}).strict();

export const updateClientKeySchema = z.object({
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  name: z.string().optional(),
  kind: z.enum(["web","app","agent","cli"]).optional(),
  labels: z.array(z.string()).optional(),
  titlePrefix: z.string().optional(),
  allowedOrigins: z.array(z.string()).optional(),
  ratePerHour: z.number().int().optional(),
  active: z.boolean().optional(),
  expiresAt: z.string().datetime().optional(),
  keyLastChars: z.string().optional(),
}).strict();

export const clientKeyCriteriaSchema = criteriaBaseSchema.extend({
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  kind: z.enum(["web","app","agent","cli"]).optional(),
  active: z.coerce.boolean().optional(),
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
}).strict();

export type ClientKeyFields = z.infer<typeof clientkeyFieldsSchema>;
export type ClientKey = z.infer<typeof clientkeySchema>;
export type CreateClientKey = z.infer<typeof createClientKeySchema>;
export type UpdateClientKey = z.infer<typeof updateClientKeySchema>;
export type ClientKeyCriteria = z.infer<typeof clientKeyCriteriaSchema>;

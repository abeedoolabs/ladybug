/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Setting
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
export const settingFieldsSchema = z.object({
  key: z.string(),
  value: z.string(),
  category: z.string().optional(),
  dataType: z.string().optional(),
  /** Deprecated — use fieldSchema with encryptedKey field types instead */
  encrypted: z.boolean().optional(),
  /**
   * Per-field type declarations for object values. Fields marked 'encryptedKey' are
   * encrypted at rest.
   */
  fieldSchema: z.any().optional(),
  description: z.string().optional(),
  scope: z.enum(["system","tenant","user"]).optional(),
  tenantId: z.string().optional(),
  userId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
}).strict();

// Full entity with base fields
// Base first, entity fields second: zod's merge lets the RIGHT side win, so this is what
// makes the blueprint authoritative. The previous order had the base overriding declared
// types on the READ type only — an entity declaring `status: boolean` got
// `'draft'|'published'|'archived'` here while create, update and criteria all kept
// boolean. The resulting type contradicted the blueprint AND the stored data, so a
// correct access-control check comparing `status === false` was reported as having no
// overlap and looked like a bug.
export const settingSchema = systemEntityBaseSchema.merge(settingFieldsSchema).strict();

export const createSettingSchema = z.object({
  key: z.string(),
  value: z.string(),
  category: z.string().optional(),
  dataType: z.string().optional(),
  encrypted: z.boolean().optional(),
  fieldSchema: z.any().optional(),
  description: z.string().optional(),
  scope: z.enum(["system","tenant","user"]).optional(),
  tenantId: z.string().optional(),
  userId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
}).strict();

export const updateSettingSchema = z.object({
  key: z.string().optional(),
  value: z.string().optional(),
  category: z.string().optional(),
  dataType: z.string().optional(),
  encrypted: z.boolean().optional(),
  fieldSchema: z.any().optional(),
  description: z.string().optional(),
  scope: z.enum(["system","tenant","user"]).optional(),
  tenantId: z.string().optional(),
  userId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").nullable().optional(),
}).strict();

export const settingCriteriaSchema = criteriaBaseSchema.extend({
  key: z.string().optional(),
  category: z.string().optional(),
  dataType: z.string().optional(),
  scope: z.enum(["system","tenant","user"]).optional(),
  tenantId: z.string().optional(),
  userId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
}).strict();

export type SettingFields = z.infer<typeof settingFieldsSchema>;
export type Setting = z.infer<typeof settingSchema>;
export type CreateSetting = z.infer<typeof createSettingSchema>;
export type UpdateSetting = z.infer<typeof updateSettingSchema>;
export type SettingCriteria = z.infer<typeof settingCriteriaSchema>;

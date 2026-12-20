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

import { z } from "zod";

import { systemEntityBaseSchema, criteriaBaseSchema } from './common';
import type { SystemEntityBase, CriteriaBase } from './common';

// Business fields only
export const passwordresettokenFieldsSchema = z.object({
  userId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  expiresAt: z.string().datetime(),
  usedAt: z.string().datetime().optional(),
}).strict();

// Full entity with base fields
// Base first, entity fields second: zod's merge lets the RIGHT side win, so this is what
// makes the blueprint authoritative. The previous order had the base overriding declared
// types on the READ type only — an entity declaring `status: boolean` got
// `'draft'|'published'|'archived'` here while create, update and criteria all kept
// boolean. The resulting type contradicted the blueprint AND the stored data, so a
// correct access-control check comparing `status === false` was reported as having no
// overlap and looked like a bug.
export const passwordresettokenSchema = systemEntityBaseSchema.merge(passwordresettokenFieldsSchema).strict();

export const createPasswordResetTokenSchema = z.object({
  userId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  expiresAt: z.string().datetime(),
  usedAt: z.string().datetime().optional(),
}).strict();

export const updatePasswordResetTokenSchema = z.object({
  userId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  expiresAt: z.string().datetime().optional(),
  usedAt: z.string().datetime().optional(),
}).strict();

export const passwordResetTokenCriteriaSchema = criteriaBaseSchema.extend({
  userId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
}).strict();

export type PasswordResetTokenFields = z.infer<typeof passwordresettokenFieldsSchema>;
export type PasswordResetToken = z.infer<typeof passwordresettokenSchema>;
export type CreatePasswordResetToken = z.infer<typeof createPasswordResetTokenSchema>;
export type UpdatePasswordResetToken = z.infer<typeof updatePasswordResetTokenSchema>;
export type PasswordResetTokenCriteria = z.infer<typeof passwordResetTokenCriteriaSchema>;

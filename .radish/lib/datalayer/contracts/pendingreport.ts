/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     PendingReport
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
export const pendingreportFieldsSchema = z.object({
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  deliveryId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  expiresAt: z.string().datetime(),
  nextAttemptAt: z.string().datetime(),
  payloadLastChars: z.string().optional(),
}).strict();

// Full entity with base fields
// Base first, entity fields second: zod's merge lets the RIGHT side win, so this is what
// makes the blueprint authoritative. The previous order had the base overriding declared
// types on the READ type only — an entity declaring `status: boolean` got
// `'draft'|'published'|'archived'` here while create, update and criteria all kept
// boolean. The resulting type contradicted the blueprint AND the stored data, so a
// correct access-control check comparing `status === false` was reported as having no
// overlap and looked like a bug.
export const pendingreportSchema = systemEntityBaseSchema.merge(pendingreportFieldsSchema).strict();

export const createPendingReportSchema = z.object({
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  deliveryId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  payload: z.string(),
  expiresAt: z.string().datetime(),
  nextAttemptAt: z.string().datetime(),
  payloadLastChars: z.string().optional(),
}).strict();

export const updatePendingReportSchema = z.object({
  deliveryId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  payload: z.string().optional(),
  expiresAt: z.string().datetime().optional(),
  nextAttemptAt: z.string().datetime().optional(),
  payloadLastChars: z.string().optional(),
}).strict();

export const pendingReportCriteriaSchema = criteriaBaseSchema.extend({
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  deliveryId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
}).strict();

export type PendingReportFields = z.infer<typeof pendingreportFieldsSchema>;
export type PendingReport = z.infer<typeof pendingreportSchema>;
export type CreatePendingReport = z.infer<typeof createPendingReportSchema>;
export type UpdatePendingReport = z.infer<typeof updatePendingReportSchema>;
export type PendingReportCriteria = z.infer<typeof pendingReportCriteriaSchema>;

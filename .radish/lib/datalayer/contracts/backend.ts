/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Backend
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
export const backendFieldsSchema = z.object({
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  provider: z.enum(["gitlab","github"]),
  baseUrl: z.string().url(),
  trackerProject: z.string(),
  defaultLabels: z.array(z.string()).optional(),
  active: z.boolean().optional(),
  lastCheckStatus: z.enum(["never","ok","failed"]).optional(),
  lastCheckMessage: z.string().optional(),
  lastCheckAt: z.string().datetime().optional(),
  tokenLastChars: z.string().optional(),
}).strict();

// Full entity with base fields
// Base first, entity fields second: zod's merge lets the RIGHT side win, so this is what
// makes the blueprint authoritative. The previous order had the base overriding declared
// types on the READ type only — an entity declaring `status: boolean` got
// `'draft'|'published'|'archived'` here while create, update and criteria all kept
// boolean. The resulting type contradicted the blueprint AND the stored data, so a
// correct access-control check comparing `status === false` was reported as having no
// overlap and looked like a bug.
export const backendSchema = systemEntityBaseSchema.merge(backendFieldsSchema).strict();

export const createBackendSchema = z.object({
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  provider: z.enum(["gitlab","github"]),
  baseUrl: z.string().url(),
  trackerProject: z.string(),
  token: z.string(),
  defaultLabels: z.array(z.string()).optional(),
  active: z.boolean().optional(),
  tokenLastChars: z.string().optional(),
}).strict();

export const updateBackendSchema = z.object({
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  provider: z.enum(["gitlab","github"]).optional(),
  baseUrl: z.string().url().optional(),
  trackerProject: z.string().optional(),
  token: z.string().optional(),
  defaultLabels: z.array(z.string()).optional(),
  active: z.boolean().optional(),
  tokenLastChars: z.string().optional(),
}).strict();

export const backendCriteriaSchema = criteriaBaseSchema.extend({
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  provider: z.enum(["gitlab","github"]).optional(),
  active: z.coerce.boolean().optional(),
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
}).strict();

export type BackendFields = z.infer<typeof backendFieldsSchema>;
export type Backend = z.infer<typeof backendSchema>;
export type CreateBackend = z.infer<typeof createBackendSchema>;
export type UpdateBackend = z.infer<typeof updateBackendSchema>;
export type BackendCriteria = z.infer<typeof backendCriteriaSchema>;

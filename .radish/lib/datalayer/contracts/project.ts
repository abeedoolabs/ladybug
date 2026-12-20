/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Project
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
export const projectFieldsSchema = z.object({
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  name: z.string(),
  slug: z.string(),
  description: z.string().optional(),
  active: z.boolean().optional(),
}).strict();

// Full entity with base fields
// Base first, entity fields second: zod's merge lets the RIGHT side win, so this is what
// makes the blueprint authoritative. The previous order had the base overriding declared
// types on the READ type only — an entity declaring `status: boolean` got
// `'draft'|'published'|'archived'` here while create, update and criteria all kept
// boolean. The resulting type contradicted the blueprint AND the stored data, so a
// correct access-control check comparing `status === false` was reported as having no
// overlap and looked like a bug.
export const projectSchema = systemEntityBaseSchema.merge(projectFieldsSchema).strict();

export const createProjectSchema = z.object({
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  name: z.string(),
  slug: z.string(),
  description: z.string().optional(),
  active: z.boolean().optional(),
}).strict();

export const updateProjectSchema = z.object({
  name: z.string().optional(),
  slug: z.string().optional(),
  description: z.string().optional(),
  active: z.boolean().optional(),
}).strict();

export const projectCriteriaSchema = criteriaBaseSchema.extend({
  active: z.coerce.boolean().optional(),
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
}).strict();

export type ProjectFields = z.infer<typeof projectFieldsSchema>;
export type Project = z.infer<typeof projectSchema>;
export type CreateProject = z.infer<typeof createProjectSchema>;
export type UpdateProject = z.infer<typeof updateProjectSchema>;
export type ProjectCriteria = z.infer<typeof projectCriteriaSchema>;

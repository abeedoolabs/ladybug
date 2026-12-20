/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Org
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
export const orgFieldsSchema = z.object({
  name: z.string(),
  slug: z.string(),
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
export const orgSchema = systemEntityBaseSchema.merge(orgFieldsSchema).strict();

export const createOrgSchema = z.object({
  name: z.string(),
  slug: z.string(),
  active: z.boolean().optional(),
}).strict();

export const updateOrgSchema = z.object({
  name: z.string().optional(),
  slug: z.string().optional(),
  active: z.boolean().optional(),
}).strict();

export const orgCriteriaSchema = criteriaBaseSchema.extend({
  active: z.coerce.boolean().optional(),
}).strict();

export type OrgFields = z.infer<typeof orgFieldsSchema>;
export type Org = z.infer<typeof orgSchema>;
export type CreateOrg = z.infer<typeof createOrgSchema>;
export type UpdateOrg = z.infer<typeof updateOrgSchema>;
export type OrgCriteria = z.infer<typeof orgCriteriaSchema>;

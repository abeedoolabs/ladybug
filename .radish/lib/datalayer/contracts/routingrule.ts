/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     RoutingRule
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
export const routingruleFieldsSchema = z.object({
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  position: z.number().int().optional(),
  matchKind: z.enum(["bug","ui","feedback","idea"]).optional(),
  matchArea: z.string().optional(),
  matchSeverity: z.enum(["low","medium","high","critical"]).optional(),
  matchReporterType: z.enum(["human","agent"]).optional(),
  addLabels: z.array(z.string()).optional(),
  assignee: z.string().optional(),
  titlePrefix: z.string().optional(),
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
export const routingruleSchema = systemEntityBaseSchema.merge(routingruleFieldsSchema).strict();

export const createRoutingRuleSchema = z.object({
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  position: z.number().int().optional(),
  matchKind: z.enum(["bug","ui","feedback","idea"]).optional(),
  matchArea: z.string().optional(),
  matchSeverity: z.enum(["low","medium","high","critical"]).optional(),
  matchReporterType: z.enum(["human","agent"]).optional(),
  addLabels: z.array(z.string()).optional(),
  assignee: z.string().optional(),
  titlePrefix: z.string().optional(),
  active: z.boolean().optional(),
}).strict();

export const updateRoutingRuleSchema = z.object({
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  position: z.number().int().optional(),
  matchKind: z.enum(["bug","ui","feedback","idea"]).optional(),
  matchArea: z.string().optional(),
  matchSeverity: z.enum(["low","medium","high","critical"]).optional(),
  matchReporterType: z.enum(["human","agent"]).optional(),
  addLabels: z.array(z.string()).optional(),
  assignee: z.string().optional(),
  titlePrefix: z.string().optional(),
  active: z.boolean().optional(),
}).strict();

export const routingRuleCriteriaSchema = criteriaBaseSchema.extend({
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  active: z.coerce.boolean().optional(),
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
}).strict();

export type RoutingRuleFields = z.infer<typeof routingruleFieldsSchema>;
export type RoutingRule = z.infer<typeof routingruleSchema>;
export type CreateRoutingRule = z.infer<typeof createRoutingRuleSchema>;
export type UpdateRoutingRule = z.infer<typeof updateRoutingRuleSchema>;
export type RoutingRuleCriteria = z.infer<typeof routingRuleCriteriaSchema>;

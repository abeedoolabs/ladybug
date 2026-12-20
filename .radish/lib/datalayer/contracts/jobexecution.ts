/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     JobExecution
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
export const jobexecutionFieldsSchema = z.object({
  jobId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  jobName: z.string(),
  handler: z.string(),
  status: z.enum(["running","completed","failed","timed_out","cancelled"]).optional(),
  startedAt: z.string().datetime(),
  completedAt: z.string().datetime().optional(),
  duration: z.number().int().optional(),
  output: z.string().optional(),
  error: z.string().optional(),
  triggeredBy: z.enum(["scheduler","manual"]).optional(),
  triggeredByUserId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
}).strict();

// Full entity with base fields
// Base first, entity fields second: zod's merge lets the RIGHT side win, so this is what
// makes the blueprint authoritative. The previous order had the base overriding declared
// types on the READ type only — an entity declaring `status: boolean` got
// `'draft'|'published'|'archived'` here while create, update and criteria all kept
// boolean. The resulting type contradicted the blueprint AND the stored data, so a
// correct access-control check comparing `status === false` was reported as having no
// overlap and looked like a bug.
export const jobexecutionSchema = systemEntityBaseSchema.merge(jobexecutionFieldsSchema).strict();

export const createJobExecutionSchema = z.object({
  jobId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  jobName: z.string(),
  handler: z.string(),
  status: z.enum(["running","completed","failed","timed_out","cancelled"]).optional(),
  startedAt: z.string().datetime(),
  completedAt: z.string().datetime().optional(),
  duration: z.number().int().optional(),
  output: z.string().optional(),
  error: z.string().optional(),
  triggeredBy: z.enum(["scheduler","manual"]).optional(),
  triggeredByUserId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
}).strict();

export const updateJobExecutionSchema = z.object({
  jobId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  jobName: z.string().optional(),
  handler: z.string().optional(),
  status: z.enum(["running","completed","failed","timed_out","cancelled"]).optional(),
  startedAt: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
  duration: z.number().int().optional(),
  output: z.string().optional(),
  error: z.string().optional(),
  triggeredBy: z.enum(["scheduler","manual"]).optional(),
  triggeredByUserId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").nullable().optional(),
}).strict();

export const jobExecutionCriteriaSchema = criteriaBaseSchema.extend({
  jobId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  status: z.enum(["running","completed","failed","timed_out","cancelled"]).optional(),
  triggeredBy: z.enum(["scheduler","manual"]).optional(),
  triggeredByUserId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
}).strict();

export type JobExecutionFields = z.infer<typeof jobexecutionFieldsSchema>;
export type JobExecution = z.infer<typeof jobexecutionSchema>;
export type CreateJobExecution = z.infer<typeof createJobExecutionSchema>;
export type UpdateJobExecution = z.infer<typeof updateJobExecutionSchema>;
export type JobExecutionCriteria = z.infer<typeof jobExecutionCriteriaSchema>;

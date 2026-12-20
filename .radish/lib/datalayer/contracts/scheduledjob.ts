/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     ScheduledJob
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
export const scheduledjobFieldsSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  handler: z.string(),
  scheduleType: z.enum(["cron","interval"]),
  /** Cron expressions or interval values */
  schedules: z.array(z.string()),
  timezone: z.string().optional(),
  enabled: z.boolean().optional(),
  timeout: z.number().int().optional(),
  lastRunAt: z.string().datetime().optional(),
  nextRunAt: z.string().datetime().optional(),
  lastStatus: z.enum(["running","completed","failed","timed_out","cancelled"]).optional(),
  failureCount: z.number().int().optional(),
  lastError: z.string().optional(),
  metadata: z.any().optional(),
  /**
   * Replica claim expiry. A run is claimed by conditionally setting this; the lease expires
   * on the job's timeout, so a replica that dies mid-run releases the claim rather than
   * wedging it.
   */
  lockedUntil: z.string().datetime().optional(),
  /**
   * Instance that holds the current claim. Diagnostic only — the claim is decided by
   * lockedUntil.
   */
  lockedBy: z.string().optional(),
}).strict();

// Full entity with base fields
// Base first, entity fields second: zod's merge lets the RIGHT side win, so this is what
// makes the blueprint authoritative. The previous order had the base overriding declared
// types on the READ type only — an entity declaring `status: boolean` got
// `'draft'|'published'|'archived'` here while create, update and criteria all kept
// boolean. The resulting type contradicted the blueprint AND the stored data, so a
// correct access-control check comparing `status === false` was reported as having no
// overlap and looked like a bug.
export const scheduledjobSchema = systemEntityBaseSchema.merge(scheduledjobFieldsSchema).strict();

export const createScheduledJobSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  handler: z.string(),
  scheduleType: z.enum(["cron","interval"]),
  schedules: z.array(z.string()),
  timezone: z.string().optional(),
  enabled: z.boolean().optional(),
  timeout: z.number().int().optional(),
  lastRunAt: z.string().datetime().optional(),
  nextRunAt: z.string().datetime().optional(),
  lastStatus: z.enum(["running","completed","failed","timed_out","cancelled"]).optional(),
  failureCount: z.number().int().optional(),
  lastError: z.string().optional(),
  metadata: z.any().optional(),
  lockedUntil: z.string().datetime().optional(),
  lockedBy: z.string().optional(),
}).strict();

export const updateScheduledJobSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  handler: z.string().optional(),
  scheduleType: z.enum(["cron","interval"]).optional(),
  schedules: z.array(z.string()).optional(),
  timezone: z.string().optional(),
  enabled: z.boolean().optional(),
  timeout: z.number().int().optional(),
  lastRunAt: z.string().datetime().optional(),
  nextRunAt: z.string().datetime().optional(),
  lastStatus: z.enum(["running","completed","failed","timed_out","cancelled"]).optional(),
  failureCount: z.number().int().optional(),
  lastError: z.string().optional(),
  metadata: z.any().optional(),
  lockedUntil: z.string().datetime().optional(),
  lockedBy: z.string().optional(),
}).strict();

export const scheduledJobCriteriaSchema = criteriaBaseSchema.extend({
  name: z.string().optional(),
  handler: z.string().optional(),
  enabled: z.coerce.boolean().optional(),
  scheduleType: z.enum(["cron","interval"]).optional(),
}).strict();

export type ScheduledJobFields = z.infer<typeof scheduledjobFieldsSchema>;
export type ScheduledJob = z.infer<typeof scheduledjobSchema>;
export type CreateScheduledJob = z.infer<typeof createScheduledJobSchema>;
export type UpdateScheduledJob = z.infer<typeof updateScheduledJobSchema>;
export type ScheduledJobCriteria = z.infer<typeof scheduledJobCriteriaSchema>;

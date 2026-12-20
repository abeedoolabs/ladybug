/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     JobSnapshot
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
export const jobsnapshotFieldsSchema = z.object({
  jobId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  handler: z.string(),
  jobExecutionId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  bucket: z.string(),
  bucketGrain: z.enum(["run","hour","day","week"]),
  dimensions: z.any(),
  dimensionHash: z.string(),
  metrics: z.any(),
  capturedAt: z.string().datetime(),
}).strict();

// Full entity with base fields
// Base first, entity fields second: zod's merge lets the RIGHT side win, so this is what
// makes the blueprint authoritative. The previous order had the base overriding declared
// types on the READ type only — an entity declaring `status: boolean` got
// `'draft'|'published'|'archived'` here while create, update and criteria all kept
// boolean. The resulting type contradicted the blueprint AND the stored data, so a
// correct access-control check comparing `status === false` was reported as having no
// overlap and looked like a bug.
export const jobsnapshotSchema = systemEntityBaseSchema.merge(jobsnapshotFieldsSchema).strict();

export const createJobSnapshotSchema = z.object({
  jobId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  handler: z.string(),
  jobExecutionId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  bucket: z.string(),
  bucketGrain: z.enum(["run","hour","day","week"]),
  dimensions: z.any(),
  dimensionHash: z.string(),
  metrics: z.any(),
  capturedAt: z.string().datetime(),
}).strict();

export const updateJobSnapshotSchema = z.object({
  jobId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  handler: z.string().optional(),
  jobExecutionId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").nullable().optional(),
  bucket: z.string().optional(),
  bucketGrain: z.enum(["run","hour","day","week"]).optional(),
  dimensions: z.any().optional(),
  dimensionHash: z.string().optional(),
  metrics: z.any().optional(),
  capturedAt: z.string().datetime().optional(),
}).strict();

export const jobSnapshotCriteriaSchema = criteriaBaseSchema.extend({
  jobId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  handler: z.string().optional(),
  bucket: z.string().optional(),
  bucketGrain: z.enum(["run","hour","day","week"]).optional(),
  jobExecutionId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
}).strict();

export type JobSnapshotFields = z.infer<typeof jobsnapshotFieldsSchema>;
export type JobSnapshot = z.infer<typeof jobsnapshotSchema>;
export type CreateJobSnapshot = z.infer<typeof createJobSnapshotSchema>;
export type UpdateJobSnapshot = z.infer<typeof updateJobSnapshotSchema>;
export type JobSnapshotCriteria = z.infer<typeof jobSnapshotCriteriaSchema>;

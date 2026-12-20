/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Delivery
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
export const deliveryFieldsSchema = z.object({
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  clientKeyId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  receivedAt: z.string().datetime(),
  reporterType: z.enum(["human","agent"]).optional(),
  reporterAgent: z.string().optional(),
  kind: z.enum(["bug","ui","feedback","idea"]),
  area: z.string().optional(),
  severity: z.enum(["low","medium","high","critical"]).optional(),
  title: z.string().optional(),
  dedupeKeyHash: z.string().optional(),
  status: z.enum(["pending","delivered","failed","duplicate"]).optional(),
  duplicateOfId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  issueRef: z.string().optional(),
  issueUrl: z.string().url().optional(),
  postedTo: z.array(z.string()).optional(),
  attempts: z.number().int().optional(),
  error: z.string().optional(),
}).strict();

// Full entity with base fields
// Base first, entity fields second: zod's merge lets the RIGHT side win, so this is what
// makes the blueprint authoritative. The previous order had the base overriding declared
// types on the READ type only — an entity declaring `status: boolean` got
// `'draft'|'published'|'archived'` here while create, update and criteria all kept
// boolean. The resulting type contradicted the blueprint AND the stored data, so a
// correct access-control check comparing `status === false` was reported as having no
// overlap and looked like a bug.
export const deliverySchema = systemEntityBaseSchema.merge(deliveryFieldsSchema).strict();

export const createDeliverySchema = z.object({
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  clientKeyId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  receivedAt: z.string().datetime(),
  reporterType: z.enum(["human","agent"]).optional(),
  reporterAgent: z.string().optional(),
  kind: z.enum(["bug","ui","feedback","idea"]),
  area: z.string().optional(),
  severity: z.enum(["low","medium","high","critical"]).optional(),
  title: z.string().optional(),
  dedupeKeyHash: z.string().optional(),
  status: z.enum(["pending","delivered","failed","duplicate"]).optional(),
  duplicateOfId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  issueRef: z.string().optional(),
  issueUrl: z.string().url().optional(),
  postedTo: z.array(z.string()).optional(),
  attempts: z.number().int().optional(),
  error: z.string().optional(),
}).strict();

export const updateDeliverySchema = z.object({
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  clientKeyId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  receivedAt: z.string().datetime().optional(),
  reporterType: z.enum(["human","agent"]).optional(),
  reporterAgent: z.string().optional(),
  kind: z.enum(["bug","ui","feedback","idea"]).optional(),
  area: z.string().optional(),
  severity: z.enum(["low","medium","high","critical"]).optional(),
  title: z.string().optional(),
  dedupeKeyHash: z.string().optional(),
  status: z.enum(["pending","delivered","failed","duplicate"]).optional(),
  duplicateOfId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").nullable().optional(),
  issueRef: z.string().optional(),
  issueUrl: z.string().url().optional(),
  postedTo: z.array(z.string()).optional(),
  attempts: z.number().int().optional(),
  error: z.string().optional(),
}).strict();

export const deliveryCriteriaSchema = criteriaBaseSchema.extend({
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  clientKeyId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  status: z.enum(["pending","delivered","failed","duplicate"]).optional(),
  kind: z.enum(["bug","ui","feedback","idea"]).optional(),
  severity: z.enum(["low","medium","high","critical"]).optional(),
  reporterType: z.enum(["human","agent"]).optional(),
  area: z.string().optional(),
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  duplicateOfId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
}).strict();

export type DeliveryFields = z.infer<typeof deliveryFieldsSchema>;
export type Delivery = z.infer<typeof deliverySchema>;
export type CreateDelivery = z.infer<typeof createDeliverySchema>;
export type UpdateDelivery = z.infer<typeof updateDeliverySchema>;
export type DeliveryCriteria = z.infer<typeof deliveryCriteriaSchema>;

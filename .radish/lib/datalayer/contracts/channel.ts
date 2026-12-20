/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Channel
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
export const channelFieldsSchema = z.object({
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  name: z.string(),
  kind: z.enum(["webhook","slack","discord","telegram"]),
  chatId: z.string().optional(),
  content: z.enum(["full","alert"]),
  onDelivered: z.boolean().optional(),
  onFailed: z.boolean().optional(),
  active: z.boolean().optional(),
  lastStatus: z.enum(["never","ok","failed"]).optional(),
  lastMessage: z.string().optional(),
  lastAt: z.string().datetime().optional(),
  urlLastChars: z.string().optional(),
  secretLastChars: z.string().optional(),
}).strict();

// Full entity with base fields
// Base first, entity fields second: zod's merge lets the RIGHT side win, so this is what
// makes the blueprint authoritative. The previous order had the base overriding declared
// types on the READ type only — an entity declaring `status: boolean` got
// `'draft'|'published'|'archived'` here while create, update and criteria all kept
// boolean. The resulting type contradicted the blueprint AND the stored data, so a
// correct access-control check comparing `status === false` was reported as having no
// overlap and looked like a bug.
export const channelSchema = systemEntityBaseSchema.merge(channelFieldsSchema).strict();

export const createChannelSchema = z.object({
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId"),
  name: z.string(),
  kind: z.enum(["webhook","slack","discord","telegram"]),
  url: z.string().optional(),
  secret: z.string().optional(),
  chatId: z.string().optional(),
  content: z.enum(["full","alert"]),
  onDelivered: z.boolean().optional(),
  onFailed: z.boolean().optional(),
  active: z.boolean().optional(),
  urlLastChars: z.string().optional(),
  secretLastChars: z.string().optional(),
}).strict();

export const updateChannelSchema = z.object({
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  name: z.string().optional(),
  kind: z.enum(["webhook","slack","discord","telegram"]).optional(),
  url: z.string().optional(),
  secret: z.string().optional(),
  chatId: z.string().optional(),
  content: z.enum(["full","alert"]).optional(),
  onDelivered: z.boolean().optional(),
  onFailed: z.boolean().optional(),
  active: z.boolean().optional(),
  urlLastChars: z.string().optional(),
  secretLastChars: z.string().optional(),
}).strict();

export const channelCriteriaSchema = criteriaBaseSchema.extend({
  projectId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  kind: z.enum(["webhook","slack","discord","telegram"]).optional(),
  active: z.coerce.boolean().optional(),
  orgId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
}).strict();

export type ChannelFields = z.infer<typeof channelFieldsSchema>;
export type Channel = z.infer<typeof channelSchema>;
export type CreateChannel = z.infer<typeof createChannelSchema>;
export type UpdateChannel = z.infer<typeof updateChannelSchema>;
export type ChannelCriteria = z.infer<typeof channelCriteriaSchema>;

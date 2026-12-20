/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     LogMessage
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
export const logmessageFieldsSchema = z.object({
  level: z.enum(["debug","info","warn","error","fatal"]),
  message: z.string(),
  /** Component or module that generated the log */
  source: z.string(),
  /** Associated user if applicable */
  userId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  sessionId: z.string().optional(),
  /** Additional structured data */
  metadata: z.any().optional(),
  /**
   * Served on read, behind whatever permission the app's roles.json puts on logmessage:view.
   * This carried expose: { read: false } for as long as the flag did nothing, and
   * builtin-entities.md described it as internal — but the declaration was never honoured,
   * so the only app with a log viewer built it to render this field. Honouring it now would
   * have emptied that page silently. A stack trace behind the log-read permission is a
   * diagnostic, not a secret; an app that disagrees removes logmessage:view from the role.
   */
  stackTrace: z.string().optional(),
  timestamp: z.string().datetime(),
}).strict();

// Full entity with base fields
// Base first, entity fields second: zod's merge lets the RIGHT side win, so this is what
// makes the blueprint authoritative. The previous order had the base overriding declared
// types on the READ type only — an entity declaring `status: boolean` got
// `'draft'|'published'|'archived'` here while create, update and criteria all kept
// boolean. The resulting type contradicted the blueprint AND the stored data, so a
// correct access-control check comparing `status === false` was reported as having no
// overlap and looked like a bug.
export const logmessageSchema = systemEntityBaseSchema.merge(logmessageFieldsSchema).strict();

export const createLogMessageSchema = z.object({
  level: z.enum(["debug","info","warn","error","fatal"]),
  message: z.string(),
  source: z.string(),
  userId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  sessionId: z.string().optional(),
  metadata: z.any().optional(),
  stackTrace: z.string().optional(),
  timestamp: z.string().datetime(),
}).strict();

export const updateLogMessageSchema = z.object({
  level: z.enum(["debug","info","warn","error","fatal"]).optional(),
  message: z.string().optional(),
  source: z.string().optional(),
  userId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").nullable().optional(),
  sessionId: z.string().optional(),
  metadata: z.any().optional(),
  stackTrace: z.string().optional(),
  timestamp: z.string().datetime().optional(),
}).strict();

export const logMessageCriteriaSchema = criteriaBaseSchema.extend({
  level: z.enum(["debug","info","warn","error","fatal"]).optional(),
  source: z.string().optional(),
  userId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  timestamp: z.string().datetime().optional(),
}).strict();

export type LogMessageFields = z.infer<typeof logmessageFieldsSchema>;
export type LogMessage = z.infer<typeof logmessageSchema>;
export type CreateLogMessage = z.infer<typeof createLogMessageSchema>;
export type UpdateLogMessage = z.infer<typeof updateLogMessageSchema>;
export type LogMessageCriteria = z.infer<typeof logMessageCriteriaSchema>;

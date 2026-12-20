/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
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

export enum SettingScopeEnum {
  "system" = "system",
  "tenant" = "tenant",
  "user" = "user"
}

export enum LogMessageLevelEnum {
  "debug" = "debug",
  "info" = "info",
  "warn" = "warn",
  "error" = "error",
  "fatal" = "fatal"
}

export enum ScheduledJobScheduleTypeEnum {
  "cron" = "cron",
  "interval" = "interval"
}

export enum ScheduledJobLastStatusEnum {
  "running" = "running",
  "completed" = "completed",
  "failed" = "failed",
  "timed_out" = "timed_out",
  "cancelled" = "cancelled"
}

export enum JobExecutionStatusEnum {
  "running" = "running",
  "completed" = "completed",
  "failed" = "failed",
  "timed_out" = "timed_out",
  "cancelled" = "cancelled"
}

export enum JobExecutionTriggeredByEnum {
  "scheduler" = "scheduler",
  "manual" = "manual"
}

export enum JobSnapshotBucketGrainEnum {
  "run" = "run",
  "hour" = "hour",
  "day" = "day",
  "week" = "week"
}

export enum IdempotencyKeyStatusEnum {
  "processing" = "processing",
  "completed" = "completed",
  "error" = "error"
}

export enum BackendProviderEnum {
  "gitlab" = "GitLab",
  "github" = "GitHub"
}

export enum BackendLastCheckStatusEnum {
  "never" = "never",
  "ok" = "ok",
  "failed" = "failed"
}

export enum ChannelKindEnum {
  "webhook" = "Webhook",
  "slack" = "Slack",
  "discord" = "Discord",
  "telegram" = "Telegram"
}

export enum ChannelContentEnum {
  "full" = "Each report in full",
  "alert" = "An alert with the issue link"
}

export enum ChannelLastStatusEnum {
  "never" = "never",
  "ok" = "ok",
  "failed" = "failed"
}

export enum ClientKeyKindEnum {
  "web" = "Web",
  "app" = "App",
  "agent" = "Agent",
  "cli" = "CLI"
}

export enum RoutingRuleMatchKindEnum {
  "bug" = "bug",
  "ui" = "ui",
  "feedback" = "feedback",
  "idea" = "idea"
}

export enum RoutingRuleMatchSeverityEnum {
  "low" = "low",
  "medium" = "medium",
  "high" = "high",
  "critical" = "critical"
}

export enum RoutingRuleMatchReporterTypeEnum {
  "human" = "human",
  "agent" = "agent"
}

export enum DeliveryReporterTypeEnum {
  "human" = "human",
  "agent" = "agent"
}

export enum DeliveryKindEnum {
  "bug" = "bug",
  "ui" = "ui",
  "feedback" = "feedback",
  "idea" = "idea"
}

export enum DeliverySeverityEnum {
  "low" = "low",
  "medium" = "medium",
  "high" = "high",
  "critical" = "critical"
}

export enum DeliveryStatusEnum {
  "pending" = "pending",
  "delivered" = "delivered",
  "failed" = "failed",
  "duplicate" = "duplicate"
}

export const objectIdStrSchema = z.string().regex(/^[a-f0-9]{24}$/,"ObjectId hex");
export const isoDateSchema = z.string().datetime();
// archivedAt is part of the read shape, not an extra: the model layer declares it in
// baseFields and _base.repo keys its default filter on it, so the store returns it and
// every list quietly depends on it. Leaving it off the contract typed it out of existence
// — harmless only while no generated page read it, and one compile error per archivable
// entity as soon as one did.
//
// systemEntityBaseSchema deliberately does NOT get it: a system-owned entity has no
// archive(), no restore() and no archivedAt, so declaring it there would type a field
// that never exists.
export const entityBaseSchema = z.object({ id: objectIdStrSchema, ownerId: z.string(), createdAt: isoDateSchema, updatedAt: isoDateSchema, archivedAt: isoDateSchema.nullable().optional() });
export const systemEntityBaseSchema = z.object({ id: objectIdStrSchema, createdAt: isoDateSchema, updatedAt: isoDateSchema });
export const contentBaseSchema = entityBaseSchema.extend({
  title: z.string(),
  slug: z.string().optional(),
  summary: z.string().optional(),
  tags: z.array(z.string()).default([]),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  publishedAt: isoDateSchema.optional(),
  featuredImage: z.string().optional()
});

// Collation options schema for MongoDB sorting
export const collationSchema = z.object({
  locale: z.string().optional(),
  strength: z.coerce.number().int().min(1).max(5).optional(),
  numericOrdering: z.coerce.boolean().optional(),
  caseLevel: z.coerce.boolean().optional(),
  caseFirst: z.enum(['upper', 'lower', 'off']).optional(),
  normalization: z.coerce.boolean().optional(),
  backwards: z.coerce.boolean().optional(),
  alternate: z.enum(['non-ignorable', 'shifted']).optional(),
  maxVariable: z.enum(['punct', 'space']).optional()
});

/**
 * Base criteria schema with all common query parameters.
 *
 * Pagination:
 *   { limit, page }        — page-based (1-indexed)
 *   { limit, skip }        — offset-based (0-indexed, alias: offset)
 *
 * Sorting:
 *   { sortBy, sortDir }    — flat params (e.g. sortBy: 'date', sortDir: 'desc')
 *   { sort: '-date' }      — string shorthand (prefix '-' for desc, '+' or none for asc)
 *   { sort: { field, direction, collation? } }  — structured format
 *
 * Max limit: 200 per request, and it THROWS rather than clamping: list({ limit: 1000 })
 * fails before it reads a record. For every record use listAll(), which pages through
 * list() internally; for one page use page/skip.
 */
export const criteriaBaseSchema = z.object({
  q: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200, {
    // Zod's default here is "Number must be less than or equal to 200", which states the
    // bound and withholds the remedy. The remedy is listAll(), and a caller who does not
    // already know it exists has no way to reach it from that sentence. This has cost the
    // generator's own authors twice: a search reindex threw before indexing a single
    // record, and an analytics panel rendered "unavailable" on an otherwise working page.
    message: 'limit cannot exceed 200 per request. For every record use listAll(), which pages through list() internally; for one page use { limit, page }.'
  }).optional(),
  page: z.coerce.number().int().min(1).optional(),
  skip: z.coerce.number().int().min(0).optional(),
  offset: z.coerce.number().int().min(0).optional(),
  cursor: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  dateMonth: z.string().regex(/^\d{4}-\d{2}$/, 'Format: YYYY-MM').optional(),
  dateField: z.string().optional(),
  sortBy: z.string().optional(),
  sortDir: z.enum(['asc', 'desc']).optional(),
  select: z.array(z.string()).optional(),
  includeArchived: z.coerce.boolean().optional(),
  sort: z.union([
    z.string(), // shorthand: '-date', '+name', 'createdAt'
    z.object({
      field: z.string(),
      direction: z.enum(['asc', 'desc']),
      collation: collationSchema.optional()
    })
  ]).optional(),
  populate: z.union([
    z.string(), // comma-separated: "authorId,categoryId"
    z.array(z.string()), // array: ["authorId", "categoryId"]
    z.object({ // config object for advanced use
      paths: z.array(z.string()),
      depth: z.coerce.number().int().min(1).max(5).optional()
    })
  ]).optional()
});

// TypeScript types
export type ObjectIdStr = z.infer<typeof objectIdStrSchema>;
export type ISODate = z.infer<typeof isoDateSchema>;
export type EntityBase = z.infer<typeof entityBaseSchema>;
export type SystemEntityBase = z.infer<typeof systemEntityBaseSchema>;
export type ContentBase = z.infer<typeof contentBaseSchema>;
export type CollationSchema = z.infer<typeof collationSchema>;
export type CriteriaBase = z.infer<typeof criteriaBaseSchema>;


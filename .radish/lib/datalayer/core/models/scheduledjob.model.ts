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

import mongoose from "mongoose";
// Macro defaults such as  emit `default: randomUUID`, so the symbol must
// resolve even in models that do not use one. Node builtin; unused imports cost
// nothing after bundling.
import { randomUUID } from 'crypto';
const { Schema } = mongoose;
import { withBaseOptions, toBase, compileModel } from "./_util";
// Default collation for consistent, natural sorting
const collation = {"locale":"en","strength":2,"numericOrdering":true};
const ScheduledJobSchema = withBaseOptions({
  name: {type:"String"},
    description: {type:"String"},
    handler: {type:"String"},
    scheduleType: {type:"String",enum:["cron","interval"]},
    schedules: {type:[String]},
    timezone: {type:"String",default:"UTC"},
    enabled: {type:"Boolean",default:true},
    timeout: {type:"Number",default:300000},
    lastRunAt: {type:"Date"},
    nextRunAt: {type:"Date"},
    lastStatus: {type:"String",enum:["running","completed","failed","timed_out","cancelled"]},
    failureCount: {type:"Number",default:0},
    lastError: {type:"String"},
    metadata: {type:Schema.Types.Mixed},
    lockedUntil: {type:"Date"},
    lockedBy: {type:"String"}
}, collation);
ScheduledJobSchema.index({ name: 1 });
ScheduledJobSchema.index({ enabled: 1 });
ScheduledJobSchema.index({ scheduleType: 1 });
ScheduledJobSchema.index({ enabled: 1, nextRunAt: 1 });
ScheduledJobSchema.index({ handler: 1 });
ScheduledJobSchema.virtual("jobExecutions", { ref: "JobExecution", localField: "_id", foreignField: "jobId", justOne: false });
ScheduledJobSchema.virtual("jobSnapshots", { ref: "JobSnapshot", localField: "_id", foreignField: "jobId", justOne: false });
export const ScheduledJobModel = compileModel("ScheduledJob", ScheduledJobSchema);
export function toScheduledJob(doc: any) {
  return {
    ...toBase(doc, "scheduledjob"),
    name: doc.name,
    description: doc.description,
    handler: doc.handler,
    scheduleType: doc.scheduleType,
    schedules: doc.schedules,
    timezone: doc.timezone,
    enabled: doc.enabled,
    timeout: doc.timeout,
    lastRunAt: doc.lastRunAt instanceof Date ? doc.lastRunAt.toISOString() : doc.lastRunAt,
    nextRunAt: doc.nextRunAt instanceof Date ? doc.nextRunAt.toISOString() : doc.nextRunAt,
    lastStatus: doc.lastStatus,
    failureCount: doc.failureCount,
    lastError: doc.lastError,
    metadata: doc.metadata,
    lockedUntil: doc.lockedUntil instanceof Date ? doc.lockedUntil.toISOString() : doc.lockedUntil,
    lockedBy: doc.lockedBy,
    ...(doc.jobExecutions !== undefined ? { jobExecutions: doc.jobExecutions } : {}),
    ...(doc.jobSnapshots !== undefined ? { jobSnapshots: doc.jobSnapshots } : {})
};
}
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

import mongoose from "mongoose";
// Macro defaults such as  emit `default: randomUUID`, so the symbol must
// resolve even in models that do not use one. Node builtin; unused imports cost
// nothing after bundling.
import { randomUUID } from 'crypto';
const { Schema } = mongoose;
import { withBaseOptions, toBase, compileModel } from "./_util";
// Default collation for consistent, natural sorting
const collation = {"locale":"en","strength":2,"numericOrdering":true};
const JobExecutionSchema = withBaseOptions({
  jobId: {type:Schema.Types.ObjectId,ref:"ScheduledJob"},
    jobName: {type:"String"},
    handler: {type:"String"},
    status: {type:"String",enum:["running","completed","failed","timed_out","cancelled"],default:"running"},
    startedAt: {type:"Date"},
    completedAt: {type:"Date"},
    duration: {type:"Number"},
    output: {type:"String"},
    error: {type:"String"},
    triggeredBy: {type:"String",enum:["scheduler","manual"],default:"scheduler"},
    triggeredByUserId: {type:Schema.Types.ObjectId,ref:"User"}
}, collation);
JobExecutionSchema.index({ jobId: 1 });
JobExecutionSchema.index({ triggeredByUserId: 1 });
JobExecutionSchema.index({ status: 1 });
JobExecutionSchema.index({ triggeredBy: 1 });
JobExecutionSchema.index({ jobId: 1, startedAt: 1 });
JobExecutionSchema.index({ status: 1, startedAt: 1 });
JobExecutionSchema.virtual("jobSnapshots", { ref: "JobSnapshot", localField: "_id", foreignField: "jobExecutionId", justOne: false });
export const JobExecutionModel = compileModel("JobExecution", JobExecutionSchema);
export function toJobExecution(doc: any) {
  return {
    ...toBase(doc, "jobexecution"),
    jobId: doc.jobId ? String(doc.jobId) : undefined,
    jobName: doc.jobName,
    handler: doc.handler,
    status: doc.status,
    startedAt: doc.startedAt instanceof Date ? doc.startedAt.toISOString() : doc.startedAt,
    completedAt: doc.completedAt instanceof Date ? doc.completedAt.toISOString() : doc.completedAt,
    duration: doc.duration,
    output: doc.output,
    error: doc.error,
    triggeredBy: doc.triggeredBy,
    triggeredByUserId: doc.triggeredByUserId ? String(doc.triggeredByUserId) : undefined,
    ...(doc.jobSnapshots !== undefined ? { jobSnapshots: doc.jobSnapshots } : {})
};
}
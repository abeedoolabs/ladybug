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

import mongoose from "mongoose";
// Macro defaults such as  emit `default: randomUUID`, so the symbol must
// resolve even in models that do not use one. Node builtin; unused imports cost
// nothing after bundling.
import { randomUUID } from 'crypto';
const { Schema } = mongoose;
import { withBaseOptions, toBase, compileModel } from "./_util";
// Default collation for consistent, natural sorting
const collation = {"locale":"en","strength":2,"numericOrdering":true};
const JobSnapshotSchema = withBaseOptions({
  jobId: {type:Schema.Types.ObjectId,ref:"ScheduledJob"},
    handler: {type:"String"},
    jobExecutionId: {type:Schema.Types.ObjectId,ref:"JobExecution"},
    bucket: {type:"String"},
    bucketGrain: {type:"String",enum:["run","hour","day","week"]},
    dimensions: {type:Schema.Types.Mixed},
    dimensionHash: {type:"String"},
    metrics: {type:Schema.Types.Mixed},
    capturedAt: {type:"Date"}
}, collation);
JobSnapshotSchema.index({ jobId: 1 });
JobSnapshotSchema.index({ jobExecutionId: 1 });
JobSnapshotSchema.index({ handler: 1 });
JobSnapshotSchema.index({ bucket: 1 });
JobSnapshotSchema.index({ bucketGrain: 1 });
JobSnapshotSchema.index({ jobId: 1, bucket: 1, dimensionHash: 1 }, { unique: true });
JobSnapshotSchema.index({ handler: 1, bucket: 1 });
JobSnapshotSchema.index({ jobId: 1, capturedAt: 1 });
export const JobSnapshotModel = compileModel("JobSnapshot", JobSnapshotSchema);
export function toJobSnapshot(doc: any) {
  return {
    ...toBase(doc, "jobsnapshot"),
    jobId: doc.jobId ? String(doc.jobId) : undefined,
    handler: doc.handler,
    jobExecutionId: doc.jobExecutionId ? String(doc.jobExecutionId) : undefined,
    bucket: doc.bucket,
    bucketGrain: doc.bucketGrain,
    dimensions: doc.dimensions,
    dimensionHash: doc.dimensionHash,
    metrics: doc.metrics,
    capturedAt: doc.capturedAt instanceof Date ? doc.capturedAt.toISOString() : doc.capturedAt
};
}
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

import mongoose from "mongoose";
// Macro defaults such as  emit `default: randomUUID`, so the symbol must
// resolve even in models that do not use one. Node builtin; unused imports cost
// nothing after bundling.
import { randomUUID } from 'crypto';
const { Schema } = mongoose;
import { withBaseOptions, toBase, compileModel } from "./_util";
// Default collation for consistent, natural sorting
const collation = {"locale":"en","strength":2,"numericOrdering":true};
const DeliverySchema = withBaseOptions({
  orgId: {type:Schema.Types.ObjectId,ref:"Org"},
    projectId: {type:Schema.Types.ObjectId,ref:"Project"},
    clientKeyId: {type:Schema.Types.ObjectId,ref:"ClientKey"},
    receivedAt: {type:"Date"},
    reporterType: {type:"String",enum:["human","agent"],default:"human"},
    reporterAgent: {type:"String"},
    kind: {type:"String",enum:["bug","ui","feedback","idea"]},
    area: {type:"String"},
    severity: {type:"String",enum:["low","medium","high","critical"]},
    title: {type:"String"},
    dedupeKeyHash: {type:"String"},
    status: {type:"String",enum:["pending","delivered","failed","duplicate"],default:"pending"},
    duplicateOfId: {type:Schema.Types.ObjectId,ref:"Delivery"},
    issueRef: {type:"String"},
    issueUrl: {type:"String"},
    postedTo: {type:[String]},
    attempts: {type:"Number",default:0},
    error: {type:"String"}
}, collation);
DeliverySchema.index({ orgId: 1 });
DeliverySchema.index({ projectId: 1 });
DeliverySchema.index({ clientKeyId: 1 });
DeliverySchema.index({ duplicateOfId: 1 });
DeliverySchema.index({ status: 1 });
DeliverySchema.index({ kind: 1 });
DeliverySchema.index({ severity: 1 });
DeliverySchema.index({ reporterType: 1 });
DeliverySchema.index({ area: 1 });
DeliverySchema.index({ orgId: 1, projectId: 1, receivedAt: 1 });
DeliverySchema.index({ orgId: 1, status: 1, receivedAt: 1 });
DeliverySchema.index({ orgId: 1, projectId: 1, dedupeKeyHash: 1, receivedAt: 1 });
DeliverySchema.index({ clientKeyId: 1, dedupeKeyHash: 1 });
DeliverySchema.virtual("pendingReport", { ref: "PendingReport", localField: "_id", foreignField: "deliveryId", justOne: true });
export const DeliveryModel = compileModel("Delivery", DeliverySchema);
export function toDelivery(doc: any) {
  return {
    ...toBase(doc, "delivery"),
    orgId: doc.orgId ? String(doc.orgId) : undefined,
    projectId: doc.projectId ? String(doc.projectId) : undefined,
    clientKeyId: doc.clientKeyId ? String(doc.clientKeyId) : undefined,
    receivedAt: doc.receivedAt instanceof Date ? doc.receivedAt.toISOString() : doc.receivedAt,
    reporterType: doc.reporterType,
    reporterAgent: doc.reporterAgent,
    kind: doc.kind,
    area: doc.area,
    severity: doc.severity,
    title: doc.title,
    dedupeKeyHash: doc.dedupeKeyHash,
    status: doc.status,
    duplicateOfId: doc.duplicateOfId ? String(doc.duplicateOfId) : undefined,
    issueRef: doc.issueRef,
    issueUrl: doc.issueUrl,
    postedTo: doc.postedTo,
    attempts: doc.attempts,
    error: doc.error,
    ...(doc.pendingReport !== undefined ? { pendingReport: doc.pendingReport } : {})
};
}
/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     PendingReport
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
const PendingReportSchema = withBaseOptions({
  orgId: {type:Schema.Types.ObjectId,ref:"Org"},
    deliveryId: {type:Schema.Types.ObjectId,ref:"Delivery",unique:true},
    payload: {type:"String",select:false},
    expiresAt: {type:"Date"},
    nextAttemptAt: {type:"Date"},
    payloadEncrypted: {type:"String",select:false},
    payloadLastChars: {type:"String"}
}, collation);
PendingReportSchema.index({ orgId: 1 });
PendingReportSchema.index({ deliveryId: 1 });
PendingReportSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
PendingReportSchema.index({ nextAttemptAt: 1 });
export const PendingReportModel = compileModel("PendingReport", PendingReportSchema);
export function toPendingReport(doc: any) {
  return {
    ...toBase(doc, "pendingreport"),
    orgId: doc.orgId ? String(doc.orgId) : undefined,
    deliveryId: doc.deliveryId ? String(doc.deliveryId) : undefined,
    expiresAt: doc.expiresAt instanceof Date ? doc.expiresAt.toISOString() : doc.expiresAt,
    nextAttemptAt: doc.nextAttemptAt instanceof Date ? doc.nextAttemptAt.toISOString() : doc.nextAttemptAt,
    payloadLastChars: doc.payloadLastChars
};
}
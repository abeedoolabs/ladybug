/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     ClientKey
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
const ClientKeySchema = withBaseOptions({
  orgId: {type:Schema.Types.ObjectId,ref:"Org"},
    projectId: {type:Schema.Types.ObjectId,ref:"Project"},
    name: {type:"String"},
    kind: {type:"String",enum:["web","app","agent","cli"]},
    key: {type:"String",select:false},
    labels: {type:[String]},
    titlePrefix: {type:"String"},
    allowedOrigins: {type:[String]},
    ratePerHour: {type:"Number",default:30},
    active: {type:"Boolean",default:true},
    lastUsedAt: {type:"Date"},
    expiresAt: {type:"Date"},
    keyHash: {type:"String",select:false},
    keyLastChars: {type:"String"}
}, collation);
ClientKeySchema.index({ orgId: 1 });
ClientKeySchema.index({ projectId: 1 });
ClientKeySchema.index({ kind: 1 });
ClientKeySchema.index({ active: 1 });
ClientKeySchema.index({ keyHash: 1 }, { unique: true, sparse: true });
ClientKeySchema.index({ orgId: 1, projectId: 1 });
ClientKeySchema.virtual("deliveries", { ref: "Delivery", localField: "_id", foreignField: "clientKeyId", justOne: false });
export const ClientKeyModel = compileModel("ClientKey", ClientKeySchema);
export function toClientKey(doc: any) {
  return {
    ...toBase(doc, "clientkey"),
    orgId: doc.orgId ? String(doc.orgId) : undefined,
    projectId: doc.projectId ? String(doc.projectId) : undefined,
    name: doc.name,
    kind: doc.kind,
    labels: doc.labels,
    titlePrefix: doc.titlePrefix,
    allowedOrigins: doc.allowedOrigins,
    ratePerHour: doc.ratePerHour,
    active: doc.active,
    lastUsedAt: doc.lastUsedAt instanceof Date ? doc.lastUsedAt.toISOString() : doc.lastUsedAt,
    expiresAt: doc.expiresAt instanceof Date ? doc.expiresAt.toISOString() : doc.expiresAt,
    keyLastChars: doc.keyLastChars,
    ...(doc.deliveries !== undefined ? { deliveries: doc.deliveries } : {})
};
}
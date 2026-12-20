/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Project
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
const ProjectSchema = withBaseOptions({
  orgId: {type:Schema.Types.ObjectId,ref:"Org"},
    name: {type:"String"},
    slug: {type:"String"},
    description: {type:"String"},
    active: {type:"Boolean",default:true}
}, collation);
ProjectSchema.index({ orgId: 1 });
ProjectSchema.index({ active: 1 });
ProjectSchema.index({ orgId: 1, slug: 1 }, { unique: true });
ProjectSchema.virtual("backends", { ref: "Backend", localField: "_id", foreignField: "projectId", justOne: false });
ProjectSchema.virtual("channels", { ref: "Channel", localField: "_id", foreignField: "projectId", justOne: false });
ProjectSchema.virtual("clientKeys", { ref: "ClientKey", localField: "_id", foreignField: "projectId", justOne: false });
ProjectSchema.virtual("deliveries", { ref: "Delivery", localField: "_id", foreignField: "projectId", justOne: false });
ProjectSchema.virtual("routingRules", { ref: "RoutingRule", localField: "_id", foreignField: "projectId", justOne: false });
export const ProjectModel = compileModel("Project", ProjectSchema);
export function toProject(doc: any) {
  return {
    ...toBase(doc, "project"),
    orgId: doc.orgId ? String(doc.orgId) : undefined,
    name: doc.name,
    slug: doc.slug,
    description: doc.description,
    active: doc.active,
    ...(doc.backends !== undefined ? { backends: doc.backends } : {}),
    ...(doc.channels !== undefined ? { channels: doc.channels } : {}),
    ...(doc.clientKeys !== undefined ? { clientKeys: doc.clientKeys } : {}),
    ...(doc.deliveries !== undefined ? { deliveries: doc.deliveries } : {}),
    ...(doc.routingRules !== undefined ? { routingRules: doc.routingRules } : {})
};
}
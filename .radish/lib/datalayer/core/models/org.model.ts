/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Org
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
const OrgSchema = withBaseOptions({
  name: {type:"String"},
    slug: {type:"String",unique:true},
    active: {type:"Boolean",default:true}
}, collation);
OrgSchema.index({ active: 1 });
OrgSchema.virtual("backends", { ref: "Backend", localField: "_id", foreignField: "orgId", justOne: false });
OrgSchema.virtual("channels", { ref: "Channel", localField: "_id", foreignField: "orgId", justOne: false });
OrgSchema.virtual("clientKeys", { ref: "ClientKey", localField: "_id", foreignField: "orgId", justOne: false });
OrgSchema.virtual("deliveries", { ref: "Delivery", localField: "_id", foreignField: "orgId", justOne: false });
OrgSchema.virtual("pendingReports", { ref: "PendingReport", localField: "_id", foreignField: "orgId", justOne: false });
OrgSchema.virtual("projects", { ref: "Project", localField: "_id", foreignField: "orgId", justOne: false });
OrgSchema.virtual("routingRules", { ref: "RoutingRule", localField: "_id", foreignField: "orgId", justOne: false });
OrgSchema.virtual("users", { ref: "User", localField: "_id", foreignField: "orgIds", justOne: false });
export const OrgModel = compileModel("Org", OrgSchema);
export function toOrg(doc: any) {
  return {
    ...toBase(doc, "org"),
    name: doc.name,
    slug: doc.slug,
    active: doc.active,
    ...(doc.backends !== undefined ? { backends: doc.backends } : {}),
    ...(doc.channels !== undefined ? { channels: doc.channels } : {}),
    ...(doc.clientKeys !== undefined ? { clientKeys: doc.clientKeys } : {}),
    ...(doc.deliveries !== undefined ? { deliveries: doc.deliveries } : {}),
    ...(doc.pendingReports !== undefined ? { pendingReports: doc.pendingReports } : {}),
    ...(doc.projects !== undefined ? { projects: doc.projects } : {}),
    ...(doc.routingRules !== undefined ? { routingRules: doc.routingRules } : {}),
    ...(doc.users !== undefined ? { users: doc.users } : {})
};
}
/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     RoutingRule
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
const RoutingRuleSchema = withBaseOptions({
  orgId: {type:Schema.Types.ObjectId,ref:"Org"},
    projectId: {type:Schema.Types.ObjectId,ref:"Project"},
    position: {type:"Number",default:0},
    matchKind: {type:"String",enum:["bug","ui","feedback","idea"]},
    matchArea: {type:"String"},
    matchSeverity: {type:"String",enum:["low","medium","high","critical"]},
    matchReporterType: {type:"String",enum:["human","agent"]},
    addLabels: {type:[String]},
    assignee: {type:"String"},
    titlePrefix: {type:"String"},
    active: {type:"Boolean",default:true}
}, collation);
RoutingRuleSchema.index({ orgId: 1 });
RoutingRuleSchema.index({ projectId: 1 });
RoutingRuleSchema.index({ active: 1 });
RoutingRuleSchema.index({ orgId: 1, projectId: 1, position: 1 });
export const RoutingRuleModel = compileModel("RoutingRule", RoutingRuleSchema);
export function toRoutingRule(doc: any) {
  return {
    ...toBase(doc, "routingrule"),
    orgId: doc.orgId ? String(doc.orgId) : undefined,
    projectId: doc.projectId ? String(doc.projectId) : undefined,
    position: doc.position,
    matchKind: doc.matchKind,
    matchArea: doc.matchArea,
    matchSeverity: doc.matchSeverity,
    matchReporterType: doc.matchReporterType,
    addLabels: doc.addLabels,
    assignee: doc.assignee,
    titlePrefix: doc.titlePrefix,
    active: doc.active
};
}
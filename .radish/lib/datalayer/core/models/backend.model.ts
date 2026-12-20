/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Backend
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
const BackendSchema = withBaseOptions({
  orgId: {type:Schema.Types.ObjectId,ref:"Org"},
    projectId: {type:Schema.Types.ObjectId,ref:"Project"},
    provider: {type:"String",enum:["gitlab","github"]},
    baseUrl: {type:"String"},
    trackerProject: {type:"String"},
    token: {type:"String",select:false},
    defaultLabels: {type:[String]},
    active: {type:"Boolean",default:true},
    lastCheckStatus: {type:"String",enum:["never","ok","failed"],default:"never"},
    lastCheckMessage: {type:"String"},
    lastCheckAt: {type:"Date"},
    tokenEncrypted: {type:"String",select:false},
    tokenLastChars: {type:"String"}
}, collation);
BackendSchema.index({ orgId: 1 });
BackendSchema.index({ projectId: 1 });
BackendSchema.index({ provider: 1 });
BackendSchema.index({ active: 1 });
BackendSchema.index({ orgId: 1, projectId: 1 });
export const BackendModel = compileModel("Backend", BackendSchema);
export function toBackend(doc: any) {
  return {
    ...toBase(doc, "backend"),
    orgId: doc.orgId ? String(doc.orgId) : undefined,
    projectId: doc.projectId ? String(doc.projectId) : undefined,
    provider: doc.provider,
    baseUrl: doc.baseUrl,
    trackerProject: doc.trackerProject,
    defaultLabels: doc.defaultLabels,
    active: doc.active,
    lastCheckStatus: doc.lastCheckStatus,
    lastCheckMessage: doc.lastCheckMessage,
    lastCheckAt: doc.lastCheckAt instanceof Date ? doc.lastCheckAt.toISOString() : doc.lastCheckAt,
    tokenLastChars: doc.tokenLastChars
};
}
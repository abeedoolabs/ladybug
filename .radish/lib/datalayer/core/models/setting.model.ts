/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Setting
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
const SettingSchema = withBaseOptions({
  key: {type:"String"},
    value: {type:"String"},
    category: {type:"String",default:"general"},
    dataType: {type:"String",default:"string"},
    encrypted: {type:"Boolean",default:false},
    fieldSchema: {type:Schema.Types.Mixed},
    description: {type:"String"},
    scope: {type:"String",enum:["system","tenant","user"],default:"system"},
    tenantId: {type:"String"},
    userId: {type:Schema.Types.ObjectId,ref:"User"}
}, collation);
SettingSchema.index({ userId: 1 });
SettingSchema.index({ key: 1 });
SettingSchema.index({ category: 1 });
SettingSchema.index({ dataType: 1 });
SettingSchema.index({ scope: 1 });
SettingSchema.index({ tenantId: 1 });
SettingSchema.index({ key: 1, scope: 1, tenantId: 1, userId: 1 }, { unique: true, partialFilterExpression: { scope: { $type: "string" }, tenantId: { $type: "string" }, userId: { $type: "objectId" } } });
SettingSchema.index({ category: 1, scope: 1 });
SettingSchema.index({ tenantId: 1, scope: 1 });
export const SettingModel = compileModel("Setting", SettingSchema);
export function toSetting(doc: any) {
  return {
    ...toBase(doc, "setting"),
    key: doc.key,
    value: doc.value,
    category: doc.category,
    dataType: doc.dataType,
    encrypted: doc.encrypted,
    fieldSchema: doc.fieldSchema,
    description: doc.description,
    scope: doc.scope,
    tenantId: doc.tenantId,
    userId: doc.userId ? String(doc.userId) : undefined
};
}
/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Role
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
const RoleSchema = withBaseOptions({
  key: {type:"String"},
    label: {type:"String"},
    description: {type:"String"},
    permissions: {type:[String],default:[]},
    isSystem: {type:"Boolean",default:false}
}, collation);
RoleSchema.index({ isSystem: 1 });
RoleSchema.index({ key: 1 }, { unique: true });
export const RoleModel = compileModel("Role", RoleSchema);
export function toRole(doc: any) {
  return {
    ...toBase(doc, "role"),
    key: doc.key,
    label: doc.label,
    description: doc.description,
    permissions: doc.permissions,
    isSystem: doc.isSystem
};
}
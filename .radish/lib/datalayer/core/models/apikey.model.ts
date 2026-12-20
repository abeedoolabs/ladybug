/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     ApiKey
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
const ApiKeySchema = withBaseOptions({
  name: {type:"String"},
    tokenHash: {type:"String",select:false},
    lastEight: {type:"String"},
    userId: {type:Schema.Types.ObjectId,ref:"User"},
    scopes: {type:[String],default:[]},
    lastUsedAt: {type:"Date"},
    expiresAt: {type:"Date"},
    revoked: {type:"Boolean",default:false},
    note: {type:"String"},
    tenantId: {type:"String"},
    allTenants: {type:"Boolean",default:false},
    permissions: {type:[String]}
}, collation);
ApiKeySchema.index({ userId: 1 });
ApiKeySchema.index({ revoked: 1 });
ApiKeySchema.index({ scopes: 1 });
ApiKeySchema.index({ ownerId: 1, tokenHash: 1 }, { unique: true });
ApiKeySchema.index({ ownerId: 1, lastEight: 1 }, { sparse: true });
export const ApiKeyModel = compileModel("ApiKey", ApiKeySchema);
export function toApiKey(doc: any) {
  return {
    ...toBase(doc, "apikey"),
    name: doc.name,
    lastEight: doc.lastEight,
    userId: doc.userId ? String(doc.userId) : undefined,
    scopes: doc.scopes,
    lastUsedAt: doc.lastUsedAt instanceof Date ? doc.lastUsedAt.toISOString() : doc.lastUsedAt,
    expiresAt: doc.expiresAt instanceof Date ? doc.expiresAt.toISOString() : doc.expiresAt,
    revoked: doc.revoked,
    note: doc.note,
    tenantId: doc.tenantId,
    allTenants: doc.allTenants,
    permissions: doc.permissions
};
}
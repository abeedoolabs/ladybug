/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     IdempotencyKey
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
const IdempotencyKeySchema = withBaseOptions({
  key: {type:"String"},
    method: {type:"String"},
    path: {type:"String"},
    requestHash: {type:"String"},
    statusCode: {type:"Number"},
    responseBody: {type:"String"},
    status: {type:"String",enum:["processing","completed","error"],default:"processing"},
    expiresAt: {type:"Date"}
}, collation);
IdempotencyKeySchema.index({ key: 1 }, { unique: true });
IdempotencyKeySchema.index({ expiresAt: 1 });
IdempotencyKeySchema.index({ status: 1 });
export const IdempotencyKeyModel = compileModel("IdempotencyKey", IdempotencyKeySchema);
export function toIdempotencyKey(doc: any) {
  return {
    ...toBase(doc, "idempotencykey"),
    key: doc.key,
    method: doc.method,
    path: doc.path,
    requestHash: doc.requestHash,
    statusCode: doc.statusCode,
    responseBody: doc.responseBody,
    status: doc.status,
    expiresAt: doc.expiresAt instanceof Date ? doc.expiresAt.toISOString() : doc.expiresAt
};
}
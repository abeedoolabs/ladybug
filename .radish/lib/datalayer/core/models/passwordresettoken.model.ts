/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     PasswordResetToken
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
const PasswordResetTokenSchema = withBaseOptions({
  userId: {type:Schema.Types.ObjectId,ref:"User"},
    tokenHash: {type:"String",select:false},
    expiresAt: {type:"Date"},
    usedAt: {type:"Date"}
}, collation);
PasswordResetTokenSchema.index({ tokenHash: 1 }, { unique: true });
PasswordResetTokenSchema.index({ userId: 1 });
PasswordResetTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 86400 });
export const PasswordResetTokenModel = compileModel("PasswordResetToken", PasswordResetTokenSchema);
export function toPasswordResetToken(doc: any) {
  return {
    ...toBase(doc, "passwordresettoken"),
    userId: doc.userId ? String(doc.userId) : undefined,
    expiresAt: doc.expiresAt instanceof Date ? doc.expiresAt.toISOString() : doc.expiresAt,
    usedAt: doc.usedAt instanceof Date ? doc.usedAt.toISOString() : doc.usedAt
};
}
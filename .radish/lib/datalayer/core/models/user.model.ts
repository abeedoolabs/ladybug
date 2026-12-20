/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     User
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
const UserSchema = withBaseOptions({
  ownerId: {
    type: String,
    index: true,
    required: true,
    default: function() {
      // Users own themselves by default
      return String((this as any)._id);
}
  },
    email: {type:"String"},
    displayName: {type:"String"},
    passwordHash: {type:"String",select:false},
    roles: {type:[String],default:["USER"]},
    lastLoginAt: {type:"Date"},
    isActive: {type:"Boolean",default:true},
    authProvider: {type:"String",enum:["local","ldap"],default:"local"},
    permissions: {type:[String],default:[]},
    registrationSource: {type:"String",default:"register"},
    tenantId: {type:"String"},
    orgIds: {type:[{type:Schema.Types.ObjectId,ref:"Org"}]}
}, collation);
UserSchema.index({ orgIds: 1 });
UserSchema.index({ roles: 1 });
UserSchema.index({ isActive: 1 });
UserSchema.index({ authProvider: 1 });
UserSchema.index({ email: 1 }, { unique: true });
UserSchema.virtual("apiKeys", { ref: "ApiKey", localField: "_id", foreignField: "userId", justOne: false });
UserSchema.virtual("invitations", { ref: "Invitation", localField: "_id", foreignField: "acceptedUserId", justOne: false });
UserSchema.virtual("jobExecutions", { ref: "JobExecution", localField: "_id", foreignField: "triggeredByUserId", justOne: false });
UserSchema.virtual("passwordResetTokens", { ref: "PasswordResetToken", localField: "_id", foreignField: "userId", justOne: false });
UserSchema.virtual("profile", { ref: "Profile", localField: "_id", foreignField: "userId", justOne: true });
UserSchema.virtual("settings", { ref: "Setting", localField: "_id", foreignField: "userId", justOne: false });
export const UserModel = compileModel("User", UserSchema);
export function toUser(doc: any) {
  return {
    ...toBase(doc, "user"),
    email: doc.email,
    displayName: doc.displayName,
    roles: doc.roles,
    lastLoginAt: doc.lastLoginAt instanceof Date ? doc.lastLoginAt.toISOString() : doc.lastLoginAt,
    isActive: doc.isActive,
    authProvider: doc.authProvider,
    permissions: doc.permissions,
    registrationSource: doc.registrationSource,
    tenantId: doc.tenantId,
    orgIds: doc.orgIds ? doc.orgIds.map((id: any) => String(id)) : [],
    ...(doc.apiKeys !== undefined ? { apiKeys: doc.apiKeys } : {}),
    ...(doc.invitations !== undefined ? { invitations: doc.invitations } : {}),
    ...(doc.jobExecutions !== undefined ? { jobExecutions: doc.jobExecutions } : {}),
    ...(doc.passwordResetTokens !== undefined ? { passwordResetTokens: doc.passwordResetTokens } : {}),
    ...(doc.profile !== undefined ? { profile: doc.profile } : {}),
    ...(doc.settings !== undefined ? { settings: doc.settings } : {})
};
}
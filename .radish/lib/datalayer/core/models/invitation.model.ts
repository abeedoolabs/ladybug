/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Invitation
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
const InvitationSchema = withBaseOptions({
  email: {type:"String"},
    roles: {type:[String]},
    tenantIds: {type:[String]},
    tokenHash: {type:"String",select:false},
    expiresAt: {type:"Date"},
    acceptedAt: {type:"Date"},
    acceptedUserId: {type:Schema.Types.ObjectId,ref:"User"},
    invitedBy: {type:Schema.Types.ObjectId,ref:"User"},
    revokedAt: {type:"Date"}
}, collation);
InvitationSchema.index({ acceptedUserId: 1 });
InvitationSchema.index({ invitedBy: 1 });
InvitationSchema.index({ tokenHash: 1 }, { unique: true });
InvitationSchema.index({ email: 1 });
InvitationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 2592000 });
export const InvitationModel = compileModel("Invitation", InvitationSchema);
export function toInvitation(doc: any) {
  return {
    ...toBase(doc, "invitation"),
    email: doc.email,
    roles: doc.roles,
    tenantIds: doc.tenantIds,
    expiresAt: doc.expiresAt instanceof Date ? doc.expiresAt.toISOString() : doc.expiresAt,
    acceptedAt: doc.acceptedAt instanceof Date ? doc.acceptedAt.toISOString() : doc.acceptedAt,
    acceptedUserId: doc.acceptedUserId ? String(doc.acceptedUserId) : undefined,
    invitedBy: doc.invitedBy ? String(doc.invitedBy) : undefined,
    revokedAt: doc.revokedAt instanceof Date ? doc.revokedAt.toISOString() : doc.revokedAt
};
}
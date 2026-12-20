/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Channel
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
const ChannelSchema = withBaseOptions({
  orgId: {type:Schema.Types.ObjectId,ref:"Org"},
    projectId: {type:Schema.Types.ObjectId,ref:"Project"},
    name: {type:"String"},
    kind: {type:"String",enum:["webhook","slack","discord","telegram"]},
    url: {type:"String",select:false},
    secret: {type:"String",select:false},
    chatId: {type:"String"},
    content: {type:"String",enum:["full","alert"],default:"alert"},
    onDelivered: {type:"Boolean",default:true},
    onFailed: {type:"Boolean",default:true},
    active: {type:"Boolean",default:true},
    lastStatus: {type:"String",enum:["never","ok","failed"],default:"never"},
    lastMessage: {type:"String"},
    lastAt: {type:"Date"},
    urlEncrypted: {type:"String",select:false},
    urlLastChars: {type:"String"},
    secretEncrypted: {type:"String",select:false},
    secretLastChars: {type:"String"}
}, collation);
ChannelSchema.index({ orgId: 1 });
ChannelSchema.index({ projectId: 1 });
ChannelSchema.index({ kind: 1 });
ChannelSchema.index({ active: 1 });
ChannelSchema.index({ orgId: 1, projectId: 1 });
export const ChannelModel = compileModel("Channel", ChannelSchema);
export function toChannel(doc: any) {
  return {
    ...toBase(doc, "channel"),
    orgId: doc.orgId ? String(doc.orgId) : undefined,
    projectId: doc.projectId ? String(doc.projectId) : undefined,
    name: doc.name,
    kind: doc.kind,
    chatId: doc.chatId,
    content: doc.content,
    onDelivered: doc.onDelivered,
    onFailed: doc.onFailed,
    active: doc.active,
    lastStatus: doc.lastStatus,
    lastMessage: doc.lastMessage,
    lastAt: doc.lastAt instanceof Date ? doc.lastAt.toISOString() : doc.lastAt,
    urlLastChars: doc.urlLastChars,
    secretLastChars: doc.secretLastChars
};
}
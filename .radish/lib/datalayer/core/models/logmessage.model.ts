/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     LogMessage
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
const LogMessageSchema = withBaseOptions({
  level: {type:"String",enum:["debug","info","warn","error","fatal"],default:"info"},
    message: {type:"String"},
    source: {type:"String"},
    userId: {type:Schema.Types.ObjectId},
    sessionId: {type:"String"},
    metadata: {type:Schema.Types.Mixed},
    stackTrace: {type:"String"},
    timestamp: {type:"Date",default:"now"}
}, collation);
LogMessageSchema.index({ level: 1 });
LogMessageSchema.index({ source: 1 });
LogMessageSchema.index({ timestamp: 1 });
LogMessageSchema.index({ level: 1, timestamp: 1 });
LogMessageSchema.index({ source: 1, timestamp: 1 });
LogMessageSchema.index({ userId: 1 });
export const LogMessageModel = compileModel("LogMessage", LogMessageSchema);
export function toLogMessage(doc: any) {
  return {
    ...toBase(doc, "logmessage"),
    level: doc.level,
    message: doc.message,
    source: doc.source,
    userId: doc.userId ? String(doc.userId) : undefined,
    sessionId: doc.sessionId,
    metadata: doc.metadata,
    stackTrace: doc.stackTrace,
    timestamp: doc.timestamp instanceof Date ? doc.timestamp.toISOString() : doc.timestamp
};
}
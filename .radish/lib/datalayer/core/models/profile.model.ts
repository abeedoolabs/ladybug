/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Profile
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
const ProfileSchema = withBaseOptions({
  ownerId: { type: String, index: true, required: true },
    userId: {type:Schema.Types.ObjectId,ref:"User"},
    firstName: {type:"String"},
    lastName: {type:"String"},
    avatarUrl: {type:"String"},
    bio: {type:"String"},
    street: {type:"String"},
    city: {type:"String"},
    region: {type:"String"},
    postal: {type:"String"},
    country: {type:"String"},
    timezone: {type:"String",default:"UTC"},
    locale: {type:"String",default:"en-US"},
    phone: {type:"String"},
    website: {type:"String"}
}, collation);
ProfileSchema.index({ userId: 1 }, { unique: true });
export const ProfileModel = compileModel("Profile", ProfileSchema);
export function toProfile(doc: any) {
  return {
    ...toBase(doc, "profile"),
    userId: doc.userId ? String(doc.userId) : undefined,
    firstName: doc.firstName,
    lastName: doc.lastName,
    avatarUrl: doc.avatarUrl,
    bio: doc.bio,
    street: doc.street,
    city: doc.city,
    region: doc.region,
    postal: doc.postal,
    country: doc.country,
    timezone: doc.timezone,
    locale: doc.locale,
    phone: doc.phone,
    website: doc.website
};
}
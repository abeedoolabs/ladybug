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

import { z } from "zod";

import { systemEntityBaseSchema, criteriaBaseSchema } from './common';
import type { SystemEntityBase, CriteriaBase } from './common';

// Business fields only
export const invitationFieldsSchema = z.object({
  /**
   * Address the invitation was issued to. The accept flow binds the new account to this
   * address rather than to anything the invitee types, so a forwarded link cannot be
   * redeemed under a different identity.
   */
  email: z.string(),
  /**
   * Roles granted on acceptance. Chosen by the inviting admin and stored here, not supplied
   * at accept time — otherwise redeeming a link would be a self-service route to any role.
   */
  roles: z.array(z.string()).optional(),
  /**
   * Tenancy memberships granted on acceptance, assigned to whatever the app's membership
   * field is called (orgIds, tenantId, …) — resolved at generation time, so this field stays
   * generic. Without it an invited user lands with no tenant and is denied everything, which
   * is exactly what happened in NoteHub: setup assigns the first admin an org and nothing
   * else did.
   */
  tenantIds: z.array(z.string()).optional(),
  /**
   * Invitations lapse. An account created by an admin and left to sit is a standing
   * credential nobody is tracking.
   */
  expiresAt: z.string().datetime(),
  /** Set when redeemed. Presence makes the token single-use. */
  acceptedAt: z.string().datetime().optional(),
  /** The account the invitation produced, for audit. */
  acceptedUserId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  /** Who issued it. Answers 'who let this person in' without reading logs. */
  invitedBy: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  /** Set when an admin withdraws an unredeemed invitation. */
  revokedAt: z.string().datetime().optional(),
}).strict();

// Full entity with base fields
// Base first, entity fields second: zod's merge lets the RIGHT side win, so this is what
// makes the blueprint authoritative. The previous order had the base overriding declared
// types on the READ type only — an entity declaring `status: boolean` got
// `'draft'|'published'|'archived'` here while create, update and criteria all kept
// boolean. The resulting type contradicted the blueprint AND the stored data, so a
// correct access-control check comparing `status === false` was reported as having no
// overlap and looked like a bug.
export const invitationSchema = systemEntityBaseSchema.merge(invitationFieldsSchema).strict();

export const createInvitationSchema = z.object({
  email: z.string(),
  roles: z.array(z.string()).optional(),
  tenantIds: z.array(z.string()).optional(),
  expiresAt: z.string().datetime(),
  acceptedAt: z.string().datetime().optional(),
  acceptedUserId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  invitedBy: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  revokedAt: z.string().datetime().optional(),
}).strict();

export const updateInvitationSchema = z.object({
  email: z.string().optional(),
  roles: z.array(z.string()).optional(),
  tenantIds: z.array(z.string()).optional(),
  expiresAt: z.string().datetime().optional(),
  acceptedAt: z.string().datetime().optional(),
  acceptedUserId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").nullable().optional(),
  invitedBy: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").nullable().optional(),
  revokedAt: z.string().datetime().optional(),
}).strict();

export const invitationCriteriaSchema = criteriaBaseSchema.extend({
  acceptedUserId: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
  invitedBy: z.string().regex(/^[a-f0-9]{24}$/i, "ObjectId").optional(),
}).strict();

export type InvitationFields = z.infer<typeof invitationFieldsSchema>;
export type Invitation = z.infer<typeof invitationSchema>;
export type CreateInvitation = z.infer<typeof createInvitationSchema>;
export type UpdateInvitation = z.infer<typeof updateInvitationSchema>;
export type InvitationCriteria = z.infer<typeof invitationCriteriaSchema>;

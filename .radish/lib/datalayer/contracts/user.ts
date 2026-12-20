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

import { z } from "zod";

import { entityBaseSchema, criteriaBaseSchema } from './common';
import type { EntityBase, CriteriaBase } from './common';

// Business fields only
export const userFieldsSchema = z.object({
  email: z.string(),
  displayName: z.string(),
  roles: z.array(z.string()).optional(),
  lastLoginAt: z.string().datetime().optional(),
  isActive: z.boolean().optional(),
  authProvider: z.enum(["local","ldap"]).optional(),
  /**
   * Per-user permissions held alongside roles. NOT consulted by the generated access layer —
   * a user principal resolves its permissions from roles only (core/auth/verify.ts reads
   * `permissions` off an API KEY, not off a user). An app that wants these enforced must
   * read them itself. Declared because seven apps inherited it from the builtin fork and
   * regeneration must not silently drop a populated field.
   */
  permissions: z.array(z.string()).optional(),
  registrationSource: z.string().optional(),
  tenantId: z.string().optional(),
  orgIds: z.array(z.string().regex(/^[a-f0-9]{24}$/i)).optional(),
}).strict();

// Full entity with base fields
// Base first, entity fields second: zod's merge lets the RIGHT side win, so this is what
// makes the blueprint authoritative. The previous order had the base overriding declared
// types on the READ type only — an entity declaring `status: boolean` got
// `'draft'|'published'|'archived'` here while create, update and criteria all kept
// boolean. The resulting type contradicted the blueprint AND the stored data, so a
// correct access-control check comparing `status === false` was reported as having no
// overlap and looked like a bug.
export const userSchema = entityBaseSchema.merge(userFieldsSchema).strict();

export const createUserSchema = z.object({
  email: z.string(),
  displayName: z.string(),
  roles: z.array(z.string()).optional(),
  lastLoginAt: z.string().datetime().optional(),
  isActive: z.boolean().optional(),
  authProvider: z.enum(["local","ldap"]).optional(),
  permissions: z.array(z.string()).optional(),
  registrationSource: z.string().optional(),
  tenantId: z.string().optional(),
  orgIds: z.array(z.string().regex(/^[a-f0-9]{24}$/i)).optional(),
}).strict();

export const updateUserSchema = z.object({
  email: z.string().optional(),
  displayName: z.string().optional(),
  roles: z.array(z.string()).optional(),
  lastLoginAt: z.string().datetime().optional(),
  isActive: z.boolean().optional(),
  authProvider: z.enum(["local","ldap"]).optional(),
  permissions: z.array(z.string()).optional(),
  registrationSource: z.string().optional(),
  tenantId: z.string().optional(),
  orgIds: z.array(z.string().regex(/^[a-f0-9]{24}$/i)).optional(),
}).strict();

export const userCriteriaSchema = criteriaBaseSchema.extend({
  ownerId: z.string().optional(),
  email: z.string().optional(),
  roles: z.array(z.string()).optional(),
  isActive: z.coerce.boolean().optional(),
  authProvider: z.enum(["local","ldap"]).optional(),
  orgIds: z.array(z.string().regex(/^[a-f0-9]{24}$/i)).optional(),
}).strict();

export type UserFields = z.infer<typeof userFieldsSchema>;
export type User = z.infer<typeof userSchema>;
export type CreateUser = z.infer<typeof createUserSchema>;
export type UpdateUser = z.infer<typeof updateUserSchema>;
export type UserCriteria = z.infer<typeof userCriteriaSchema>;

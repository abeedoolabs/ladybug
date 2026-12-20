/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Role
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

import { RoleModel, toRole } from "../models/role.model";
import { BaseRepo } from "./_base.repo";
import type { Role } from "../../contracts/role";
export class RoleRepo extends BaseRepo<any, Role> {
  protected model = RoleModel;
  protected toEntity = toRole;
  // Override list to provide entity-specific search fields
  async list(criteria: any = {}) {
    const searchFields: string[] = [];
    return super.list(criteria, searchFields);
}
  // Override listArchived for entity-specific filters
  async listArchived(criteria: any = {}) {
    return super.listArchived(criteria);
}
  // Override count for entity-specific filters
  async count(criteria: any = {}) {
    return super.count(criteria);
}
}
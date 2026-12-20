/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     PendingReport
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

import { PendingReportModel, toPendingReport } from "../models/pendingreport.model";
import { BaseRepo } from "./_base.repo";
import type { PendingReport } from "../../contracts/pendingreport";
export class PendingReportRepo extends BaseRepo<any, PendingReport> {
  protected model = PendingReportModel;
  protected toEntity = toPendingReport;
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
  // Get entity with encrypted fields included (for decryption purposes)
  async getWithSecrets(id: string) {
    let query = PendingReportModel.findById(id);
    query = query.select('+payloadEncrypted');
    const doc = await query.exec();
    return doc ? doc : null; // Return raw doc with encrypted fields, not transformed
}
}
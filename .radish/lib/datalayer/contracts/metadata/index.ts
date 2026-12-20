/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

// Import metadata for internal use
import { UserEntityMetadata, UserFieldsMetadata } from './user.metadata';
import { ProfileEntityMetadata, ProfileFieldsMetadata } from './profile.metadata';
import { RoleEntityMetadata, RoleFieldsMetadata } from './role.metadata';
import { ApiKeyEntityMetadata, ApiKeyFieldsMetadata } from './apikey.metadata';
import { PasswordResetTokenEntityMetadata, PasswordResetTokenFieldsMetadata } from './passwordresettoken.metadata';
import { InvitationEntityMetadata, InvitationFieldsMetadata } from './invitation.metadata';
import { SettingEntityMetadata, SettingFieldsMetadata } from './setting.metadata';
import { LogMessageEntityMetadata, LogMessageFieldsMetadata } from './logmessage.metadata';
import { ScheduledJobEntityMetadata, ScheduledJobFieldsMetadata } from './scheduledjob.metadata';
import { JobExecutionEntityMetadata, JobExecutionFieldsMetadata } from './jobexecution.metadata';
import { JobSnapshotEntityMetadata, JobSnapshotFieldsMetadata } from './jobsnapshot.metadata';
import { IdempotencyKeyEntityMetadata, IdempotencyKeyFieldsMetadata } from './idempotencykey.metadata';
import { OrgEntityMetadata, OrgFieldsMetadata } from './org.metadata';
import { ProjectEntityMetadata, ProjectFieldsMetadata } from './project.metadata';
import { BackendEntityMetadata, BackendFieldsMetadata } from './backend.metadata';
import { ChannelEntityMetadata, ChannelFieldsMetadata } from './channel.metadata';
import { ClientKeyEntityMetadata, ClientKeyFieldsMetadata } from './clientkey.metadata';
import { RoutingRuleEntityMetadata, RoutingRuleFieldsMetadata } from './routingrule.metadata';
import { DeliveryEntityMetadata, DeliveryFieldsMetadata } from './delivery.metadata';
import { PendingReportEntityMetadata, PendingReportFieldsMetadata } from './pendingreport.metadata';

// Re-export for external consumers
export * from './user.metadata';
export * from './profile.metadata';
export * from './role.metadata';
export * from './apikey.metadata';
export * from './passwordresettoken.metadata';
export * from './invitation.metadata';
export * from './setting.metadata';
export * from './logmessage.metadata';
export * from './scheduledjob.metadata';
export * from './jobexecution.metadata';
export * from './jobsnapshot.metadata';
export * from './idempotencykey.metadata';
export * from './org.metadata';
export * from './project.metadata';
export * from './backend.metadata';
export * from './channel.metadata';
export * from './clientkey.metadata';
export * from './routingrule.metadata';
export * from './delivery.metadata';
export * from './pendingreport.metadata';

/**
 * Helper functions for metadata enumeration
 * Used by admin console and other tools that need to discover entities
 */

// All entity metadata organized by entity name
export const AllEntities = {
  User: { entity: UserEntityMetadata, fields: UserFieldsMetadata },
  Profile: { entity: ProfileEntityMetadata, fields: ProfileFieldsMetadata },
  Role: { entity: RoleEntityMetadata, fields: RoleFieldsMetadata },
  ApiKey: { entity: ApiKeyEntityMetadata, fields: ApiKeyFieldsMetadata },
  PasswordResetToken: { entity: PasswordResetTokenEntityMetadata, fields: PasswordResetTokenFieldsMetadata },
  Invitation: { entity: InvitationEntityMetadata, fields: InvitationFieldsMetadata },
  Setting: { entity: SettingEntityMetadata, fields: SettingFieldsMetadata },
  LogMessage: { entity: LogMessageEntityMetadata, fields: LogMessageFieldsMetadata },
  ScheduledJob: { entity: ScheduledJobEntityMetadata, fields: ScheduledJobFieldsMetadata },
  JobExecution: { entity: JobExecutionEntityMetadata, fields: JobExecutionFieldsMetadata },
  JobSnapshot: { entity: JobSnapshotEntityMetadata, fields: JobSnapshotFieldsMetadata },
  IdempotencyKey: { entity: IdempotencyKeyEntityMetadata, fields: IdempotencyKeyFieldsMetadata },
  Org: { entity: OrgEntityMetadata, fields: OrgFieldsMetadata },
  Project: { entity: ProjectEntityMetadata, fields: ProjectFieldsMetadata },
  Backend: { entity: BackendEntityMetadata, fields: BackendFieldsMetadata },
  Channel: { entity: ChannelEntityMetadata, fields: ChannelFieldsMetadata },
  ClientKey: { entity: ClientKeyEntityMetadata, fields: ClientKeyFieldsMetadata },
  RoutingRule: { entity: RoutingRuleEntityMetadata, fields: RoutingRuleFieldsMetadata },
  Delivery: { entity: DeliveryEntityMetadata, fields: DeliveryFieldsMetadata },
  PendingReport: { entity: PendingReportEntityMetadata, fields: PendingReportFieldsMetadata }
} as const;

/**
 * Get list of all entity names
 */
export function getEntityNames(): string[] {
  return Object.keys(AllEntities);
}

/**
 * Get metadata for a specific entity
 */
export function getEntityMetadata(entityName: string) {
  return AllEntities[entityName as keyof typeof AllEntities];
}

/**
 * Get all entities with their metadata (for console/admin tools)
 */
export function getAllEntitiesMetadata() {
  return Object.entries(AllEntities).map(([name, meta]) => ({
    name,
    ...meta.entity,
    fields: meta.fields
  }));
}

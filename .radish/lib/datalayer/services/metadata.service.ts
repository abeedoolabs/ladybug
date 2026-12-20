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

import type { ServiceAuth } from '@core/auth/guard';
import { Guard } from '@core/auth/guard';
import { UserService } from './user.service';
import { ProfileService } from './profile.service';
import { RoleService } from './role.service';
import { ApiKeyService } from './apikey.service';
import { PasswordResetTokenService } from './passwordresettoken.service';
import { InvitationService } from './invitation.service';
import { SettingService } from './setting.service';
import { LogMessageService } from './logmessage.service';
import { ScheduledJobService } from './scheduledjob.service';
import { JobExecutionService } from './jobexecution.service';
import { JobSnapshotService } from './jobsnapshot.service';
import { IdempotencyKeyService } from './idempotencykey.service';
import { OrgService } from './org.service';
import { ProjectService } from './project.service';
import { BackendService } from './backend.service';
import { ChannelService } from './channel.service';
import { ClientKeyService } from './clientkey.service';
import { RoutingRuleService } from './routingrule.service';
import { DeliveryService } from './delivery.service';
import { PendingReportService } from './pendingreport.service';
/**
 * MetadataService - Provides global metadata and entity discovery
 *
 * This service follows the DRY principle - all metadata endpoints delegate here.
 * Used for: schema introspection, backup tools, dynamic UI generation, API documentation
 *
 * Note: Does not extend BaseService because it provides metadata about ALL entities,
 * not just one entity. The getEntityMetadata(entityName) method has a different signature
 * than BaseService.getEntityMetadata().
 */
export class MetadataService {
  /**
   * Telemetry attribution. The base class throws, so a service without this logs
   * `entity: "unknown"` on every call — oneTomy met ~80 identical
   * `unknown.list: Access denied` lines and had to read the generator to learn which
   * entity had refused.
   */
  protected getEntityName(): string {
    return 'metadata';
}
  protected auth: ServiceAuth;
  protected guard: Guard;
  constructor(auth: ServiceAuth) {
    this.auth = auth;
    this.guard = new Guard(auth);
}
  /**
   * Get complete metadata for all entities in the system
   * Includes entity-level metadata and all field definitions
   *
   * @returns Object with all entity metadata keyed by entity name
   */
  async getAllEntitiesMetadata(): Promise<Record<string, any>> {
    this.guard.requireSignedIn();
    const metadata: Record<string, any> = {};
    try {
      const service = new UserService(this.auth);
      metadata.User = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for User:', error);
}
    try {
      const service = new ProfileService(this.auth);
      metadata.Profile = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for Profile:', error);
}
    try {
      const service = new RoleService(this.auth);
      metadata.Role = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for Role:', error);
}
    try {
      const service = new ApiKeyService(this.auth);
      metadata.ApiKey = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for ApiKey:', error);
}
    try {
      const service = new PasswordResetTokenService(this.auth);
      metadata.PasswordResetToken = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for PasswordResetToken:', error);
}
    try {
      const service = new InvitationService(this.auth);
      metadata.Invitation = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for Invitation:', error);
}
    try {
      const service = new SettingService(this.auth);
      metadata.Setting = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for Setting:', error);
}
    try {
      const service = new LogMessageService(this.auth);
      metadata.LogMessage = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for LogMessage:', error);
}
    try {
      const service = new ScheduledJobService(this.auth);
      metadata.ScheduledJob = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for ScheduledJob:', error);
}
    try {
      const service = new JobExecutionService(this.auth);
      metadata.JobExecution = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for JobExecution:', error);
}
    try {
      const service = new JobSnapshotService(this.auth);
      metadata.JobSnapshot = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for JobSnapshot:', error);
}
    try {
      const service = new IdempotencyKeyService(this.auth);
      metadata.IdempotencyKey = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for IdempotencyKey:', error);
}
    try {
      const service = new OrgService(this.auth);
      metadata.Org = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for Org:', error);
}
    try {
      const service = new ProjectService(this.auth);
      metadata.Project = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for Project:', error);
}
    try {
      const service = new BackendService(this.auth);
      metadata.Backend = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for Backend:', error);
}
    try {
      const service = new ChannelService(this.auth);
      metadata.Channel = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for Channel:', error);
}
    try {
      const service = new ClientKeyService(this.auth);
      metadata.ClientKey = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for ClientKey:', error);
}
    try {
      const service = new RoutingRuleService(this.auth);
      metadata.RoutingRule = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for RoutingRule:', error);
}
    try {
      const service = new DeliveryService(this.auth);
      metadata.Delivery = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for Delivery:', error);
}
    try {
      const service = new PendingReportService(this.auth);
      metadata.PendingReport = await service.getAllMetadata();
} catch (error) {
      console.warn('Could not load metadata for PendingReport:', error);
}
    return metadata;
}
  /**
   * Get simplified list of entity types (for dropdowns, backup selection, etc.)
   * Lighter weight than getAllEntitiesMetadata() - only returns basic info
   *
   * @returns Array of entity info objects
   */
  async getEntityList(): Promise<Array<{
    name: string;
    label: string;
    plural: string;
    ownership: 'user' | 'system';
    endpoint: string;
}>> {
    this.guard.requireSignedIn();
    const entities = [
      {
        name: 'User',
    label: "User",
    plural: 'users',
    ownership: 'user' as 'user' | 'system',
    endpoint: '/api/v1/users'
},
      {
        name: 'Profile',
    label: "Profile",
    plural: 'profiles',
    ownership: 'user' as 'user' | 'system',
    endpoint: '/api/v1/profiles'
},
      {
        name: 'Role',
    label: "Role",
    plural: 'roles',
    ownership: 'system' as 'user' | 'system',
    endpoint: '/api/v1/roles'
},
      {
        name: 'ApiKey',
    label: "API Key",
    plural: 'apiKeys',
    ownership: 'system' as 'user' | 'system',
    endpoint: '/api/v1/apiKeys'
},
      {
        name: 'PasswordResetToken',
    label: "Password Reset Token",
    plural: 'passwordResetTokens',
    ownership: 'system' as 'user' | 'system',
    endpoint: '/api/v1/passwordResetTokens'
},
      {
        name: 'Invitation',
    label: "Invitation",
    plural: 'invitations',
    ownership: 'system' as 'user' | 'system',
    endpoint: '/api/v1/invitations'
},
      {
        name: 'Setting',
    label: "Setting",
    plural: 'settings',
    ownership: 'system' as 'user' | 'system',
    endpoint: '/api/v1/settings'
},
      {
        name: 'LogMessage',
    label: "Log Message",
    plural: 'logMessages',
    ownership: 'system' as 'user' | 'system',
    endpoint: '/api/v1/logMessages'
},
      {
        name: 'ScheduledJob',
    label: "Scheduled Job",
    plural: 'scheduledJobs',
    ownership: 'system' as 'user' | 'system',
    endpoint: '/api/v1/scheduledJobs'
},
      {
        name: 'JobExecution',
    label: "Job Execution",
    plural: 'jobExecutions',
    ownership: 'system' as 'user' | 'system',
    endpoint: '/api/v1/jobExecutions'
},
      {
        name: 'JobSnapshot',
    label: "Job Snapshot",
    plural: 'jobSnapshots',
    ownership: 'system' as 'user' | 'system',
    endpoint: '/api/v1/jobSnapshots'
},
      {
        name: 'IdempotencyKey',
    label: "Idempotency Key",
    plural: 'idempotencyKeys',
    ownership: 'system' as 'user' | 'system',
    endpoint: '/api/v1/idempotencyKeys'
},
      {
        name: 'Org',
    label: "Organisation",
    plural: 'orgs',
    ownership: 'system' as 'user' | 'system',
    endpoint: '/api/v1/orgs'
},
      {
        name: 'Project',
    label: "Project",
    plural: 'projects',
    ownership: 'system' as 'user' | 'system',
    endpoint: '/api/v1/projects'
},
      {
        name: 'Backend',
    label: "Backend",
    plural: 'backends',
    ownership: 'system' as 'user' | 'system',
    endpoint: '/api/v1/backends'
},
      {
        name: 'Channel',
    label: "Channel",
    plural: 'channels',
    ownership: 'system' as 'user' | 'system',
    endpoint: '/api/v1/channels'
},
      {
        name: 'ClientKey',
    label: "Client key",
    plural: 'client-keys',
    ownership: 'system' as 'user' | 'system',
    endpoint: '/api/v1/client-keys'
},
      {
        name: 'RoutingRule',
    label: "Routing rule",
    plural: 'routing-rules',
    ownership: 'system' as 'user' | 'system',
    endpoint: '/api/v1/routing-rules'
},
      {
        name: 'Delivery',
    label: "Delivery",
    plural: 'deliveries',
    ownership: 'system' as 'user' | 'system',
    endpoint: '/api/v1/deliveries'
},
      {
        name: 'PendingReport',
    label: "Pending report",
    plural: 'pending-reports',
    ownership: 'system' as 'user' | 'system',
    endpoint: '/api/v1/pending-reports'
}
    ];
    return entities;
}
  /**
   * Get metadata for a specific entity by name
   *
   * @param entityName - Entity name (e.g., 'Book', 'User')
   * @returns Entity metadata including fields
   */
  async getEntityMetadata(entityName: string): Promise<any> {
    this.guard.requireSignedIn();
    const allMetadata = await this.getAllEntitiesMetadata();
    if (!(entityName in allMetadata)) {
      throw new Error(`Entity '${entityName}' not found in metadata`);
}
    return allMetadata[entityName];
}
}
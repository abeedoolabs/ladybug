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

import { createServiceAuthFromLocals } from '../auth/service-auth';
// Import all services
import { UserService } from '../../services/user.service';
import { ProfileService } from '../../services/profile.service';
import { RoleService } from '../../services/role.service';
import { ApiKeyService } from '../../services/apikey.service';
import { PasswordResetTokenService } from '../../services/passwordresettoken.service';
import { InvitationService } from '../../services/invitation.service';
import { SettingService } from '../../services/setting.service';
import { LogMessageService } from '../../services/logmessage.service';
import { ScheduledJobService } from '../../services/scheduledjob.service';
import { JobExecutionService } from '../../services/jobexecution.service';
import { JobSnapshotService } from '../../services/jobsnapshot.service';
import { IdempotencyKeyService } from '../../services/idempotencykey.service';
import { OrgService } from '../../services/org.service';
import { ProjectService } from '../../services/project.service';
import { BackendService } from '../../services/backend.service';
import { ChannelService } from '../../services/channel.service';
import { ClientKeyService } from '../../services/clientkey.service';
import { RoutingRuleService } from '../../services/routingrule.service';
import { DeliveryService } from '../../services/delivery.service';
import { PendingReportService } from '../../services/pendingreport.service';
import { AuthService } from '../../services/auth.service';
import { ContentBaseService } from '../../services/content-base.service';
/**
 * Helper class for instantiating services in SvelteKit server pages
 *
 * Usage:
 * ```typescript
 * export const load: PageServerLoad = async ({ locals }) => {
 *   const services = new SvelteServices(locals.auth!);
 *   const items = await services.user.list();
 *   return { items };
 * };
 * ```
 */
export class SvelteServices {
  private serviceAuth;
  constructor(auth: App.Locals['auth']) {
    this.serviceAuth = createServiceAuthFromLocals(auth);
}
  // Generated services
  get user() { return new UserService(this.serviceAuth); }
  get profile() { return new ProfileService(this.serviceAuth); }
  get role() { return new RoleService(this.serviceAuth); }
  get apikey() { return new ApiKeyService(this.serviceAuth); }
  get passwordresettoken() { return new PasswordResetTokenService(this.serviceAuth); }
  get invitation() { return new InvitationService(this.serviceAuth); }
  get setting() { return new SettingService(this.serviceAuth); }
  get logmessage() { return new LogMessageService(this.serviceAuth); }
  get scheduledjob() { return new ScheduledJobService(this.serviceAuth); }
  get jobexecution() { return new JobExecutionService(this.serviceAuth); }
  get jobsnapshot() { return new JobSnapshotService(this.serviceAuth); }
  get idempotencykey() { return new IdempotencyKeyService(this.serviceAuth); }
  get org() { return new OrgService(this.serviceAuth); }
  get project() { return new ProjectService(this.serviceAuth); }
  get backend() { return new BackendService(this.serviceAuth); }
  get channel() { return new ChannelService(this.serviceAuth); }
  get clientkey() { return new ClientKeyService(this.serviceAuth); }
  get routingrule() { return new RoutingRuleService(this.serviceAuth); }
  get delivery() { return new DeliveryService(this.serviceAuth); }
  get pendingreport() { return new PendingReportService(this.serviceAuth); }
  // Special services
  get auth() { return new AuthService(); } // AuthService doesn't take ServiceAuth
  get content() { return new ContentBaseService(this.serviceAuth); }
}
/**
 * Quick helper function for single service usage
 *
 * Usage:
 * ```typescript
 * export const load: PageServerLoad = async ({ locals }) => {
 *   const service = createService(ConceptService, locals.auth!);
 *   const items = await service.list();
 *   return { items };
 * };
 * ```
 */
export function createService<T>(
  ServiceClass: new (auth: any) => T,
    auth: App.Locals['auth']
): T {
  const serviceAuth = createServiceAuthFromLocals(auth);
  return new ServiceClass(serviceAuth);
}
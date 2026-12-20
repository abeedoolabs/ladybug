import type { PageServerLoad } from './$types';
import { fromLocals } from '@core/auth/guard';
import { getBuildInfo } from '$lib/server/build-info';
import { UserService, ProfileService, RoleService, ApiKeyService, PasswordResetTokenService, InvitationService, SettingService, LogMessageService, ScheduledJobService, JobExecutionService, JobSnapshotService, OrgService, ProjectService, BackendService, ChannelService, ClientKeyService, RoutingRuleService, DeliveryService, PendingReportService } from '@generated/datalayer/services';

export const load: PageServerLoad = async ({ locals }) => {
  const auth = fromLocals(locals);

  // `number | undefined`, and the two returns below carry the SAME shape.
  //
  // They did not. The success branch returned `{ buildInfo, counts: { users: 3, … } }` and the
  // failure branch `{ counts: {} }`, so `data` was a union and the page's `data.buildInfo` and
  // `data.counts.users` were both errors on one member of it. And with the counts inferred as
  // exact numbers, `?? 0` on the page is a right operand TypeScript can prove unreachable —
  // which is a warning about defensive code that is actually correct, since a key is missing
  // whenever its count failed. Naming the type is what makes the page's `?? 0` honest.
  let counts: Record<string, number | undefined> = {};

  try {
    const usersCount = await new UserService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);
    const profilesCount = await new ProfileService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);
    const rolesCount = await new RoleService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);
    const apikeysCount = await new ApiKeyService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);
    const passwordresettokensCount = await new PasswordResetTokenService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);
    const invitationsCount = await new InvitationService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);
    const settingsCount = await new SettingService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);
    const logmessagesCount = await new LogMessageService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);
    const scheduledjobsCount = await new ScheduledJobService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);
    const jobexecutionsCount = await new JobExecutionService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);
    const jobsnapshotsCount = await new JobSnapshotService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);
    const orgsCount = await new OrgService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);
    const projectsCount = await new ProjectService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);
    const backendsCount = await new BackendService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);
    const channelsCount = await new ChannelService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);
    const clientKeysCount = await new ClientKeyService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);
    const routingRulesCount = await new RoutingRuleService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);
    const deliveriesCount = await new DeliveryService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);
    const pendingReportsCount = await new PendingReportService(auth).list({ limit: 1 }).then(r => r.totalCount ?? r.items?.length ?? 0).catch(() => 0);

    counts = {
      'users': usersCount,
      'profiles': profilesCount,
      'roles': rolesCount,
      'apikeys': apikeysCount,
      'passwordresettokens': passwordresettokensCount,
      'invitations': invitationsCount,
      'settings': settingsCount,
      'logmessages': logmessagesCount,
      'scheduledjobs': scheduledjobsCount,
      'jobexecutions': jobexecutionsCount,
      'jobsnapshots': jobsnapshotsCount,
      'orgs': orgsCount,
      'projects': projectsCount,
      'backends': backendsCount,
      'channels': channelsCount,
      'client-keys': clientKeysCount,
      'routing-rules': routingRulesCount,
      'deliveries': deliveriesCount,
      'pending-reports': pendingReportsCount
    };
  } catch (err: any) {
    console.error('[admin] Failed to load counts:', err.message);
  }

  return {
    // Which commit and which generator version are actually running. The first
    // question in every incident, and previously unanswerable from the panel.
    buildInfo: getBuildInfo(),
    counts
  };
};

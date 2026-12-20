import type { PageServerLoad } from './$types';
import { requireUser } from '@core/auth/route-guards';
import { BackendService, ChannelService, DeliveryService } from '@generated/datalayer/services';
import { STATUSES } from '$lib/portal';

// Active full-report channels per project: a project with one can do without a tracker.
function fullChannelCount(channels: any[]) {
  const n = new Map<string, number>();
  for (const c of channels) if (c.active !== false && c.content === 'full') n.set(String(c.projectId), (n.get(String(c.projectId)) ?? 0) + 1);
  return n;
}

export const load: PageServerLoad = async ({ locals, parent }) => {
  const auth = requireUser(locals);
  const { projects } = await parent();
  const deliveries = new DeliveryService(auth);
  const since = new Date(Date.now() - 7 * 86400_000).toISOString();

  // One count per status for the last 7 days: limit 1, read totalCount.
  const counts = await Promise.all(
    STATUSES.map((status) =>
      deliveries
        .list({ status, limit: 1, dateFrom: since, dateField: 'receivedAt' })
        .then((r) => [status, r.totalCount] as const)
        .catch(() => [status, 0] as const)
    )
  );

  const [recent, attention, backends, channels] = await Promise.all([
    deliveries.list({ limit: 8, sort: '-receivedAt' }).then((r) => r.items).catch(() => []),
    deliveries
      .list({ status: 'failed', limit: 5, sort: '-receivedAt' })
      .then((r) => r.items)
      .catch(() => []),
    new BackendService(auth).listAll({}).then((r) => r.items).catch(() => []),
    new ChannelService(auth).listAll({}).then((r) => r.items).catch(() => [])
  ]);
  const fullChannels = fullChannelCount(channels as any[]);

  const backendByProject = new Map<string, any>();
  for (const b of backends as any[]) {
    if (b.active === false) continue;
    if (!backendByProject.has(String(b.projectId))) backendByProject.set(String(b.projectId), b);
  }

  return {
    counts: Object.fromEntries(counts) as Record<string, number>,
    recent,
    failed: attention,
    projectHealth: projects.map((p) => {
      const b = backendByProject.get(p.id);
      return {
        ...p,
        provider: b?.provider ?? null,
        trackerProject: b?.trackerProject ?? null,
        check: b ? (b.lastCheckStatus ?? 'never') : null,
        checkedAt: b?.lastCheckAt ?? null,
        fullChannels: fullChannels.get(p.id) ?? 0
      };
    })
  };
};

import type { PageServerLoad } from './$types';
import { requireUser } from '@core/auth/route-guards';
import { BackendService, ChannelService, ClientKeyService } from '@generated/datalayer/services';

/** Active full-report channels per project: a project with one can do without a tracker. */
function fullChannelCount(channels: any[]) {
  const n = new Map<string, number>();
  for (const c of channels) if (c.active !== false && c.content === 'full') n.set(String(c.projectId), (n.get(String(c.projectId)) ?? 0) + 1);
  return n;
}

export const load: PageServerLoad = async ({ locals, parent }) => {
  const auth = requireUser(locals);
  const { projects } = await parent();

  const [backends, keys, channels] = await Promise.all([
    new BackendService(auth).listAll({}).then((r) => r.items).catch(() => []),
    new ClientKeyService(auth).listAll({ active: true }).then((r) => r.items).catch(() => []),
    new ChannelService(auth).listAll({}).then((r) => r.items).catch(() => [])
  ]);
  const fullChannels = fullChannelCount(channels as any[]);

  const keyCount = new Map<string, number>();
  for (const k of keys as any[]) keyCount.set(String(k.projectId), (keyCount.get(String(k.projectId)) ?? 0) + 1);
  const backendFor = new Map<string, any>();
  for (const b of backends as any[]) if (b.active !== false && !backendFor.has(String(b.projectId))) backendFor.set(String(b.projectId), b);

  return {
    rows: projects.map((p) => {
      const b = backendFor.get(p.id);
      return {
        ...p,
        keys: keyCount.get(p.id) ?? 0,
        provider: b?.provider ?? null,
        trackerProject: b?.trackerProject ?? null,
        check: b ? (b.lastCheckStatus ?? 'never') : null,
        fullChannels: fullChannels.get(p.id) ?? 0
      };
    })
  };
};

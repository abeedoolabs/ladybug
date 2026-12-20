/**
 * Posts to a project's channels. Called by the report API after each delivery and by the
 * portal's "Send test".
 *
 * Every HTTP call is rate-limited with Radish's limiter (@core/middleware/rate-limit): one
 * registered tier per channel, sized under that service's own limit (CALLS_PER_MINUTE). A
 * Telegram post with files makes one call per file, and each is charged. Radish's limiter is
 * built for inbound requests, so it is checked against the request that caused the post and
 * keys by tier and client address; see the note in report/intake.ts on what that address is
 * behind Coolify. A post over the limit is skipped and recorded on the channel, never queued.
 *
 * `auth` must already be pinned to the project's organisation.
 */
import type { RequestEvent } from '@sveltejs/kit';
import { rateLimit, registerTier } from '@core/middleware/rate-limit';
import { ChannelService } from '@generated/datalayer/services';
import { setChannelResult } from '$lib/server/server-owned';
import { CALLS_PER_MINUTE, ChannelError, callsFor, sendNotice, type ChannelContent, type ChannelKind, type Notice } from './send';

export interface ChannelRow {
  id: string;
  orgId: string;
  name: string;
  kind: ChannelKind;
  content: ChannelContent;
  chatId?: string;
  onDelivered: boolean;
  onFailed: boolean;
}

export const toChannelRow = (c: any): ChannelRow => ({
  id: String(c.id),
  orgId: String(c.orgId),
  name: String(c.name ?? ''),
  kind: c.kind,
  content: c.content === 'full' ? 'full' : 'alert',
  chatId: c.chatId ?? undefined,
  onDelivered: c.onDelivered !== false,
  onFailed: c.onFailed !== false
});

/** A project's active channels. */
export async function activeChannels(auth: any, projectId: string): Promise<ChannelRow[]> {
  const { items } = await new ChannelService(auth).listAll({ projectId });
  return (items as any[]).filter((c) => c.active !== false).map(toChannelRow);
}

/** Send one Notice to one channel, recording the outcome on it. Never throws. */
export async function sendToChannel(
  event: RequestEvent,
  auth: any,
  channel: ChannelRow,
  notice: Notice
): Promise<{ ok: boolean; message: string }> {
  let result: { ok: boolean; message: string };
  const tier = `channel:${channel.id}`;
  const limit = CALLS_PER_MINUTE[channel.kind];
  registerTier(tier, { maxRequests: limit, windowMs: 60_000 });
  let limited = false;
  for (let i = callsFor(channel.kind, notice); i > 0 && !limited; i--) limited = Boolean(rateLimit(event, tier));
  if (limited) {
    result = { ok: false, message: `Skipped: more than ${limit} calls a minute to this channel.` };
  } else {
    try {
      const svc = new ChannelService(auth);
      // getDecryptedKey reads by id with no access check of its own, so it is only called on
      // a channel the caller was just given by the tenant-scoped service.
      const [url, secret] = await Promise.all([svc.getDecryptedKey(channel.id, 'url'), svc.getDecryptedKey(channel.id, 'secret')]);
      await sendNotice({ kind: channel.kind, url, secret, chatId: channel.chatId }, notice);
      result = { ok: true, message: notice.event === 'test' ? 'Test sent.' : notice.report ? 'Report posted.' : 'Alert sent.' };
    } catch (err) {
      result = { ok: false, message: err instanceof ChannelError ? err.message : 'Unexpected error while sending.' };
      if (!(err instanceof ChannelError)) console.error(`channel ${channel.id} crashed`, err);
    }
  }
  await setChannelResult(channel, result).catch(() => {});
  console.log(`channel ${result.ok ? 'ok' : 'failed'} ${channel.kind} ${channel.id}${result.ok ? '' : `: ${result.message}`}`);
  return result;
}

/** Post the full report to these channels. Returns the names that took it, and what failed. */
export async function postReport(
  event: RequestEvent,
  auth: any,
  channels: ChannelRow[],
  notice: Notice
): Promise<{ posted: string[]; errors: string[] }> {
  const results = await Promise.all(channels.map((c) => sendToChannel(event, auth, c, notice)));
  return {
    posted: channels.filter((_, i) => results[i].ok).map((c) => c.name),
    errors: channels.flatMap((c, i) => (results[i].ok ? [] : [`${c.name}: ${results[i].message}`]))
  };
}

/** Alert the channels that want this outcome. `notice` must carry no report. Never throws. */
export async function alertChannels(event: RequestEvent, auth: any, channels: ChannelRow[], notice: Notice): Promise<void> {
  const failed = notice.event === 'report.failed';
  const wanted = channels.filter((c) => (failed ? c.onFailed : c.content === 'alert' && c.onDelivered));
  await Promise.all(wanted.map((c) => sendToChannel(event, auth, c, { ...notice, report: undefined })));
}

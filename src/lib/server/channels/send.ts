/**
 * Channels: what each kind posts, and how. Pure apart from the injected fetch, which
 * defaults to trackedFetchLabelled: Radish telemetry's external-call metric (service
 * "channel-<kind>"), labelled by host, because for Slack, Discord and Telegram the URL path
 * is the credential. Tests pass a fake.
 *
 * A channel posts one of two things:
 *  - an alert: headline, title, kind, severity, reporter, the issue link. Built from what the
 *    Delivery records.
 *  - the full report: the alert plus the description, context, labels and, where the
 *    service can carry files, the screenshot and attachments. Only `notice.report` carries
 *    these; it is never stored.
 *
 * Report text is untrusted. Each kind neutralises it for its own format:
 *  - Slack: & < > escaped, so text cannot become a link, a mention or <!channel>.
 *  - Discord: markdown escaped, and allowed_mentions empty, so @everyone stays text.
 *  - Telegram: plain text (no parse_mode), so nothing in it is markup.
 *  - Webhook: JSON, signed; the receiver decides what to trust.
 */
import { createHmac, randomBytes } from 'node:crypto';
import { trackedFetchLabelled } from '../tracked-fetch';
import type { Attachment } from '../report/normalize';

export const CHANNEL_KINDS = ['webhook', 'slack', 'discord', 'telegram'] as const;
export type ChannelKind = (typeof CHANNEL_KINDS)[number];
export const CHANNEL_CONTENT = ['full', 'alert'] as const;
export type ChannelContent = (typeof CHANNEL_CONTENT)[number];
export type NoticeEvent = 'report.delivered' | 'report.failed' | 'test';

/** The report itself, for channels that post it in full. */
export interface FullReport {
  description: string;
  context: Record<string, string>;
  labels: string[];
  screenshot?: Attachment;
  attachments: Attachment[];
}

/** What a channel is sent. `report` is present only for a full post. */
export interface Notice {
  event: NoticeEvent;
  project: { id: string; slug: string; name: string };
  delivery: {
    id: string;
    /** The delivery in the portal, when this install knows its own address. */
    portalUrl?: string;
    receivedAt: string;
    kind: string;
    severity?: string;
    area?: string;
    title: string;
    reporter: { type: string; agent?: string };
    status: 'delivered' | 'failed' | 'test';
    issue?: { ref: string; url: string };
    error?: string;
  };
  report?: FullReport;
}

export interface ChannelTarget {
  kind: ChannelKind;
  url?: string | null;
  secret?: string | null;
  chatId?: string | null;
}

/** A failed send. The message names the service and status, never the URL or the token. */
export class ChannelError extends Error {}

type FetchImpl = typeof fetch;
const TIMEOUT_MS = 15_000;

/** Discord's per-message upload limit for a server without boosts, and its file count. */
export const DISCORD_FILE_BYTES = 10 * 1024 * 1024;
const DISCORD_FILES = 10;

/** A new webhook signing secret: shown once, stored encrypted. */
export function newSigningSecret(): string {
  return 'whsec_' + randomBytes(24).toString('base64url');
}

// ── validation ──────────────────────────────────────────────────────────────

const SLACK = /^https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9/_-]+$/;
const DISCORD = /^https:\/\/(?:discord\.com|discordapp\.com|ptb\.discord\.com|canary\.discord\.com)\/api\/webhooks\/\d+\/[A-Za-z0-9_-]+$/;
const TELEGRAM_TOKEN = /^\d+:[A-Za-z0-9_-]{30,}$/;
const TELEGRAM_CHAT = /^(-?\d+|@[A-Za-z0-9_]{5,})$/;

/** Problems with a channel's settings, as a sentence for the form, or null. */
export function checkTarget(t: ChannelTarget, { secretRequired = true } = {}): string | null {
  const url = (t.url ?? '').trim();
  switch (t.kind) {
    case 'slack':
      return SLACK.test(url) ? null : 'A Slack incoming-webhook URL starts with https://hooks.slack.com/services/.';
    case 'discord':
      return DISCORD.test(url) ? null : 'A Discord webhook URL looks like https://discord.com/api/webhooks/<id>/<token>.';
    case 'telegram':
      if (secretRequired && !TELEGRAM_TOKEN.test((t.secret ?? '').trim())) return 'The bot token from @BotFather looks like 123456789:AA…';
      return TELEGRAM_CHAT.test((t.chatId ?? '').trim()) ? null : 'The chat ID is a number (groups start with -100) or a @channelname.';
    case 'webhook':
      try {
        const u = new URL(url);
        if (u.protocol !== 'https:' && u.protocol !== 'http:') return 'The webhook URL must be http or https.';
        if (u.username || u.password) return 'Put credentials in the signing secret, not the URL.';
        return null;
      } catch {
        return 'Enter the full webhook URL, e.g. https://example.com/hooks/ladybug.';
      }
  }
}

// ── message text ────────────────────────────────────────────────────────────

const slackEscape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const discordEscape = (s: string) => s.replace(/([\\*_~`|>[\]()#-])/g, '\\$1');
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

function facts(n: Notice): string {
  const d = n.delivery;
  return [
    d.kind,
    d.severity,
    d.area && `area ${d.area}`,
    d.reporter.type === 'agent' ? `agent${d.reporter.agent ? ` (${d.reporter.agent})` : ''}` : null
  ]
    .filter(Boolean)
    .join(' · ');
}

function headline(n: Notice): string {
  if (n.event === 'test') return `Test from Ladybug for ${n.project.name}`;
  if (n.event === 'report.failed') return `Ladybug could not file a report for ${n.project.name}`;
  return n.delivery.issue ? `New issue in ${n.project.name}` : `New report for ${n.project.name}`;
}

const files = (r?: FullReport) => (r ? [...(r.screenshot ? [r.screenshot] : []), ...r.attachments] : []);
const contextLines = (r: FullReport) => Object.entries(r.context).map(([k, v]) => `${k}: ${v}`);

function slackBody(n: Notice) {
  const d = n.delivery;
  const r = n.report;
  const issue = d.issue ? `<${d.issue.url}|${slackEscape(d.issue.ref)}> ` : '';
  const lines = [`*${slackEscape(headline(n))}*`, `${issue}${slackEscape(d.title)}`, slackEscape(facts(n))];
  if (d.error) lines.push(`Error: ${slackEscape(d.error)}`);
  if (r) {
    if (r.labels.length) lines.push(`Labels: ${slackEscape(r.labels.join(', '))}`);
    lines.push('', slackEscape(r.description || '(no description)'));
    if (Object.keys(r.context).length) lines.push('', ...contextLines(r).map(slackEscape));
    const left = files(r);
    // Incoming webhooks post text only; uploading needs a bot token.
    if (left.length) lines.push('', `_Not attached (Slack webhooks cannot carry files): ${slackEscape(left.map((f) => f.name).join(', '))}_`);
  }
  if (d.portalUrl) lines.push(`<${d.portalUrl}|View in Ladybug>`);
  return { text: lines.join('\n').replace(/\n{3,}/g, '\n\n'), unfurl_links: false, unfurl_media: false };
}

/** Which files fit in one Discord message: in order, within the size and count limits. */
export function discordFiles(r?: FullReport): { sent: Attachment[]; left: Attachment[] } {
  const sent: Attachment[] = [];
  const left: Attachment[] = [];
  let total = 0;
  for (const f of files(r)) {
    if (sent.length < DISCORD_FILES && total + f.bytes.byteLength <= DISCORD_FILE_BYTES) {
      sent.push(f);
      total += f.bytes.byteLength;
    } else left.push(f);
  }
  return { sent, left };
}

function discordBody(n: Notice, left: Attachment[], screenshotSent: boolean) {
  const d = n.delivery;
  const r = n.report;
  const issue = d.issue ? `[${discordEscape(d.issue.ref)}](<${d.issue.url}>) ` : '';
  const lines = [`**${discordEscape(headline(n))}**`, `${issue}${discordEscape(d.title)}`, discordEscape(facts(n))];
  if (d.error) lines.push(`Error: ${discordEscape(d.error)}`);
  if (r?.labels.length) lines.push(`Labels: ${discordEscape(r.labels.join(', '))}`);
  if (left.length) lines.push(`_Not attached (over Discord's limit): ${discordEscape(left.map((f) => f.name).join(', '))}_`);
  if (d.portalUrl) lines.push(`[View in Ladybug](<${d.portalUrl}>)`);
  const body: Record<string, unknown> = {
    content: cut(lines.filter(Boolean).join('\n'), 2000),
    // allowed_mentions: none — report text must never ping anyone.
    allowed_mentions: { parse: [] }
  };
  if (r) {
    body.embeds = [
      {
        title: cut(d.title, 256),
        ...(d.issue ? { url: d.issue.url } : {}),
        description: cut(discordEscape(r.description || '(no description)'), 4096),
        fields: Object.entries(r.context)
          .slice(0, 25)
          .map(([k, v]) => ({ name: cut(k, 256), value: cut(discordEscape(v), 1024), inline: true })),
        ...(screenshotSent && r.screenshot ? { image: { url: `attachment://${r.screenshot.name}` } } : {})
      }
    ];
  }
  return body;
}

function telegramText(n: Notice): string {
  const d = n.delivery;
  const r = n.report;
  const head = [headline(n), `${d.issue ? `${d.issue.ref} ` : ''}${d.title}`, facts(n)];
  if (d.issue) head.push(d.issue.url);
  if (d.error) head.push(`Error: ${d.error}`);
  if (r?.labels.length) head.push(`Labels: ${r.labels.join(', ')}`);
  const tail: string[] = [];
  if (r && Object.keys(r.context).length) tail.push('', ...contextLines(r));
  if (d.portalUrl) tail.push('', d.portalUrl);
  const fixed = head.filter(Boolean).join('\n') + tail.join('\n');
  if (!r) return cut(fixed, 4096);
  // The description gives way first: the message limit is 4096 characters.
  const room = 4096 - fixed.length - 2;
  return [head.filter(Boolean).join('\n'), '', cut(r.description || '(no description)', Math.max(0, room))].join('\n') + tail.join('\n');
}

const b64 = (a: Attachment) => ({ name: a.name, type: a.type, data: Buffer.from(a.bytes).toString('base64') });

/** The webhook body: the Notice, with the time it was sent; files base64 as in the request. */
export function webhookBody(n: Notice, sentAt: string) {
  return {
    event: n.event,
    sentAt,
    project: n.project,
    delivery: n.delivery,
    ...(n.report
      ? {
          report: {
            description: n.report.description,
            context: n.report.context,
            labels: n.report.labels,
            ...(n.report.screenshot ? { screenshot: b64(n.report.screenshot) } : {}),
            attachments: n.report.attachments.map(b64)
          }
        }
      : {})
  };
}

/**
 * `Ladybug-Signature: v1=<hex>`, an HMAC-SHA256 with the channel's secret over
 * `<timestamp>.<raw body>`, where the timestamp is the `Ladybug-Timestamp` header (Unix
 * seconds). Receivers recompute it and reject old timestamps, which stops replays.
 */
export function signWebhook(secret: string, timestamp: string, body: string): string {
  return 'v1=' + createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
}

// ── sending ─────────────────────────────────────────────────────────────────

/** What telemetry records instead of the path: the host, and for Telegram the API method. */
export function endpointLabel(kind: ChannelKind, url: string): string {
  try {
    const u = new URL(url);
    return kind === 'telegram' ? `${u.host}/${u.pathname.split('/').pop()}` : u.host;
  } catch {
    return kind;
  }
}

/** HTTP calls a send makes, so the caller can charge each one to the channel's rate limit. */
export function callsFor(kind: ChannelKind, n: Notice): number {
  return kind === 'telegram' ? 1 + files(n.report).length : 1;
}

const blob = (a: Attachment) => new Blob([new Uint8Array(a.bytes)], { type: a.type || 'application/octet-stream' });

async function post(fetchImpl: FetchImpl, service: string, url: string, body: string | FormData, headers: Record<string, string> = {}) {
  let res: Response;
  try {
    res = await fetchImpl(url, {
      method: 'POST',
      headers: { ...(typeof body === 'string' ? { 'content-type': 'application/json' } : {}), 'user-agent': 'ladybug', ...headers },
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      redirect: 'error'
    });
  } catch (err: any) {
    throw new ChannelError(err?.name === 'TimeoutError' ? `${service}: no answer within ${TIMEOUT_MS / 1000}s` : `${service}: ${err?.cause?.code || 'unreachable'}`);
  }
  if (!res.ok) {
    const retry = res.headers.get('retry-after');
    throw new ChannelError(`${service}: HTTP ${res.status}${res.status === 429 && retry ? `, retry after ${retry}s` : ''}`);
  }
}

export async function sendNotice(
  target: ChannelTarget,
  n: Notice,
  fetchImpl: FetchImpl = ((url: string, init?: RequestInit) =>
    trackedFetchLabelled(`channel-${target.kind}`, endpointLabel(target.kind, url), url, init)) as FetchImpl
): Promise<void> {
  const problem = checkTarget(target);
  if (problem) throw new ChannelError(problem);
  switch (target.kind) {
    case 'slack':
      return post(fetchImpl, 'Slack', target.url!.trim(), JSON.stringify(slackBody(n)));

    case 'discord': {
      const { sent, left } = discordFiles(n.report);
      const payload = JSON.stringify(discordBody(n, left, sent.some((f) => f === n.report?.screenshot)));
      if (!sent.length) return post(fetchImpl, 'Discord', target.url!.trim(), payload);
      const form = new FormData();
      form.append('payload_json', payload);
      sent.forEach((f, i) => form.append(`files[${i}]`, blob(f), f.name));
      return post(fetchImpl, 'Discord', target.url!.trim(), form);
    }

    case 'telegram': {
      const api = `https://api.telegram.org/bot${target.secret!.trim()}`;
      const chatId = target.chatId!.trim();
      // No parse_mode: plain text, so nothing in the report is markup.
      await post(fetchImpl, 'Telegram', `${api}/sendMessage`, JSON.stringify({ chat_id: chatId, text: telegramText(n), link_preview_options: { is_disabled: true } }));
      for (const f of files(n.report)) {
        const photo = f === n.report?.screenshot;
        const form = new FormData();
        form.append('chat_id', chatId);
        form.append(photo ? 'photo' : 'document', blob(f), f.name);
        await post(fetchImpl, 'Telegram', `${api}/${photo ? 'sendPhoto' : 'sendDocument'}`, form);
      }
      return;
    }

    case 'webhook': {
      const sentAt = new Date().toISOString();
      const body = JSON.stringify(webhookBody(n, sentAt));
      const ts = String(Math.floor(Date.parse(sentAt) / 1000));
      const headers: Record<string, string> = {
        'ladybug-event': n.event,
        'ladybug-delivery': n.delivery.id,
        'ladybug-timestamp': ts
      };
      if (target.secret) headers['ladybug-signature'] = signWebhook(target.secret, ts, body);
      return post(fetchImpl, 'Webhook', target.url!.trim(), body, headers);
    }
  }
}

/** Calls per minute, kept under each service's own limit (Slack ~1/s, Discord 30/min, Telegram 20/min in a group). */
export const CALLS_PER_MINUTE: Record<ChannelKind, number> = { slack: 50, discord: 25, telegram: 18, webhook: 120 };

/**
 * The report API: one handler behind POST /v1/reports and the legacy /v1/feedback and
 * /v1/report routes.
 *
 * Order matters and follows the relay: authenticate and rate-check BEFORE reading the body,
 * so an unknown or over-limit caller costs one hash lookup, not 9 MB of upload.
 *
 * Auth. A report carries a client key and no user, which is the docs' "webhook handler (no
 * user)" case (.radish/docs/datalayer/auth.md, "When to use"), so the services run as
 * `systemAuth({ tenantId })` pinned to the key's own organisation, never `allTenants`.
 * Every record touched is the key's own project's. The key itself is found by hash first
 * (server-owned.ts), because until then there is no tenant to pin.
 *
 * Rate limits use Radish's limiter (@core/middleware/rate-limit): one registered tier per
 * client key, sized from its `ratePerHour`, and a daily tier for everything. The limiter keys
 * a window by tier and client address. Behind a proxy that does not forward the address
 * (adapter-node without ADDRESS_HEADER), every caller shares one address, and the tiers act
 * as "per key" and "all reports" like the relay's; with the real address forwarded they become
 * "per key per address" and "per address per day".
 *
 * Destinations. A project files into its tracker (a Backend) and/or posts to channels. With a
 * tracker, the tracker decides the answer: 201, or 502 and safe to send again. Channels that
 * take full reports post after filing, with the issue link, so a retried 502 never posts a
 * report twice. Without a tracker, the full-report channels are the record, and the report is
 * delivered when at least one takes it. Alert channels hear about each outcome either way.
 *
 * Logs carry status lines only: never descriptions, screenshots, attachments or keys.
 */
import { createHash } from 'node:crypto';
import type { RequestEvent } from '@sveltejs/kit';
import { rateLimit, registerTier } from '@core/middleware/rate-limit';
import {
  BackendService,
  DeliveryService,
  ProjectService,
  RoutingRuleService,
  systemAuth
} from '@generated/datalayer/services';
import { findClientKeyByHash, touchClientKey } from '$lib/server/server-owned';
import { absoluteUrl } from '@core/util/public-url';
import { activeChannels, alertChannels, postReport, type ChannelRow } from '$lib/server/channels/dispatch';
import type { FullReport, Notice } from '$lib/server/channels/send';
import { openTracker, TrackerError, type FiledIssue } from '$lib/server/trackers';
import { LIMITS, normalizeReport, ReportError, type Format, type Report } from './normalize';
import { applyRules, issueBody, issueLabels, issueTitle, type Uploaded } from './compose';

const HOUR = 3_600_000;
const REPORTS_PER_DAY = Number(process.env.LADYBUG_REPORTS_PER_DAY || 500);
registerTier('report-daily', { maxRequests: REPORTS_PER_DAY, windowMs: 24 * HOUR });

type ClientKey = NonNullable<Awaited<ReturnType<typeof findClientKeyByHash>>>;

function reply(status: number, body: object, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers }
  });
}

const fail = (status: number, error: string, extra: object = {}, headers?: Record<string, string>) =>
  reply(status, { ok: false, error, ...extra }, headers);

function bearer(request: Request): string {
  const h = request.headers.get('authorization') ?? '';
  return h.startsWith('Bearer ') ? h.slice(7).trim() : '';
}

const normalOrigin = (o: string) => o.trim().replace(/\/+$/, '').toLowerCase();

/** CORS for browser (web) keys: echo the origin only when the key lists it. */
function corsFor(key: ClientKey, origin: string | null): Record<string, string> | null {
  if (key.kind !== 'web') return {};
  if (!origin) return null;
  const allowed = key.allowedOrigins.map(normalOrigin);
  if (!allowed.includes(normalOrigin(origin))) return null;
  return { 'access-control-allow-origin': origin, vary: 'Origin' };
}

/** The preflight cannot carry the key, so it allows the request shape; the POST decides. */
export function preflight(event: RequestEvent): Response {
  const origin = event.request.headers.get('origin');
  return new Response(null, {
    status: 204,
    headers: {
      ...(origin ? { 'access-control-allow-origin': origin, vary: 'Origin' } : {}),
      'access-control-allow-methods': 'POST, OPTIONS',
      'access-control-allow-headers': 'authorization, content-type',
      'access-control-max-age': '600'
    }
  });
}

/** JSON body, refused once it passes the cap rather than after it has all arrived. */
async function readJson(request: Request): Promise<unknown> {
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > LIMITS.bodyBytes) throw new ReportError(413, 'too large');
  if (!request.body) throw new ReportError(400, 'bad json');
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > LIMITS.bodyBytes) {
      await reader.cancel().catch(() => {});
      throw new ReportError(413, 'too large');
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new ReportError(400, 'bad json');
  }
}

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

async function fileIssue(
  backend: any,
  token: string,
  key: ClientKey,
  report: Report,
  labels: string[],
  routed: ReturnType<typeof applyRules>,
  title: string,
  deliveryId: string
): Promise<FiledIssue> {
  const tracker = openTracker(backend, token);
  const screenshot: Uploaded | undefined = report.screenshot
    ? { name: report.screenshot.name, markdown: await tracker.upload(report.screenshot.bytes, report.screenshot.name, report.screenshot.type) }
    : undefined;
  const attachments: Uploaded[] = [];
  for (const a of report.attachments) {
    attachments.push({ name: a.name, markdown: await tracker.upload(a.bytes, a.name, a.type) });
  }
  return tracker.create({
    title,
    body: issueBody(report, { screenshot, attachments, clientName: key.name, deliveryId }),
    labels,
    assignee: routed.assignee || undefined
  });
}

/** The Notice for a delivery's outcome. Only `full` carries the report itself. */
function noticeFor(
  outcome: 'delivered' | 'failed',
  project: any,
  deliveryId: string,
  report: Report,
  title: string,
  extra: { issue?: FiledIssue; error?: string; full?: FullReport }
): Notice {
  let portalUrl: string | undefined;
  try {
    portalUrl = absoluteUrl(`/deliveries/${deliveryId}`, 'notification');
  } catch {
    // No ORIGIN configured: the notice goes without a portal link rather than a guessed one.
  }
  return {
    event: outcome === 'delivered' ? 'report.delivered' : 'report.failed',
    project: { id: String(project.id), slug: String(project.slug), name: String(project.name) },
    delivery: {
      id: deliveryId,
      portalUrl,
      receivedAt: new Date().toISOString(),
      kind: report.kind,
      severity: report.severity,
      area: report.area || undefined,
      title,
      reporter: { type: report.reporter.type, agent: report.reporter.agent || undefined },
      status: outcome,
      issue: extra.issue ? { ref: extra.issue.ref, url: extra.issue.url } : undefined,
      error: extra.error
    },
    ...(extra.full ? { report: extra.full } : {})
  };
}

export async function receiveReport(event: RequestEvent, format: Format): Promise<Response> {
  const presented = bearer(event.request);
  const key = presented ? await findClientKeyByHash(presented) : null;
  if (!key || !key.active || (key.expiresAt && key.expiresAt.getTime() <= Date.now())) {
    console.log('report 401');
    return fail(401, 'unauthorized');
  }

  const cors = corsFor(key, event.request.headers.get('origin'));
  if (!cors) {
    console.log(`report 403 origin ${key.name}`);
    return fail(403, 'origin not allowed for this key');
  }

  registerTier(`report-key:${key.id}`, { maxRequests: Math.max(1, key.ratePerHour), windowMs: HOUR });
  const limited = rateLimit(event, `report-key:${key.id}`) ?? rateLimit(event, 'report-daily');
  if (limited) {
    console.log(`report 429 ${key.name}`);
    return fail(429, 'too many reports, try later', {}, { ...cors, 'retry-after': limited.headers.get('retry-after') ?? '3600' });
  }

  let report: Report;
  try {
    report = normalizeReport(await readJson(event.request), format);
  } catch (err) {
    if (err instanceof ReportError) {
      console.log(`report ${err.status} ${key.name}`);
      return fail(err.status, err.message, {}, cors);
    }
    throw err;
  }

  const auth = systemAuth({ tenantId: key.orgId });
  const project: any = await new ProjectService(auth).get(key.projectId).catch(() => null);
  if (!project || project.active === false) {
    console.log(`report 403 project-inactive ${key.name}`);
    return fail(403, 'this project is not accepting reports', {}, cors);
  }

  const [backends, rules, channels] = await Promise.all([
    new BackendService(auth).listAll({ projectId: key.projectId }).then((r) => r.items as any[]),
    new RoutingRuleService(auth).listAll({ projectId: key.projectId }).then((r) => r.items as any[]),
    activeChannels(auth, key.projectId)
  ]);
  const backend = backends.find((b) => b.active !== false);
  const full = channels.filter((c) => c.content === 'full');
  const routed = applyRules(rules, report);
  const title = issueTitle(report, [key.titlePrefix, routed.titlePrefix]);
  const labels = issueLabels(report, key.labels, backend?.defaultLabels ?? [], routed.labels);
  const fullReport: FullReport = {
    description: report.description,
    context: report.context,
    labels,
    screenshot: report.screenshot,
    attachments: report.attachments
  };

  const deliveries = new DeliveryService(auth);
  const delivery: any = await deliveries.create({
    projectId: key.projectId,
    clientKeyId: key.id,
    receivedAt: new Date().toISOString(),
    reporterType: report.reporter.type,
    ...(report.reporter.agent ? { reporterAgent: report.reporter.agent } : {}),
    kind: report.kind,
    ...(report.area ? { area: report.area } : {}),
    ...(report.severity ? { severity: report.severity } : {}),
    title,
    ...(report.dedupeKey ? { dedupeKeyHash: sha256(`${key.projectId}:${report.dedupeKey}`) } : {}),
    status: 'pending',
    attempts: 0
  });
  const id = String(delivery.id);
  await touchClientKey(key).catch(() => {});
  const notice = (outcome: 'delivered' | 'failed', extra: Parameters<typeof noticeFor>[5]) =>
    noticeFor(outcome, project, id, report, title, extra);

  const failed = async (message: string, alerts: ChannelRow[]) => {
    await deliveries.update(id, { status: 'failed', attempts: 1, error: message.slice(0, 500) }).catch(() => {});
    console.log(`report 502 ${key.name} ${id}: ${message}`);
    // Not awaited: the reporter's answer never waits on Slack.
    void alertChannels(event, auth, alerts, notice('failed', { error: message }));
    return fail(502, 'could not file the issue', { id, status: 'failed' }, cors);
  };

  // ── No tracker: the full-report channels are the record. ──
  if (!backend) {
    if (!full.length) return failed('no destination: connect a tracker or add a channel that posts full reports', channels);
    const { posted, errors } = await postReport(event, auth, full, notice('delivered', { full: fullReport }));
    if (!posted.length) return failed(errors.join('; ') || 'no channel took the report', channels.filter((c) => c.content === 'alert'));
    await deliveries
      .update(id, { status: 'delivered', attempts: 1, postedTo: posted, ...(errors.length ? { error: errors.join('; ').slice(0, 500) } : {}) })
      .catch((err) => console.error(`report ${id}: posted but could not record it`, err));
    console.log(`report 201 ${key.name} posted ${posted.length} ${id}`);
    void alertChannels(event, auth, channels, notice('delivered', {}));
    // No issue to point at. Legacy clients that require an issue number need a tracker.
    return format === 'legacy'
      ? reply(201, { ok: true, id, issue: null, url: null }, cors)
      : reply(201, { ok: true, id, status: 'delivered', issue: null, posted: posted.length }, cors);
  }

  // ── A tracker: it decides the answer. ──
  let issue: FiledIssue;
  try {
    const token = await new BackendService(auth).getDecryptedKey(String(backend.id), 'token');
    if (!token) throw new TrackerError('the backend has no token');
    issue = await fileIssue(backend, token, key, report, labels, routed, title, id);
  } catch (err) {
    const message = err instanceof TrackerError ? err.message : 'unexpected error while filing';
    if (!(err instanceof TrackerError)) console.error('report filing crashed', err);
    return failed(message, channels);
  }

  await deliveries
    .update(id, { status: 'delivered', attempts: 1, issueRef: issue.ref, ...(issue.url ? { issueUrl: issue.url } : {}) })
    .catch((err) => console.error(`report ${id}: filed ${issue.ref} but could not record it`, err));
  console.log(`report 201 ${key.name} ${issue.ref} ${id}`);

  // Not awaited: the reporter's answer never waits on Slack.
  void (async () => {
    if (full.length) {
      const { posted, errors } = await postReport(event, auth, full, notice('delivered', { issue, full: fullReport }));
      const recorded = {
        ...(posted.length ? { postedTo: posted } : {}),
        ...(errors.length ? { error: errors.join('; ').slice(0, 500) } : {})
      };
      if (Object.keys(recorded).length) await deliveries.update(id, recorded).catch(() => {});
    }
    await alertChannels(event, auth, channels, notice('delivered', { issue }));
  })().catch((err) => console.error(`report ${id}: channel posts crashed`, err));

  // The legacy shape is what installed iOS builds check: status 201 and `issue` a number.
  return format === 'legacy'
    ? reply(201, { ok: true, id, issue: issue.number, url: issue.url }, cors)
    : reply(201, { ok: true, id, status: 'delivered', issue: { ref: issue.ref, url: issue.url } }, cors);
}

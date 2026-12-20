/**
 * Turns a report request body into one shape, whichever route it came in on.
 *
 * Two request formats are accepted:
 *  - `v1`, spec §5, on POST /v1/reports.
 *  - `legacy`, the Adventure Mesh relay's, on POST /v1/feedback and /v1/report. Installed iOS
 *    builds and bench tools send it, so it stays lenient where the relay was lenient: an
 *    unknown kind becomes `feedback`, an empty description is allowed, and `report` (text)
 *    becomes a diagnostics.txt attachment.
 *
 * Nothing here touches the database or the network, so it is tested on its own.
 */

export const LIMITS = {
  bodyBytes: 9 * 1024 * 1024,
  imageBytes: 6 * 1024 * 1024,
  attachmentBytes: 6 * 1024 * 1024,
  attachments: 5,
  descChars: 4000,
  titleChars: 200,
  reportChars: 200_000,
  contextChars: 80,
  urlChars: 500,
  areaChars: 60,
  agentChars: 80,
  dedupeChars: 200
};

export const KINDS = ['bug', 'ui', 'feedback', 'idea'] as const;
export const SEVERITIES = ['low', 'medium', 'high', 'critical'] as const;
export type Kind = (typeof KINDS)[number];
export type Severity = (typeof SEVERITIES)[number];
export type Format = 'v1' | 'legacy';

export interface Attachment {
  name: string;
  type: string;
  bytes: Uint8Array;
}

export interface Report {
  kind: Kind;
  title: string;
  description: string;
  area: string;
  severity?: Severity;
  reporter: { type: 'human' | 'agent'; agent: string };
  dedupeKey: string;
  screenshot?: Attachment;
  attachments: Attachment[];
  context: Record<string, string>;
}

/** A rejection the client caused. The message is safe to send back: it never quotes content. */
export class ReportError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

const CONTEXT_KEYS = ['app', 'build', 'device', 'os', 'screen', 'url'] as const;

const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v));
const clip = (v: unknown, max: number) => str(v).trim().slice(0, max);

function decodeBase64(data: unknown, what: string): Buffer {
  const s = str(data).replace(/^data:[^,]*,/, '');
  if (!s) throw new ReportError(400, `${what} is empty`);
  return Buffer.from(s, 'base64');
}

/** PNG or JPEG, decided by magic bytes, never by what the client says it sent. */
export function readScreenshot(data: unknown): Attachment {
  const bytes = decodeBase64(data, 'screenshot');
  if (bytes.length > LIMITS.imageBytes) throw new ReportError(413, 'screenshot too large');
  const png = bytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  const jpg = bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  if (!png && !jpg) throw new ReportError(400, 'screenshot must be PNG or JPEG');
  return png
    ? { name: 'screenshot.png', type: 'image/png', bytes }
    : { name: 'screenshot.jpg', type: 'image/jpeg', bytes };
}

/** A file name a tracker can show and a path cannot escape. */
export function safeName(name: unknown, fallback: string): string {
  const base = str(name).split(/[\\/]/).pop() ?? '';
  const cleaned = base.replace(/[^\w.\- ]+/g, '_').replace(/^\.+/, '').trim().slice(0, 100);
  return cleaned || fallback;
}

function readAttachments(list: unknown): Attachment[] {
  if (list == null) return [];
  if (!Array.isArray(list)) throw new ReportError(400, 'attachments must be an array');
  if (list.length > LIMITS.attachments) {
    throw new ReportError(400, `at most ${LIMITS.attachments} attachments`);
  }
  return list.map((a: any, i) => {
    const bytes = decodeBase64(a?.data, `attachments[${i}].data`);
    if (bytes.length > LIMITS.attachmentBytes) throw new ReportError(413, `attachments[${i}] too large`);
    const type = /^[\w.+-]+\/[\w.+-]+$/.test(str(a?.type)) ? str(a.type) : 'application/octet-stream';
    return { name: safeName(a?.name, `attachment-${i + 1}`), type, bytes };
  });
}

function readContext(source: Record<string, unknown>): Record<string, string> {
  const context: Record<string, string> = {};
  for (const k of CONTEXT_KEYS) {
    const v = clip(source[k], k === 'url' ? LIMITS.urlChars : LIMITS.contextChars);
    if (v) context[k] = v;
  }
  return context;
}

export function normalizeReport(body: unknown, format: Format): Report {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ReportError(400, 'body must be a JSON object');
  }
  const p = body as Record<string, any>;
  const description = clip(p.description, LIMITS.descChars);
  const screenshot = p.screenshot ? readScreenshot(p.screenshot) : undefined;

  if (format === 'legacy') {
    // "feedback" is what the app sends from 0.3.15 (no picker); ui/bug/idea from older builds and tools.
    const kind = (KINDS as readonly string[]).includes(p.kind) ? (p.kind as Kind) : 'feedback';
    const report = str(p.report).slice(0, LIMITS.reportChars);
    return {
      kind,
      title: clip(p.title, LIMITS.titleChars),
      description,
      area: '',
      reporter: { type: 'human', agent: '' },
      dedupeKey: '',
      screenshot,
      attachments: report
        ? [{ name: 'diagnostics.txt', type: 'text/plain', bytes: Buffer.from(report, 'utf8') }]
        : [],
      context: readContext(p)
    };
  }

  if (!(KINDS as readonly string[]).includes(p.kind)) {
    throw new ReportError(400, `kind must be one of ${KINDS.join(', ')}`);
  }
  if (!description) throw new ReportError(400, 'description is required');
  if (p.severity != null && p.severity !== '' && !(SEVERITIES as readonly string[]).includes(p.severity)) {
    throw new ReportError(400, `severity must be one of ${SEVERITIES.join(', ')}`);
  }
  const reporterType = p.reporter?.type ?? 'human';
  if (reporterType !== 'human' && reporterType !== 'agent') {
    throw new ReportError(400, 'reporter.type must be human or agent');
  }
  const context = p.context == null ? {} : p.context;
  if (typeof context !== 'object' || Array.isArray(context)) {
    throw new ReportError(400, 'context must be an object');
  }

  return {
    kind: p.kind as Kind,
    title: clip(p.title, LIMITS.titleChars),
    description,
    area: clip(p.area, LIMITS.areaChars),
    severity: p.severity ? (p.severity as Severity) : undefined,
    reporter: { type: reporterType, agent: reporterType === 'agent' ? clip(p.reporter?.agent, LIMITS.agentChars) : '' },
    dedupeKey: clip(p.dedupe_key, LIMITS.dedupeChars),
    screenshot,
    attachments: readAttachments(p.attachments),
    context: readContext(context)
  };
}

/**
 * What the issue says: routing rules applied, then title, labels and body. Pure functions;
 * the order and wording follow the Adventure Mesh relay so existing issues and new ones
 * read the same (see workspace/ui-sessions/2026-12-13-portal.md, "Report API requirements").
 */
import type { Report } from './normalize';

export interface RuleLike {
  position?: number;
  active?: boolean;
  matchKind?: string | null;
  matchArea?: string | null;
  matchSeverity?: string | null;
  matchReporterType?: string | null;
  addLabels?: string[] | null;
  assignee?: string | null;
  titlePrefix?: string | null;
}

export interface Routed {
  labels: string[];
  assignee: string;
  titlePrefix: string;
}

const KIND_TAG = { feedback: 'Feedback', ui: 'UI', bug: 'Bug', idea: 'Idea' } as const;

function matches(rule: RuleLike, r: Report): boolean {
  if (rule.matchKind && rule.matchKind !== r.kind) return false;
  if (rule.matchSeverity && rule.matchSeverity !== r.severity) return false;
  if (rule.matchReporterType && rule.matchReporterType !== r.reporter.type) return false;
  if (rule.matchArea && rule.matchArea.trim().toLowerCase() !== r.area.toLowerCase()) return false;
  return true;
}

/** Rules run in position order; each match adds labels; the first match setting an assignee or prefix wins. */
export function applyRules(rules: RuleLike[], r: Report): Routed {
  const out: Routed = { labels: [], assignee: '', titlePrefix: '' };
  const ordered = rules.filter((x) => x.active !== false).sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  for (const rule of ordered) {
    if (!matches(rule, r)) continue;
    out.labels.push(...(rule.addLabels ?? []));
    if (!out.assignee && rule.assignee?.trim()) out.assignee = rule.assignee.trim();
    if (!out.titlePrefix && rule.titlePrefix?.trim()) out.titlePrefix = rule.titlePrefix.trim();
  }
  return out;
}

/** `{key prefix} {rule prefix} [Kind] {title or first line}`, the subject cut to 80 characters. */
export function issueTitle(r: Report, prefixes: (string | null | undefined)[]): string {
  const subject = (r.title || r.description.split('\n')[0]).trim().slice(0, 80) || '(no description)';
  return [...prefixes.map((p) => p?.trim()).filter(Boolean), `[${KIND_TAG[r.kind]}]`, subject].join(' ');
}

/** Client labels, the kind label, backend defaults, then rule labels; duplicates dropped. */
export function issueLabels(r: Report, keyLabels: string[], backendLabels: string[], ruleLabels: string[]): string[] {
  const kindLabel = r.kind === 'ui' ? 'ui-feedback' : r.kind;
  const seen = new Set<string>();
  return [...keyLabels, kindLabel, ...backendLabels, ...ruleLabels]
    .map((l) => l.trim())
    .filter((l) => l && !seen.has(l) && seen.add(l));
}

export interface Uploaded {
  name: string;
  /** Markdown that renders the file in the tracker, or null where the tracker cannot host files. */
  markdown: string | null;
}

const cell = (v: string) => v.replace(/\|/g, '/').replace(/\s+/g, ' ');

export function issueBody(
  r: Report,
  opts: { screenshot?: Uploaded; attachments: Uploaded[]; clientName: string; deliveryId: string }
): string {
  const rows: [string, string][] = [
    ...Object.entries(r.context),
    ...(r.area ? [['area', r.area] as [string, string]] : []),
    ...(r.severity ? [['severity', r.severity] as [string, string]] : []),
    ...(r.reporter.type === 'agent' ? [['reporter', r.reporter.agent ? `agent (${r.reporter.agent})` : 'agent'] as [string, string]] : [])
  ];

  const hosted = opts.attachments.filter((a) => a.markdown);
  const notHosted = [
    ...(opts.screenshot && !opts.screenshot.markdown ? [opts.screenshot] : []),
    ...opts.attachments.filter((a) => !a.markdown)
  ];
  const onlyDiagnostics = hosted.length === 1 && hosted[0].name === 'diagnostics.txt';

  return [
    r.description || '_No description._',
    '',
    opts.screenshot?.markdown ?? '',
    '',
    ...(rows.length ? ['| | |', '|---|---|', ...rows.map(([k, v]) => `| ${k} | ${cell(v)} |`), ''] : []),
    hosted.length
      ? `${onlyDiagnostics ? 'Diagnostics' : 'Attachments'}: ${hosted.map((a) => a.markdown).join(', ')}`
      : '_No diagnostics attached._',
    ...(notHosted.length
      ? ['', `_Not attached (this tracker has no file uploads): ${notHosted.map((a) => a.name).join(', ')}._`]
      : []),
    '',
    `_Filed via Ladybug for ${opts.clientName}. Delivery ${opts.deliveryId}._`
  ].join('\n');
}

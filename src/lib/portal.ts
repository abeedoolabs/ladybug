/**
 * Display constants shared by portal pages. Client-safe: no server imports.
 */

export const PROVIDER_LABELS: Record<string, string> = { gitlab: 'GitLab', github: 'GitHub' };

export const KINDS = ['bug', 'ui', 'feedback', 'idea'] as const;
export const SEVERITIES = ['low', 'medium', 'high', 'critical'] as const;
export const STATUSES = ['delivered', 'pending', 'failed', 'duplicate'] as const;
export const REPORTER_TYPES = ['human', 'agent'] as const;
export const KEY_KINDS = [
  { key: 'web', label: 'Web' },
  { key: 'app', label: 'App' },
  { key: 'agent', label: 'Agent' },
  { key: 'cli', label: 'CLI' }
] as const;

export const STATUS_BADGE: Record<string, string> = {
  delivered: 'badge-success',
  pending: 'badge-warning',
  failed: 'badge-error',
  duplicate: 'badge-ghost'
};

export const SEVERITY_BADGE: Record<string, string> = {
  low: 'badge-ghost',
  medium: 'badge-info',
  high: 'badge-warning',
  critical: 'badge-error'
};

export const CHECK_BADGE: Record<string, string> = {
  ok: 'badge-success',
  failed: 'badge-error',
  never: 'badge-ghost'
};

/** "3 min ago" style, falling back to a date beyond a week. */
export function ago(iso?: string | null): string {
  if (!iso) return '—';
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '—';
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`;
  return new Date(iso).toLocaleDateString();
}

export function dateTime(iso?: string | null): string {
  return iso ? new Date(iso).toLocaleString() : '—';
}

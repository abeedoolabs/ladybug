/**
 * The tracker providers (spec §6.2): "test connection" (read-only; nothing is created in the
 * tracker) and filing an issue for the report API (`openTracker`).
 */
import { trackedFetch } from '@datalayer/telemetry';

export interface CheckResult {
  ok: boolean;
  message: string;
}

export interface BackendTarget {
  provider: 'gitlab' | 'github';
  baseUrl: string;
  trackerProject: string;
}

const TIMEOUT_MS = 10_000;

async function call(url: string, headers: Record<string, string>) {
  return fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'ladybug', ...headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    redirect: 'error'
  });
}

async function describeFailure(res: Response): Promise<string> {
  let detail = '';
  try {
    const body: any = await res.json();
    detail = body?.message || body?.error || '';
    if (typeof detail !== 'string') detail = JSON.stringify(detail);
  } catch {
    /* not JSON */
  }
  if (res.status === 401) return 'The token was rejected (401). It may be expired or revoked.';
  if (res.status === 403) return `The token lacks access (403)${detail ? `: ${detail}` : ''}.`;
  if (res.status === 404) return 'Project not found (404), or the token cannot see it.';
  return `Tracker answered ${res.status}${detail ? `: ${detail}` : ''}.`;
}

async function checkGitLab(target: BackendTarget, token: string): Promise<CheckResult> {
  const base = target.baseUrl.replace(/\/+$/, '');
  const res = await call(`${base}/api/v4/projects/${encodeURIComponent(target.trackerProject)}`, {
    'PRIVATE-TOKEN': token
  });
  if (!res.ok) return { ok: false, message: await describeFailure(res) };
  const project: any = await res.json();
  if (project.issues_enabled === false) {
    return { ok: false, message: `Connected to ${project.path_with_namespace}, but issues are disabled.` };
  }
  // GitLab reports the caller's own access level on the project; Reporter (20) can file.
  const access = Math.max(
    project.permissions?.project_access?.access_level ?? 0,
    project.permissions?.group_access?.access_level ?? 0
  );
  if (access && access < 20) {
    return { ok: false, message: `Connected to ${project.path_with_namespace}, but the token is below Reporter.` };
  }
  return { ok: true, message: `Connected to ${project.path_with_namespace}.` };
}

/** github.com → api.github.com; GitHub Enterprise → <host>/api/v3. */
function githubApiBase(baseUrl: string): string {
  const u = new URL(baseUrl);
  if (u.hostname === 'github.com' || u.hostname === 'api.github.com') return 'https://api.github.com';
  return `${u.origin}/api/v3`;
}

async function checkGitHub(target: BackendTarget, token: string): Promise<CheckResult> {
  const repo = target.trackerProject.replace(/^\/+|\/+$/g, '');
  if (!/^[^/\s]+\/[^/\s]+$/.test(repo)) {
    return { ok: false, message: 'Tracker project must be "owner/repo" for GitHub.' };
  }
  const res = await call(`${githubApiBase(target.baseUrl)}/repos/${repo}`, {
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28'
  });
  if (!res.ok) return { ok: false, message: await describeFailure(res) };
  const data: any = await res.json();
  if (data.has_issues === false) {
    return { ok: false, message: `Connected to ${data.full_name}, but issues are disabled.` };
  }
  return { ok: true, message: `Connected to ${data.full_name}.` };
}

export async function checkBackend(target: BackendTarget, token: string): Promise<CheckResult> {
  try {
    if (target.provider === 'gitlab') return await checkGitLab(target, token);
    if (target.provider === 'github') return await checkGitHub(target, token);
    return { ok: false, message: `No connection check for provider "${target.provider}".` };
  } catch (err: any) {
    if (err?.name === 'TimeoutError') return { ok: false, message: 'The tracker did not answer within 10 seconds.' };
    return { ok: false, message: `Could not reach the tracker: ${err?.cause?.code || err?.message || err}.` };
  }
}

// ── Filing issues ──────────────────────────────────────────────────────────────────────

export interface NewIssue {
  title: string;
  body: string;
  labels: string[];
  /** A username; ignored when the tracker does not know it. */
  assignee?: string;
}

export interface FiledIssue {
  /** GitLab iid or GitHub number: what the legacy routes return as `issue`. */
  number: number;
  /** Shown in the portal, e.g. "#12". */
  ref: string;
  url: string;
}

export interface Tracker {
  /** Markdown that shows the file in the issue, or null where the tracker cannot host files. */
  upload(bytes: Uint8Array, name: string, type: string): Promise<string | null>;
  create(issue: NewIssue): Promise<FiledIssue>;
}

/**
 * A tracker failure. The message carries the call and HTTP status only, never the request or
 * response body, so it is safe to log and to store on the Delivery.
 */
export class TrackerError extends Error {}

type FetchImpl = typeof fetch;
const FILE_TIMEOUT_MS = 20_000;

async function send(fetchImpl: FetchImpl, what: string, url: string, init: RequestInit): Promise<any> {
  let res: Response;
  try {
    res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(FILE_TIMEOUT_MS), redirect: 'error' });
  } catch (err: any) {
    throw new TrackerError(
      err?.name === 'TimeoutError' ? `${what}: no answer within ${FILE_TIMEOUT_MS / 1000}s` : `${what}: ${err?.cause?.code || 'unreachable'}`
    );
  }
  if (!res.ok) throw new TrackerError(`${what}: HTTP ${res.status}`);
  return res.json().catch(() => ({}));
}

function gitlabTracker(target: BackendTarget, token: string, fetchImpl: FetchImpl): Tracker {
  const base = target.baseUrl.replace(/\/+$/, '');
  const project = `${base}/api/v4/projects/${encodeURIComponent(target.trackerProject)}`;
  const headers = { 'PRIVATE-TOKEN': token, Accept: 'application/json', 'User-Agent': 'ladybug' };

  async function assigneeId(username: string): Promise<number | undefined> {
    try {
      const users = await send(fetchImpl, 'GitLab user lookup', `${base}/api/v4/users?username=${encodeURIComponent(username)}`, { headers });
      return Array.isArray(users) && users[0]?.id ? Number(users[0].id) : undefined;
    } catch {
      return undefined; // An unknown assignee must not lose the report.
    }
  }

  return {
    async upload(bytes, name, type) {
      const form = new FormData();
      form.append('file', new Blob([new Uint8Array(bytes)], { type }), name);
      const res = await send(fetchImpl, 'GitLab upload', `${project}/uploads`, { method: 'POST', headers, body: form });
      return typeof res.markdown === 'string' ? res.markdown : null;
    },
    async create(issue) {
      const id = issue.assignee ? await assigneeId(issue.assignee) : undefined;
      const res = await send(fetchImpl, 'GitLab create issue', `${project}/issues`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: issue.title,
          description: issue.body,
          labels: issue.labels.join(','),
          ...(id ? { assignee_ids: [id] } : {})
        })
      });
      return { number: Number(res.iid), ref: `#${res.iid}`, url: String(res.web_url ?? '') };
    }
  };
}

function githubTracker(target: BackendTarget, token: string, fetchImpl: FetchImpl): Tracker {
  const repo = target.trackerProject.replace(/^\/+|\/+$/g, '');
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'ladybug',
    'Content-Type': 'application/json'
  };
  const url = `${githubApiBase(target.baseUrl)}/repos/${repo}/issues`;
  const post = (body: object) =>
    send(fetchImpl, 'GitHub create issue', url, { method: 'POST', headers, body: JSON.stringify(body) });

  return {
    // GitHub's REST API has no way to attach a file to an issue. The body says what was left out.
    async upload() {
      return null;
    },
    async create(issue) {
      const body = { title: issue.title, body: issue.body, labels: issue.labels };
      let res: any;
      try {
        res = await post(issue.assignee ? { ...body, assignees: [issue.assignee] } : body);
      } catch (err) {
        // 422 is GitHub refusing the assignee; file without one rather than lose the report.
        if (!(issue.assignee && err instanceof TrackerError && err.message.endsWith('HTTP 422'))) throw err;
        res = await post(body);
      }
      return { number: Number(res.number), ref: `#${res.number}`, url: String(res.html_url ?? '') };
    }
  };
}

/**
 * `fetchImpl` defaults to Radish's trackedFetch, so every tracker call is reported to telemetry
 * as an external call (service "gitlab" / "github"). Tests pass a fake.
 */
export function openTracker(
  target: BackendTarget,
  token: string,
  fetchImpl: FetchImpl = ((url: any, init?: RequestInit) => trackedFetch(target.provider, url, init)) as FetchImpl
): Tracker {
  if (target.provider === 'gitlab') return gitlabTracker(target, token, fetchImpl);
  if (target.provider === 'github') return githubTracker(target, token, fetchImpl);
  throw new TrackerError(`no provider "${(target as any).provider}"`);
}

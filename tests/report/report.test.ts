// The report API's pure parts: request normalising, issue composition and the tracker calls,
// against a fake tracker (as the Adventure Mesh relay's server.test.mjs does). No database.
import { describe, expect, it } from 'vitest';
import { normalizeReport, ReportError, LIMITS } from '../../src/lib/server/report/normalize';
import { applyRules, issueBody, issueLabels, issueTitle } from '../../src/lib/server/report/compose';
import { openTracker, TrackerError } from '../../src/lib/server/trackers';

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]).toString('base64');
const GIF = Buffer.from('GIF89a').toString('base64');

function rejects(fn: () => unknown, status: number) {
  try {
    fn();
  } catch (err) {
    expect(err).toBeInstanceOf(ReportError);
    expect((err as ReportError).status).toBe(status);
    return;
  }
  throw new Error('expected a ReportError');
}

describe('normalizeReport: legacy (the relay request)', () => {
  it('maps the relay fields', () => {
    const r = normalizeReport(
      { kind: 'ui', description: 'Button overlaps title\nmore', screenshot: PNG, report: 'log', app: '0.1.0', build: '1' },
      'legacy'
    );
    expect(r.kind).toBe('ui');
    expect(r.screenshot?.type).toBe('image/png');
    expect(r.attachments.map((a) => a.name)).toEqual(['diagnostics.txt']);
    expect(Buffer.from(r.attachments[0].bytes).toString()).toBe('log');
    expect(r.context).toEqual({ app: '0.1.0', build: '1' });
    expect(r.reporter.type).toBe('human');
  });

  it('is lenient where the relay was: unknown kind, empty description', () => {
    const r = normalizeReport({ kind: 'rant' }, 'legacy');
    expect(r.kind).toBe('feedback');
    expect(r.description).toBe('');
  });

  it('caps description and report text', () => {
    const r = normalizeReport({ description: 'x'.repeat(5000), report: 'y'.repeat(300_000) }, 'legacy');
    expect(r.description.length).toBe(LIMITS.descChars);
    expect(r.attachments[0].bytes.length).toBe(LIMITS.reportChars);
  });

  it('refuses images that are not PNG or JPEG, whatever they claim', () => {
    rejects(() => normalizeReport({ description: 'x', screenshot: GIF }, 'legacy'), 400);
  });
});

describe('normalizeReport: v1', () => {
  it('requires a valid kind and a description', () => {
    rejects(() => normalizeReport({ description: 'x' }, 'v1'), 400);
    rejects(() => normalizeReport({ kind: 'bug' }, 'v1'), 400);
    rejects(() => normalizeReport({ kind: 'bug', description: 'x', severity: 'urgent' }, 'v1'), 400);
    rejects(() => normalizeReport({ kind: 'bug', description: 'x', reporter: { type: 'robot' } }, 'v1'), 400);
    rejects(() => normalizeReport([], 'v1'), 400);
  });

  it('reads area, severity, agent reporter, dedupe key, context and attachments', () => {
    const r = normalizeReport(
      {
        kind: 'bug',
        description: 'Reboots',
        area: 'firmware',
        severity: 'high',
        reporter: { type: 'agent', agent: 'claude-code' },
        dedupe_key: 'node-reboot',
        context: { os: 'iOS 18', url: 'https://example.com/a', junk: 'dropped' },
        attachments: [{ name: '../../etc/log.txt', type: 'text/plain', data: Buffer.from('hi').toString('base64') }]
      },
      'v1'
    );
    expect(r.area).toBe('firmware');
    expect(r.severity).toBe('high');
    expect(r.reporter).toEqual({ type: 'agent', agent: 'claude-code' });
    expect(r.dedupeKey).toBe('node-reboot');
    expect(r.context).toEqual({ os: 'iOS 18', url: 'https://example.com/a' });
    expect(r.attachments[0].name).toBe('log.txt');
  });

  it('limits attachment count', () => {
    const a = { name: 'a.txt', type: 'text/plain', data: Buffer.from('a').toString('base64') };
    rejects(() => normalizeReport({ kind: 'bug', description: 'x', attachments: Array(LIMITS.attachments + 1).fill(a) }, 'v1'), 400);
  });
});

describe('composing the issue', () => {
  const legacy = (body: object) => normalizeReport(body, 'legacy');

  it('titles like the relay', () => {
    expect(issueTitle(legacy({ kind: 'ui', description: 'Button overlaps title\nmore' }), [''])).toBe('[UI] Button overlaps title');
    expect(issueTitle(legacy({ kind: 'bug', description: 'Node reboot', title: 'S3-2 reboots' }), ['[Bench]'])).toBe(
      '[Bench] [Bug] S3-2 reboots'
    );
    expect(issueTitle(legacy({ description: '' }), [])).toBe('[Feedback] (no description)');
    expect(issueTitle(legacy({ description: 'z'.repeat(200) }), []).length).toBe('[Feedback] '.length + 80);
  });

  it('labels: client, kind, backend defaults, rules; no duplicates', () => {
    expect(issueLabels(legacy({ kind: 'ui' }), ['from-app'], [], [])).toEqual(['from-app', 'ui-feedback']);
    expect(issueLabels(legacy({ kind: 'idea' }), ['from-app'], ['triage', 'from-app'], ['p2', 'idea'])).toEqual([
      'from-app',
      'idea',
      'triage',
      'p2'
    ]);
  });

  it('routing rules: in position order, labels add up, first assignee and prefix win', () => {
    const r = normalizeReport({ kind: 'bug', description: 'x', area: 'Firmware', severity: 'high' }, 'v1');
    const routed = applyRules(
      [
        { position: 2, matchKind: 'bug', addLabels: ['bug-triage'], assignee: 'later', titlePrefix: '[late]' },
        { position: 1, matchArea: 'firmware', addLabels: ['fw'], assignee: 'alice' },
        { position: 0, matchSeverity: 'critical', addLabels: ['never'] },
        { position: 3, matchKind: 'bug', addLabels: ['off'], active: false }
      ],
      r
    );
    expect(routed).toEqual({ labels: ['fw', 'bug-triage'], assignee: 'alice', titlePrefix: '[late]' });
  });

  it('body: description, screenshot, metadata table, diagnostics, footer', () => {
    const r = legacy({ description: 'It broke', app: 'a|b', build: '7' });
    const body = issueBody(r, {
      screenshot: { name: 'screenshot.png', markdown: '![s](/u/s)' },
      attachments: [{ name: 'diagnostics.txt', markdown: '[diagnostics.txt](/u/d)' }],
      clientName: 'adventure-mesh-app',
      deliveryId: 'd1'
    });
    expect(body).toContain('It broke');
    expect(body).toContain('![s](/u/s)');
    expect(body).toContain('| app | a/b |');
    expect(body).toContain('Diagnostics: [diagnostics.txt](/u/d)');
    expect(body).toContain('_Filed via Ladybug for adventure-mesh-app. Delivery d1._');
  });

  it('body says what a tracker without uploads left out', () => {
    const body = issueBody(legacy({ description: 'x' }), {
      screenshot: { name: 'screenshot.png', markdown: null },
      attachments: [{ name: 'diagnostics.txt', markdown: null }],
      clientName: 'c',
      deliveryId: 'd'
    });
    expect(body).toContain('_No diagnostics attached._');
    expect(body).toContain('Not attached (this tracker has no file uploads): screenshot.png, diagnostics.txt');
  });
});

describe('trackers', () => {
  function fake(routes: Record<string, (init: RequestInit) => Response>) {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetchImpl = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      const hit = Object.entries(routes).find(([suffix]) => url.split('?')[0].endsWith(suffix));
      return hit ? hit[1](init) : new Response('{}', { status: 404 });
    }) as unknown as typeof fetch;
    return { calls, fetchImpl };
  }
  const json = (body: object, status = 201) => () => new Response(JSON.stringify(body), { status });

  it('GitLab: uploads, then creates the issue; the token goes only to GitLab', async () => {
    const gl = fake({
      '/uploads': json({ markdown: '![file](/uploads/x/file)' }),
      '/issues': json({ iid: 42, web_url: 'https://gl.test/g/p/-/issues/42' }),
      '/users': json([{ id: 9 }], 200)
    });
    const t = openTracker({ provider: 'gitlab', baseUrl: 'https://gl.test/', trackerProject: 'group/bench' }, 'glpat-test', gl.fetchImpl);
    expect(await t.upload(Buffer.from('png'), 'screenshot.png', 'image/png')).toBe('![file](/uploads/x/file)');
    const issue = await t.create({ title: 'T', body: 'B', labels: ['from-app', 'ui-feedback'], assignee: 'alice' });
    expect(issue).toEqual({ number: 42, ref: '#42', url: 'https://gl.test/g/p/-/issues/42' });
    expect(gl.calls.every((c) => c.url.startsWith('https://gl.test/api/v4/'))).toBe(true);
    expect(gl.calls.every((c) => (c.init.headers as any)['PRIVATE-TOKEN'] === 'glpat-test')).toBe(true);
    const created = gl.calls.find((c) => c.url.endsWith('/projects/group%2Fbench/issues'))!;
    expect(JSON.parse(String(created.init.body))).toEqual({
      title: 'T',
      description: 'B',
      labels: 'from-app,ui-feedback',
      assignee_ids: [9]
    });
  });

  it('GitLab: an unknown assignee does not lose the report', async () => {
    const gl = fake({ '/issues': json({ iid: 1, web_url: 'u' }), '/users': json([], 200) });
    const t = openTracker({ provider: 'gitlab', baseUrl: 'https://gl.test', trackerProject: '18' }, 't', gl.fetchImpl);
    await t.create({ title: 'T', body: 'B', labels: [], assignee: 'ghost' });
    expect(JSON.parse(String(gl.calls.at(-1)!.init.body)).assignee_ids).toBeUndefined();
  });

  it('a tracker failure names the call and status, not the body', async () => {
    const gl = fake({ '/issues': () => new Response('{"message":"secret detail"}', { status: 500 }) });
    const t = openTracker({ provider: 'gitlab', baseUrl: 'https://gl.test', trackerProject: '18' }, 't', gl.fetchImpl);
    const err = await t.create({ title: 'T', body: 'B', labels: [] }).catch((e) => e);
    expect(err).toBeInstanceOf(TrackerError);
    expect(err.message).toBe('GitLab create issue: HTTP 500');
  });

  it('GitHub: no uploads; retries without an assignee GitHub refuses', async () => {
    let first = true;
    const gh = fake({
      '/repos/acme/app/issues': (init) => {
        const body = JSON.parse(String(init.body));
        if (first && body.assignees) {
          first = false;
          return new Response('{}', { status: 422 });
        }
        return new Response(JSON.stringify({ number: 5, html_url: 'https://github.com/acme/app/issues/5' }), { status: 201 });
      }
    });
    const t = openTracker({ provider: 'github', baseUrl: 'https://github.com', trackerProject: 'acme/app' }, 'ghp', gh.fetchImpl);
    expect(await t.upload(Buffer.from('x'), 'a.png', 'image/png')).toBeNull();
    expect(await t.create({ title: 'T', body: 'B', labels: ['bug'], assignee: 'nobody' })).toEqual({
      number: 5,
      ref: '#5',
      url: 'https://github.com/acme/app/issues/5'
    });
    expect(gh.calls).toHaveLength(2);
    expect(gh.calls[0].url).toBe('https://api.github.com/repos/acme/app/issues');
    expect((gh.calls[0].init.headers as any).Authorization).toBe('Bearer ghp');
  });
});

// Channels against a fake fetch: alert and full-report formats, files, neutralising report
// text, the webhook signature, validation, and that a secret URL never becomes a telemetry
// label. No database.
import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  callsFor,
  checkTarget,
  discordFiles,
  endpointLabel,
  sendNotice,
  signWebhook,
  ChannelError,
  DISCORD_FILE_BYTES,
  type FullReport,
  type Notice
} from '../../src/lib/server/channels/send';

const SLACK_URL = 'https://hooks.slack.com/services/T000/B000/XXXXXXXXXXXXXXXX';
const DISCORD_URL = 'https://discord.com/api/webhooks/123456789/abcDEF_-123';
const TG_TOKEN = '123456789:AAEhBP0av28Zqsp4yYF3k9t7xxxxxxxxxxx';

function notice(over: Partial<Notice['delivery']> = {}, event: Notice['event'] = 'report.delivered'): Notice {
  return {
    event,
    project: { id: 'p1', slug: 'shop', name: 'Shop' },
    delivery: {
      id: 'd1',
      portalUrl: 'https://ladybug.example.com/deliveries/d1',
      receivedAt: '2026-12-17T00:00:00.000Z',
      kind: 'bug',
      severity: 'high',
      title: 'Checkout <!channel> @everyone *bold* <https://evil|click>',
      reporter: { type: 'agent', agent: 'claude-code' },
      status: 'delivered',
      issue: { ref: '#51', url: 'https://gitlab.example.com/g/p/-/issues/51' },
      ...over
    }
  };
}

function fake(status = 200) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(status === 204 ? null : '{}', { status, headers: status === 429 ? { 'retry-after': '7' } : {} });
  }) as unknown as typeof fetch;
  return { calls, fetchImpl, body: (i = 0) => JSON.parse(String(calls[i].init.body)) };
}

describe('Slack', () => {
  it('escapes report text so it cannot mention or link', async () => {
    const f = fake();
    await sendNotice({ kind: 'slack', url: SLACK_URL }, notice(), f.fetchImpl);
    const { text, unfurl_links } = f.body();
    expect(f.calls[0].url).toBe(SLACK_URL);
    expect(text).toContain('<https://gitlab.example.com/g/p/-/issues/51|#51>');
    expect(text).toContain('&lt;!channel&gt;');
    expect(text).not.toContain('<!channel>');
    expect(text).toContain('&lt;https://evil|click&gt;');
    expect(text).toContain('<https://ladybug.example.com/deliveries/d1|View in Ladybug>');
    expect(unfurl_links).toBe(false);
  });
});

describe('Discord', () => {
  it('never pings, and escapes markdown', async () => {
    const f = fake(204);
    await sendNotice({ kind: 'discord', url: DISCORD_URL }, notice(), f.fetchImpl);
    const { content, allowed_mentions } = f.body();
    expect(allowed_mentions).toEqual({ parse: [] });
    expect(content).toContain('\\*bold\\*');
    expect(content).toContain('[\\#51](<https://gitlab.example.com/g/p/-/issues/51>)');
  });
});

describe('Telegram', () => {
  it('plain text to the bot API, no parse mode', async () => {
    const f = fake();
    await sendNotice({ kind: 'telegram', secret: TG_TOKEN, chatId: '-1001234567890' }, notice(), f.fetchImpl);
    expect(f.calls[0].url).toBe(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`);
    const body = f.body();
    expect(body.chat_id).toBe('-1001234567890');
    expect(body.parse_mode).toBeUndefined();
    expect(body.text).toContain('#51 Checkout <!channel> @everyone');
    expect(body.link_preview_options).toEqual({ is_disabled: true });
  });
});

describe('Webhook', () => {
  it('signs <timestamp>.<body> with the secret', async () => {
    const f = fake();
    await sendNotice({ kind: 'webhook', url: 'https://example.com/hook', secret: 'whsec_test' }, notice({}, 'report.failed'), f.fetchImpl);
    const h = f.calls[0].init.headers as Record<string, string>;
    const raw = String(f.calls[0].init.body);
    expect(h['ladybug-event']).toBe('report.failed');
    expect(h['ladybug-delivery']).toBe('d1');
    const expected = 'v1=' + createHmac('sha256', 'whsec_test').update(`${h['ladybug-timestamp']}.${raw}`).digest('hex');
    expect(h['ladybug-signature']).toBe(expected);
    expect(signWebhook('whsec_test', h['ladybug-timestamp'], raw)).toBe(expected);
    expect(JSON.parse(raw).delivery.issue.ref).toBe('#51');
  });
});

describe('failures and validation', () => {
  it('names the service and status, never the URL or token', async () => {
    const f = fake(429);
    const err = await sendNotice({ kind: 'telegram', secret: TG_TOKEN, chatId: '@shopbugs' }, notice(), f.fetchImpl).catch((e) => e);
    expect(err).toBeInstanceOf(ChannelError);
    expect(err.message).toBe('Telegram: HTTP 429, retry after 7s');
    expect(err.message).not.toContain(TG_TOKEN);
  });

  it('refuses look-alike URLs before sending anything', async () => {
    const f = fake();
    for (const url of ['https://hooks.slack.com.evil.com/services/x', 'http://hooks.slack.com/services/x']) {
      await expect(sendNotice({ kind: 'slack', url }, notice(), f.fetchImpl)).rejects.toBeInstanceOf(ChannelError);
    }
    expect(f.calls).toHaveLength(0);
    expect(checkTarget({ kind: 'discord', url: 'https://discord.com/api/webhooks/1/tok' })).toBeNull();
    expect(checkTarget({ kind: 'webhook', url: 'https://user:pw@example.com/h' })).toMatch(/credentials/);
    expect(checkTarget({ kind: 'webhook', url: 'ftp://example.com' })).toMatch(/http/);
    expect(checkTarget({ kind: 'telegram', secret: 'nope', chatId: '1' })).toMatch(/BotFather/);
    expect(checkTarget({ kind: 'telegram', chatId: '@ab' }, { secretRequired: false })).toMatch(/chat ID/);
  });
});

describe('telemetry labels', () => {
  it('records the host, never the secret path', () => {
    expect(endpointLabel('slack', SLACK_URL)).toBe('hooks.slack.com');
    expect(endpointLabel('discord', DISCORD_URL)).toBe('discord.com');
    expect(endpointLabel('telegram', `https://api.telegram.org/bot${TG_TOKEN}/sendMessage`)).toBe('api.telegram.org/sendMessage');
    expect(endpointLabel('telegram', `https://api.telegram.org/bot${TG_TOKEN}/sendPhoto`)).toBe('api.telegram.org/sendPhoto');
    expect(endpointLabel('webhook', 'https://n8n.example.com/webhook/7f3c-secret-id')).toBe('n8n.example.com');
  });
});

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);

function full(over: Partial<FullReport> = {}): Notice {
  return {
    ...notice(),
    report: {
      description: 'Steps: tap <!here> and @everyone *now*',
      context: { app: '1.4.0', os: 'iOS 18.2' },
      labels: ['bug', 'critical'],
      screenshot: { name: 'screenshot.png', type: 'image/png', bytes: PNG },
      attachments: [{ name: 'diagnostics.txt', type: 'text/plain', bytes: new TextEncoder().encode('log') }],
      ...over
    }
  };
}

describe('full reports', () => {
  it('Slack: escaped description and context, files listed by name', async () => {
    const f = fake();
    await sendNotice({ kind: 'slack', url: SLACK_URL }, full(), f.fetchImpl);
    const { text } = f.body();
    expect(text).toContain('Steps: tap &lt;!here&gt; and @everyone *now*');
    expect(text).not.toContain('<!here>');
    expect(text).toContain('app: 1.4.0');
    expect(text).toContain('Labels: bug, critical');
    expect(text).toContain('screenshot.png, diagnostics.txt');
  });

  it('Discord: multipart with the files, the screenshot as the embed image, no pings', async () => {
    const f = fake();
    await sendNotice({ kind: 'discord', url: DISCORD_URL }, full(), f.fetchImpl);
    const form = f.calls[0].init.body as FormData;
    expect(form).toBeInstanceOf(FormData);
    const payload = JSON.parse(String(form.get('payload_json')));
    expect(payload.allowed_mentions).toEqual({ parse: [] });
    expect(payload.embeds[0].description).toContain('\\*now\\*');
    expect(payload.embeds[0].image).toEqual({ url: 'attachment://screenshot.png' });
    expect(payload.embeds[0].fields).toContainEqual({ name: 'app', value: '1.4.0', inline: true });
    expect((form.get('files[0]') as File).name).toBe('screenshot.png');
    expect((form.get('files[1]') as File).name).toBe('diagnostics.txt');
  });

  it('Discord: files over the limit are listed, not sent', () => {
    const big = { name: 'big.bin', type: 'application/octet-stream', bytes: new Uint8Array(DISCORD_FILE_BYTES) };
    const { sent, left } = discordFiles(full({ attachments: [big] }).report);
    expect(sent.map((x) => x.name)).toEqual(['screenshot.png']);
    expect(left.map((x) => x.name)).toEqual(['big.bin']);
  });

  it('Telegram: the message, then the screenshot as a photo and each attachment as a document', async () => {
    const f = fake();
    const n = full();
    await sendNotice({ kind: 'telegram', secret: TG_TOKEN, chatId: '-1001234567890' }, n, f.fetchImpl);
    expect(f.calls.map((c) => c.url.split('/').pop())).toEqual(['sendMessage', 'sendPhoto', 'sendDocument']);
    expect(callsFor('telegram', n)).toBe(3);
    expect(f.body().text).toContain('Steps: tap <!here>');
    expect(f.body().parse_mode).toBeUndefined();
    expect((f.calls[1].init.body as FormData).get('chat_id')).toBe('-1001234567890');
  });

  it('Telegram: a long description gives way, the message stays within 4096', async () => {
    const f = fake();
    await sendNotice({ kind: 'telegram', secret: TG_TOKEN, chatId: '@shopbugs' }, full({ description: 'x'.repeat(6000), screenshot: undefined, attachments: [] }), f.fetchImpl);
    const { text } = f.body();
    expect(text.length).toBeLessThanOrEqual(4096);
    expect(text).toContain('app: 1.4.0');
  });

  it('Webhook: adds a report object with files base64, signed', async () => {
    const f = fake();
    await sendNotice({ kind: 'webhook', url: 'https://example.com/hook', secret: 'whsec_test' }, full(), f.fetchImpl);
    const raw = String(f.calls[0].init.body);
    const body = JSON.parse(raw);
    expect(body.report.description).toContain('@everyone');
    expect(body.report.labels).toEqual(['bug', 'critical']);
    expect(Buffer.from(body.report.screenshot.data, 'base64')).toEqual(Buffer.from(PNG));
    expect(body.report.attachments[0].name).toBe('diagnostics.txt');
    const h = f.calls[0].init.headers as Record<string, string>;
    expect(h['ladybug-signature']).toBe(signWebhook('whsec_test', h['ladybug-timestamp'], raw));
  });

  it('alerts carry no report', async () => {
    const f = fake();
    await sendNotice({ kind: 'webhook', url: 'https://example.com/hook' }, notice(), f.fetchImpl);
    expect(JSON.parse(String(f.calls[0].init.body)).report).toBeUndefined();
  });
});

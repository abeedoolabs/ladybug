// Where a project's reports go: its tracker (a Backend, optional) and its channels (Slack,
// Discord, Telegram, webhooks), each posting the full report or an alert with the issue link.
// Tokens, webhook URLs and secrets are credentials (a Slack webhook URL lets anyone post to
// that channel), so only organisation admins change them. Every action guards itself: the
// layout's load has not run for a POST.
//
// Action results are namespaced, `tracker` or `channels`, so each section of the page reads
// only its own.
import type { Actions, PageServerLoad } from './$types';
import { error, fail } from '@sveltejs/kit';
import { requireUser } from '@core/auth/route-guards';
import { BackendService, ChannelService } from '@generated/datalayer/services';
import { errorMessage, optional, projectBySlug, requireOrgAdmin, splitList } from '$lib/server/portal';
import { checkBackend } from '$lib/server/trackers';
import { setBackendCheck } from '$lib/server/server-owned';
import { CHANNEL_CONTENT, CHANNEL_KINDS, checkTarget, newSigningSecret, type ChannelContent, type ChannelKind, type Notice } from '$lib/server/channels/send';
import { sendToChannel, toChannelRow } from '$lib/server/channels/dispatch';

// ── tracker ─────────────────────────────────────────────────────────────────

/** The project's tracker. The UI manages one per project; the model allows more later. */
async function trackerFor(auth: any, projectId: string) {
  const { items } = await new BackendService(auth).listAll({ projectId });
  return (items as any[]).sort((a, b) => Number(b.active !== false) - Number(a.active !== false))[0] ?? null;
}

/** Only what the page may see. The token, encrypted or not, never leaves the server. */
function publicTracker(b: any) {
  if (!b) return null;
  return {
    id: String(b.id),
    provider: b.provider as string,
    baseUrl: b.baseUrl as string,
    trackerProject: b.trackerProject as string,
    defaultLabels: (b.defaultLabels ?? []) as string[],
    active: b.active !== false,
    tokenLastChars: (b.tokenLastChars as string) ?? '',
    lastCheckStatus: (b.lastCheckStatus as string) ?? 'never',
    lastCheckMessage: (b.lastCheckMessage as string) ?? '',
    lastCheckAt: (b.lastCheckAt as string) ?? null
  };
}

// ── channels ────────────────────────────────────────────────────────────────

async function channelsFor(auth: any, projectId: string) {
  const { items } = await new ChannelService(auth).listAll({ projectId });
  return (items as any[]).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}

/** What the page may see. URL, secret and token never leave the server; their last characters do. */
function publicChannel(c: any) {
  return {
    id: String(c.id),
    name: String(c.name ?? ''),
    kind: c.kind as ChannelKind,
    content: (c.content === 'full' ? 'full' : 'alert') as ChannelContent,
    chatId: (c.chatId as string) ?? '',
    onDelivered: c.onDelivered !== false,
    onFailed: c.onFailed !== false,
    active: c.active !== false,
    urlLastChars: (c.urlLastChars as string) ?? '',
    secretLastChars: (c.secretLastChars as string) ?? '',
    lastStatus: (c.lastStatus as string) ?? 'never',
    lastMessage: (c.lastMessage as string) ?? '',
    lastAt: (c.lastAt as string) ?? null
  };
}

async function ownChannel(auth: any, projectId: string, id: string) {
  const channel = (await channelsFor(auth, projectId)).find((c) => String(c.id) === id);
  if (!channel) throw error(404, 'Channel not found');
  return channel;
}

export const load: PageServerLoad = async ({ locals, parent }) => {
  const auth = requireUser(locals);
  const { project } = await parent();
  const [tracker, channels] = await Promise.all([trackerFor(auth, project.id), channelsFor(auth, project.id)]);
  return { tracker: publicTracker(tracker), channels: channels.map(publicChannel) };
};

export const actions: Actions = {
  saveTracker: async ({ locals, request, params }) => {
    const auth = requireOrgAdmin(locals);
    const project = await projectBySlug(auth, params.slug);
    const form = await request.formData();

    const values = {
      template: String(form.get('template') ?? ''),
      provider: String(form.get('provider') ?? ''),
      baseUrl: String(form.get('baseUrl') ?? '').trim(),
      trackerProject: String(form.get('trackerProject') ?? '').trim(),
      defaultLabels: String(form.get('defaultLabels') ?? ''),
      active: form.get('active') === 'on'
    };
    const token = optional(form.get('token'));
    const existing = await trackerFor(auth, String(project.id));
    const echo = (error: string) => fail(400, { tracker: { ...values, error } });

    if (!existing && !token) return echo('An access token is required.');

    const payload: Record<string, any> = {
      provider: values.provider,
      baseUrl: values.baseUrl,
      trackerProject: values.trackerProject,
      defaultLabels: splitList(values.defaultLabels),
      active: values.active
    };
    // A blank token on edit means "keep the stored one": it is never shown, so the form
    // cannot round-trip it.
    if (token) payload.token = token;

    const svc = new BackendService(auth);
    try {
      if (existing) await svc.update(String(existing.id), payload);
      else await svc.create({ ...payload, projectId: String(project.id) } as any);
    } catch (err: any) {
      return echo(errorMessage(err));
    }

    // A changed target or token invalidates the previous check; run a fresh one so the
    // page never shows "connected" for a configuration nobody tested.
    const saved = await trackerFor(auth, String(project.id));
    if (saved) {
      const secret = await svc.getDecryptedKey(String(saved.id), 'token');
      if (secret) await setBackendCheck(saved, await checkBackend(saved, secret));
    }
    return { tracker: { saved: true } };
  },

  testTracker: async ({ locals, params }) => {
    const auth = requireOrgAdmin(locals);
    const project = await projectBySlug(auth, params.slug);
    const svc = new BackendService(auth);

    // Resolved through the tenant-scoped service first. getDecryptedKey() reads by id with no
    // access check of its own, so it is only ever called on a record this caller may see.
    const backend = await trackerFor(auth, String(project.id));
    if (!backend) throw error(404, 'No tracker connected to this project.');

    const secret = await svc.getDecryptedKey(String(backend.id), 'token');
    const result = secret ? await checkBackend(backend, secret) : { ok: false, message: 'No token is stored. Save a new one.' };
    await setBackendCheck(backend, result);
    return { tracker: { tested: true, ok: result.ok, message: result.message } };
  },

  removeTracker: async ({ locals, params }) => {
    const auth = requireOrgAdmin(locals);
    const project = await projectBySlug(auth, params.slug);
    const backend = await trackerFor(auth, String(project.id));
    if (!backend) throw error(404, 'No tracker connected to this project.');
    try {
      await new BackendService(auth).archive(String(backend.id));
    } catch (err: any) {
      return fail(400, { tracker: { error: errorMessage(err, 'Could not disconnect the tracker.') } });
    }
    return { tracker: { removed: true } };
  },

  saveChannel: async ({ locals, request, params }) => {
    const auth = requireOrgAdmin(locals);
    const project = await projectBySlug(auth, params.slug);
    const form = await request.formData();
    const values = {
      id: String(form.get('id') ?? ''),
      name: String(form.get('name') ?? '').trim(),
      kind: String(form.get('kind') ?? '') as ChannelKind,
      content: String(form.get('content') ?? 'alert') as ChannelContent,
      chatId: String(form.get('chatId') ?? '').trim(),
      onDelivered: form.get('onDelivered') === 'on',
      onFailed: form.get('onFailed') === 'on',
      active: form.get('active') === 'on'
    };
    const url = optional(form.get('url'));
    const secret = optional(form.get('secret'));
    const echo = (error: string) => fail(400, { channels: { channel: values, error } });

    if (!CHANNEL_KINDS.includes(values.kind)) return echo('Pick a kind of channel.');
    if (!CHANNEL_CONTENT.includes(values.content)) return echo('Choose what the channel posts.');
    if (!values.name) return echo('Give the channel a name, e.g. #bugs.');
    // A full-report channel posts every filed report; the toggle is for alerts.
    if (values.content === 'full') values.onDelivered = true;
    if (!values.onDelivered && !values.onFailed) return echo('Choose at least one thing to send.');

    const existing = values.id ? await ownChannel(auth, String(project.id), values.id) : null;
    if (existing && existing.kind !== values.kind) return echo('The kind of a channel cannot change. Add a new channel instead.');

    // A blank URL or bot token on edit means "keep the stored one"; they are never shown, so
    // the form cannot round-trip them. Only what was entered is checked.
    const isNew = !existing;
    const problem =
      values.kind === 'telegram'
        ? checkTarget({ kind: 'telegram', secret, chatId: values.chatId }, { secretRequired: isNew || Boolean(secret) })
        : isNew || url
          ? checkTarget({ kind: values.kind, url: url ?? '' })
          : null;
    if (problem) return echo(problem);

    // Webhooks are signed with a secret Ladybug generates, shown once.
    const issuedSecret = values.kind === 'webhook' && isNew ? newSigningSecret() : undefined;

    const payload: Record<string, any> = {
      name: values.name,
      content: values.content,
      chatId: values.kind === 'telegram' ? values.chatId : undefined,
      onDelivered: values.onDelivered,
      onFailed: values.onFailed,
      active: values.active
    };
    if (url && values.kind !== 'telegram') payload.url = url;
    if (values.kind === 'telegram' && secret) payload.secret = secret;
    if (issuedSecret) payload.secret = issuedSecret;
    for (const k of Object.keys(payload)) if (payload[k] === undefined) delete payload[k];

    const svc = new ChannelService(auth);
    try {
      if (existing) await svc.update(String(existing.id), payload);
      else await svc.create({ ...payload, kind: values.kind, projectId: String(project.id) } as any);
    } catch (err: any) {
      return echo(errorMessage(err));
    }
    return {
      channels: { saved: true, ...(issuedSecret ? { revealed: { name: values.name, secret: issuedSecret, rotated: false } } : {}) }
    };
  },

  testChannel: async (event) => {
    const auth = requireOrgAdmin(event.locals);
    const project = await projectBySlug(auth, event.params.slug);
    const id = String((await event.request.formData()).get('id') ?? '');
    const c = await ownChannel(auth, String(project.id), id);
    const notice: Notice = {
      event: 'test',
      project: { id: String(project.id), slug: String(project.slug), name: String(project.name) },
      delivery: {
        id: 'test',
        receivedAt: new Date().toISOString(),
        kind: 'bug',
        severity: 'low',
        title: 'This is a test from Ladybug. If you can read it, the channel works.',
        reporter: { type: 'human' },
        status: 'test'
      }
    };
    const result = await sendToChannel(event, auth, toChannelRow(c), notice);
    return { channels: { tested: id, ok: result.ok, message: result.message } };
  },

  rotateSecret: async ({ locals, request, params }) => {
    const auth = requireOrgAdmin(locals);
    const project = await projectBySlug(auth, params.slug);
    const id = String((await request.formData()).get('id') ?? '');
    const c = await ownChannel(auth, String(project.id), id);
    if (c.kind !== 'webhook') return fail(400, { channels: { error: 'Only webhooks have a signing secret.' } });
    const secret = newSigningSecret();
    try {
      await new ChannelService(auth).update(id, { secret });
    } catch (err: any) {
      return fail(400, { channels: { error: errorMessage(err, 'Could not replace the secret.') } });
    }
    return { channels: { revealed: { name: String(c.name), secret, rotated: true } } };
  },

  removeChannel: async ({ locals, request, params }) => {
    const auth = requireOrgAdmin(locals);
    const project = await projectBySlug(auth, params.slug);
    const id = String((await request.formData()).get('id') ?? '');
    await ownChannel(auth, String(project.id), id);
    try {
      await new ChannelService(auth).archive(id);
      return { channels: { removed: true } };
    } catch (err: any) {
      return fail(400, { channels: { error: errorMessage(err, 'Could not delete the channel.') } });
    }
  }
};

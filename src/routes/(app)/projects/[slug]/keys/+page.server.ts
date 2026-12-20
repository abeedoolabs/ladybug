import type { Actions, PageServerLoad } from './$types';
import { error, fail } from '@sveltejs/kit';
import { requireUser } from '@core/auth/route-guards';
import { ClientKeyService } from '@generated/datalayer/services';
import { errorMessage, optional, projectBySlug, requireWriter, splitList } from '$lib/server/portal';
import { randomBytes } from 'node:crypto';

/** What the page may see of a key. */
function publicKey(k: any) {
  return {
    id: String(k.id),
    name: k.name as string,
    kind: k.kind as string,
    // `key` is a secretKey: the service stores its SHA-256 (never selected) and last 4.
    keyLastChars: (k.keyLastChars as string) ?? '',
    labels: (k.labels ?? []) as string[],
    titlePrefix: (k.titlePrefix as string) ?? '',
    allowedOrigins: (k.allowedOrigins ?? []) as string[],
    ratePerHour: (k.ratePerHour as number) ?? 30,
    active: k.active !== false,
    lastUsedAt: (k.lastUsedAt as string) ?? null,
    expiresAt: (k.expiresAt as string) ?? null,
    createdAt: (k.createdAt as string) ?? null
  };
}

export const load: PageServerLoad = async ({ locals, parent }) => {
  const auth = requireUser(locals);
  const { project } = await parent();
  const { items } = await new ClientKeyService(auth).listAll({ projectId: project.id });
  const keys = (items as any[])
    .map(publicKey)
    .sort((a, b) => Number(b.active) - Number(a.active) || String(b.createdAt).localeCompare(String(a.createdAt)));
  return { keys };
};

type KeySettings = {
  name: string;
  kind: string;
  labels?: string[];
  titlePrefix?: string;
  allowedOrigins?: string[];
  ratePerHour?: number;
  expiresAt?: string;
};

/**
 * Create a key with a fresh secret. The service hashes `key` and keeps only the SHA-256
 * and last 4 characters, so the plaintext returned here is the only copy.
 */
async function issueKey(auth: any, projectId: string, settings: KeySettings) {
  const plaintext = 'lb_' + randomBytes(24).toString('base64url');
  const created: any = await new ClientKeyService(auth).create({ ...settings, projectId, active: true, key: plaintext });
  return { id: String(created.id), name: created.name as string, plaintext };
}

/** A key in this project, resolved through the service (so tenancy applies). */
async function keyInProject(auth: any, projectId: string, id: string) {
  const key: any = await new ClientKeyService(auth).get(id).catch(() => null);
  if (!key || String(key.projectId) !== projectId) throw error(404, 'Client key not found');
  return key;
}

function readSettings(form: FormData) {
  const raw = {
    name: String(form.get('name') ?? '').trim(),
    kind: String(form.get('kind') ?? ''),
    labels: String(form.get('labels') ?? ''),
    titlePrefix: String(form.get('titlePrefix') ?? ''),
    allowedOrigins: String(form.get('allowedOrigins') ?? ''),
    ratePerHour: String(form.get('ratePerHour') ?? '30'),
    expiresAt: String(form.get('expiresAt') ?? '')
  };
  const settings: KeySettings = {
    name: raw.name,
    kind: raw.kind,
    labels: splitList(raw.labels),
    titlePrefix: optional(raw.titlePrefix),
    allowedOrigins: splitList(raw.allowedOrigins),
    ratePerHour: Number.parseInt(raw.ratePerHour, 10),
    // A date input gives YYYY-MM-DD; the key stays valid through that whole day (UTC).
    expiresAt: raw.expiresAt ? new Date(`${raw.expiresAt}T23:59:59.000Z`).toISOString() : undefined
  };
  let problem: string | null = null;
  if (!settings.name) problem = 'Name is required.';
  else if (!Number.isFinite(settings.ratePerHour) || settings.ratePerHour! < 1) problem = 'Rate per hour must be at least 1.';
  else if (settings.kind === 'web' && !settings.allowedOrigins?.length)
    problem = 'Web keys need at least one allowed origin, e.g. https://app.example.com.';
  else if (settings.allowedOrigins?.some((o) => !/^https?:\/\/[^/\s]+$/.test(o)))
    problem = 'Allowed origins are scheme and host only, e.g. https://app.example.com (no path).';
  return { raw, settings, problem };
}

export const actions: Actions = {
  create: async ({ locals, request, params }) => {
    const auth = requireWriter(locals);
    const project = await projectBySlug(auth, params.slug);
    const { raw, settings, problem } = readSettings(await request.formData());
    if (problem) return fail(400, { create: raw, error: problem });
    try {
      const issued = await issueKey(auth, String(project.id), settings);
      return { issued };
    } catch (err: any) {
      return fail(400, { create: raw, error: errorMessage(err) });
    }
  },

  rotate: async ({ locals, request, params }) => {
    const auth = requireWriter(locals);
    const project = await projectBySlug(auth, params.slug);
    const id = String((await request.formData()).get('id') ?? '');
    const old = await keyInProject(auth, String(project.id), id);
    try {
      // Rotation = a new key with the same settings, then the old one deactivated. The
      // old one is switched off only after the new one exists, so a failure leaves the
      // client working.
      const issued = await issueKey(auth, String(project.id), {
        name: old.name,
        kind: old.kind,
        labels: old.labels ?? [],
        titlePrefix: old.titlePrefix || undefined,
        allowedOrigins: old.allowedOrigins ?? [],
        ratePerHour: old.ratePerHour ?? 30,
        expiresAt: old.expiresAt && new Date(old.expiresAt) > new Date() ? old.expiresAt : undefined
      });
      await new ClientKeyService(auth).update(id, { active: false });
      return { issued, rotatedFrom: old.keyLastChars ?? '' };
    } catch (err: any) {
      return fail(400, { error: errorMessage(err, 'Could not rotate the key.') });
    }
  },

  setActive: async ({ locals, request, params }) => {
    const auth = requireWriter(locals);
    const project = await projectBySlug(auth, params.slug);
    const form = await request.formData();
    const id = String(form.get('id') ?? '');
    const active = form.get('active') === 'true';
    await keyInProject(auth, String(project.id), id);
    try {
      await new ClientKeyService(auth).update(id, { active });
      return { toggled: true };
    } catch (err: any) {
      return fail(400, { error: errorMessage(err) });
    }
  },

  update: async ({ locals, request, params }) => {
    const auth = requireWriter(locals);
    const project = await projectBySlug(auth, params.slug);
    const form = await request.formData();
    const id = String(form.get('id') ?? '');
    await keyInProject(auth, String(project.id), id);
    const { raw, settings, problem } = readSettings(form);
    if (problem) return fail(400, { edit: { ...raw, id }, error: problem });
    try {
      // On edit a blank title prefix clears it, so send the empty string rather than omit it.
      await new ClientKeyService(auth).update(id, { ...settings, titlePrefix: raw.titlePrefix.trim() });
      return { updated: true };
    } catch (err: any) {
      return fail(400, { edit: { ...raw, id }, error: errorMessage(err) });
    }
  }
};

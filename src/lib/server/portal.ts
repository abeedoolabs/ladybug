/**
 * Shared helpers for the portal pages: who the caller is, which organisation they are
 * acting in, and what their role lets the UI offer.
 *
 * The UI checks here only decide what to SHOW. The services enforce the same rules
 * independently, so a hidden button is a courtesy, never the protection.
 */
import { error } from '@sveltejs/kit';
import { requireUser } from '@core/auth/route-guards';
import { ProjectService } from '@generated/datalayer/services';

/** Cookie holding the organisation a multi-org user last switched to. */
export const ORG_COOKIE = 'ladybug_org';

/** Roles an organisation admin may hand out inside their own organisation. */
export const ORG_ROLES = ['ORG_ADMIN', 'MEMBER', 'VIEWER'] as const;
export type OrgRole = (typeof ORG_ROLES)[number];

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Platform admin',
  ORG_ADMIN: 'Org admin',
  MEMBER: 'Member',
  VIEWER: 'Viewer'
};

export function rolesOf(locals: App.Locals): string[] {
  return locals.auth?.roles ?? [];
}

/** May create and edit projects, keys, routing rules and deliveries. */
export function canWrite(locals: App.Locals): boolean {
  return rolesOf(locals).some((r) => r === 'ADMIN' || r === 'ORG_ADMIN' || r === 'MEMBER');
}

/** May set up backends (tracker tokens) and manage members. */
export function canAdmin(locals: App.Locals): boolean {
  return rolesOf(locals).some((r) => r === 'ADMIN' || r === 'ORG_ADMIN');
}

/** The organisations the signed-in user belongs to. */
export function memberOrgIds(locals: App.Locals): string[] {
  return ((locals.auth?.principal as any)?.tenants ?? []).map(String);
}

/**
 * The organisation this request acts in: the switched-to one, else the user's only one.
 * Undefined for a user who belongs to none, which the layout reports instead of
 * rendering an empty portal.
 */
export function activeOrgId(locals: App.Locals): string | undefined {
  return locals.auth?.tenantId ?? memberOrgIds(locals)[0];
}

/** Page guard: a signed-in person who may write. Returns the ServiceAuth. */
export function requireWriter(locals: App.Locals) {
  const auth = requireUser(locals);
  if (!canWrite(locals)) throw error(403, 'Your role is read-only.');
  return auth;
}

/** Page guard: a signed-in organisation admin. Returns the ServiceAuth. */
export function requireOrgAdmin(locals: App.Locals) {
  const auth = requireUser(locals);
  if (!canAdmin(locals)) throw error(403, 'Only organisation admins can do this.');
  return auth;
}

/**
 * Resolve a project by slug through the service, so tenancy applies. Projects are few
 * per organisation and `slug` is not a filterable field, hence listAll and a match.
 */
export async function projectBySlug(auth: any, slug: string) {
  const { items } = await new ProjectService(auth).listAll({});
  const project = items.find((p: any) => p.slug === slug);
  if (!project) throw error(404, 'Project not found');
  return project;
}

/** Collapse a free-text "a, b, c" field into a clean string array. */
export function splitList(value: FormDataEntryValue | null): string[] {
  return String(value ?? '')
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** A form value, or undefined when blank — the services treat '' as a real value. */
export function optional(value: FormDataEntryValue | null): string | undefined {
  const s = String(value ?? '').trim();
  return s ? s : undefined;
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

/** A service error as one sentence a person can act on. */
export function errorMessage(err: any, fallback = 'Could not save.'): string {
  const fieldErrors = err?.details?.fieldErrors ?? err?.flatten?.().fieldErrors;
  if (fieldErrors && typeof fieldErrors === 'object') {
    const parts = Object.entries(fieldErrors)
      .filter(([, v]) => Array.isArray(v) && v.length)
      .map(([k, v]) => `${k}: ${(v as string[])[0]}`);
    if (parts.length) return parts.join('; ');
  }
  if (Array.isArray(err?.issues) && err.issues.length) {
    return err.issues.map((i: any) => `${i.path?.join('.') || 'value'}: ${i.message}`).join('; ');
  }
  if (err?.code === 11000 || /E11000/.test(err?.message ?? '')) {
    return 'That value is already in use.';
  }
  return err?.message || fallback;
}

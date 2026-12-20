/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

import { error } from '@sveltejs/kit';
import type { RequestHandler } from "@sveltejs/kit";
// Type-only: used solely in the `e is ZodError` predicate below. A value import here is
// what produces the rollup "imported but never used" warning, since the runtime check is
// duck-typed rather than instanceof.
import type { ZodError } from "zod";
/**
 * Duck-type check for ZodError — works across module instances.
 * Generated packages each bundle their own copy of zod, so `instanceof ZodError`
 * fails when the error was thrown in a different package's zod instance.
 * This check works regardless of which copy threw the error.
 */
function isZodError(e: any): e is ZodError {
  return e?.name === 'ZodError' && Array.isArray(e?.issues);
}
import type { RequestContext } from "../../core/types";
import { isAppError, formatError, ErrorCodes } from '../../../util/errors';
import { createLogger } from '../../../../telemetry/logger';
export type AuthCtx = {
  principalType: 'user' | 'api' | 'anonymous';
  userId?: string;      // user principal id, or linked user for API keys
  apiKeyId?: string;    // api principal id
  roles: string[];
  scopes: string[];
  permissions: string[];
  principal?: any;      // passthrough for advanced cases
  correlationId?: string; // request correlation ID for tracing
};
// helper to avoid future silent fallthroughs
function assertNever(x: never): never {
  throw new Error(`Unhandled principal type: ${JSON.stringify(x)}`);
}
// Permission resolution for SvelteKit pages/layouts
async function resolvePermissionsForAuth(auth: AuthCtx): Promise<string[]> {
  if (auth.roles.length === 0) return [];
  try {
    // Import RoleService dynamically to avoid circular dependencies
    const { RoleService } = await import('../../../../services/role.service');
    // Create a service instance with the auth context
    const roleService = new RoleService({
      principal: auth.principal,
    principalType: auth.principalType,
    userId: auth.userId,
    apiKeyId: auth.apiKeyId,
    roles: auth.roles,
    scopes: auth.scopes,
    permissions: [], // Will be resolved
      ownerId: auth.userId || auth.principal?.userId
});
    return await roleService.resolvePermissionsForRoles(auth.roles);
} catch (error) {
    createLogger().error('Error resolving permissions in SvelteKit adapter', { error: (error as Error).message });
    return [];
}
}
// Helper to enhance auth context with resolved permissions (async)
export async function enhanceAuth(auth: AuthCtx): Promise<AuthCtx> {
  if (auth.permissions.length === 0 && auth.roles.length > 0) {
    const resolvedPermissions = await resolvePermissionsForAuth(auth);
    return { ...auth, permissions: resolvedPermissions };
}
  return auth;
}
// Helper for SvelteKit load functions to check permissions
export async function hasPermission(auth: AuthCtx, permission: string): Promise<boolean> {
  // Ensure permissions are resolved
  const enhancedAuth = await enhanceAuth(auth);
  // Import PermissionRegistry for wildcard matching
  const { PermissionRegistry } = await import('../../../auth/permissions');
  return PermissionRegistry.matches(permission, enhancedAuth.permissions);
}
// Helper for SvelteKit load functions to require permissions (throws if not allowed)
/**
 * Throws 401 if unauthenticated, 403 if the permission is missing.
 *
 * Previously threw a plain `Error('UNAUTHORIZED')`. Inside `adaptHandler` that was mapped
 * to a status by the switch below, but called directly from a `load` or a form action —
 * which its name invites — it produced a **500**. A function named `requirePermission`
 * that answers 500 when permission is missing is worse than no function.
 *
 * SvelteKit's `error()` is correct in both paths: a page handles the HttpError natively,
 * and adaptHandler still maps it, because HttpError carries `.status` and the mapping
 * below reads `(e as any).status` before falling back to the code switch.
 */
export async function requirePermission(auth: AuthCtx, permission: string): Promise<void> {
  if (auth.principalType === 'anonymous') {
    throw error(401, 'Authentication required.');
}
  const allowed = await hasPermission(auth, permission);
  if (!allowed) {
    throw error(403, `Requires the "${permission}" permission.`);
}
}
export function toAuth(locals: any): AuthCtx {
  const p = locals?.auth?.principal;
  if (!p) {
    return { principalType: 'anonymous', roles: ['ANONYMOUS'], scopes: [], permissions: [] };
}
  if (p.type === 'user') {
    const roles = p.roles ?? [];
    return {
      principalType: 'user',
    userId: p.id,
    roles,
    scopes: [],
    permissions: [], // Will be resolved by services when needed
      principal: p
};
}
  if (p.type === 'api') {
    const roles = p.roles ?? ['API'];
    const apiKeyPermissions = p.permissions ?? [];
    return {
      principalType: 'api',
    apiKeyId: p.id,
    userId: p.userId,            // may be undefined if key isn't linked
      roles,   // ensure 'API' at minimum
      scopes: p.scopes ?? [],
    permissions: apiKeyPermissions, // Use API key's direct permissions
      principal: p
};
}
  assertNever(p as never);
}
// Helper to derive ownerId from auth context
export function ownerIdFrom(ctx: AuthCtx): string | undefined {
  switch (ctx.principalType) {
    case 'user': return ctx.userId;
    case 'api':  return ctx.userId; // linked user; undefined if system key
    case 'anonymous': return undefined;
}
}
type CoreHandler = (ctx: RequestContext) => Promise<any>;
export function adaptHandler(handler: CoreHandler): RequestHandler {
  return async ({ request, url, params, locals }) => {
    try {
      const auth = toAuth(locals);
      // Propagate correlation ID from telemetry middleware
      if ((locals as any).correlationId) {
        auth.correlationId = (locals as any).correlationId;
}
      const ctx: RequestContext = {
        query: Object.fromEntries(url.searchParams),
    params: params as Record<string, string>,
    body: request.method === 'POST' || request.method === 'PATCH'
          ? await request.json().catch(() => ({}))
          : undefined,
    auth
};
      const result = await handler(ctx);
      if (result === null || result === undefined) {
        return new Response(JSON.stringify({
          error: {
            message: "Resource not found",
    code: "NOT_FOUND"
}
}), {
          status: 404,
    headers: { "content-type": "application/json" }
});
}
      const status = request.method === 'POST' ? 201 : 200;
      // Wrap successful responses in standard envelope
      const envelope = { data: result };
      return new Response(JSON.stringify(envelope), {
        status,
    headers: { "content-type": "application/json" }
});
} catch (e) {
      // Handle Zod validation errors specially
      if (isZodError(e)) {
        return new Response(JSON.stringify({
          error: {
            message: "Validation failed",
    code: ErrorCodes.VALIDATION_ERROR,
    details: e.flatten()
}
}), {
          status: 400,
    headers: { "content-type": "application/json" }
});
}
      // Use standardized error formatting for all other errors
      const errorInfo = formatError(e);
      // Determine HTTP status from AppError or default based on code
      let status = 500;
      if (isAppError(e)) {
        status = e.status;
} else if (e instanceof Error && (e as any).status) {
        status = (e as any).status;
} else {
        // Map error codes to HTTP status codes
        switch (errorInfo.code) {
          case ErrorCodes.UNAUTHORIZED:
            status = 401;
            break;
          case ErrorCodes.FORBIDDEN:
            status = 403;
            break;
          case ErrorCodes.NOT_FOUND:
            status = 404;
            break;
          case ErrorCodes.CONFLICT:
            status = 409;
            break;
          case ErrorCodes.VALIDATION_ERROR:
          case ErrorCodes.BUSINESS_RULE_VIOLATION:
          case ErrorCodes.OWNER_REQUIRED:
          case ErrorCodes.INVALID_OPERATION:
            status = 400;
            break;
          case ErrorCodes.UNPROCESSABLE_ENTITY:
            status = 422;
            break;
          case ErrorCodes.SERVICE_UNAVAILABLE:
            status = 503;
            break;
          default:
            status = 500;
}
}
      const log = createLogger((locals as any).correlationId);
      log.error(`API Error: ${errorInfo.message}`, { code: errorInfo.code, status });
      return new Response(JSON.stringify({ error: errorInfo }), {
        status,
    headers: { "content-type": "application/json" }
});
}
};
}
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

import type { RequestHandler } from './$types';
import { AuthService } from '@services/auth.service';
const svc = new AuthService();
/**
 * POST /api/v1/auth/set-password/:userId
 * Admin operation — sets a user's password without requiring the current one.
 * Requires user:manage permission.
 */
export const POST: RequestHandler = async ({ locals, request, url }) => {
  const p = locals.auth?.principal;
  if (!p || p.type !== 'user') return new Response(JSON.stringify({ error: 'FORBIDDEN' }), { status: 403 });
  // Require admin/user:manage permission
  const roles = locals.auth?.roles || [];
  const isAdmin = roles.some((r: any) => r.key === 'ADMIN' || (r.permissions || []).includes('system:admin') || (r.permissions || []).includes('system:user:manage'));
  if (!isAdmin) return new Response(JSON.stringify({ error: 'FORBIDDEN' }), { status: 403 });
  const userId = url.searchParams.get('userId');
  if (!userId) return new Response(JSON.stringify({ error: 'userId query param required' }), { status: 400 });
  try {
    const res = await svc.setPassword(userId, await request.json());
    return new Response(JSON.stringify(res), { headers: { 'content-type': 'application/json' } });
} catch (e: any) {
    const status = e?.message === 'NOT_FOUND' ? 404 : 400;
    return new Response(JSON.stringify({ error: e?.message || 'BAD_REQUEST' }), { status });
}
};
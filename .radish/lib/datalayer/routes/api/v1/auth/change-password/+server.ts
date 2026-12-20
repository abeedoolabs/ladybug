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
export const POST: RequestHandler = async ({ locals, request }) => {
  const p = locals.auth?.principal;
  if (!p || p.type !== 'user') return new Response(JSON.stringify({ error: 'FORBIDDEN' }), { status: 403 });
  try {
    const res = await svc.changePassword(p.id, await request.json());
    return new Response(JSON.stringify(res), { headers: { 'content-type': 'application/json' } });
} catch (e: any) {
    const status = e?.message === 'BAD_CREDENTIALS' ? 401 : 400;
    return new Response(JSON.stringify({ error: e?.message || 'BAD_REQUEST' }), { status });
}
};
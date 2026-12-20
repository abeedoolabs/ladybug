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

import { ProfileService } from '@services/profile.service';
import { fromLocals } from '@core/auth/guard';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = async ({ locals }) => {
  const service = new ProfileService(fromLocals(locals));
  try {
    // May be null: a user who has never saved a profile does not have one. This GET
    // deliberately does not create it — PUT does, on first save.
    const profile = await service.getMine();
    return new Response(JSON.stringify(profile), {
      headers: { 'content-type': 'application/json' }
});
} catch (e: any) {
    const status = e.status || (e.message === 'UNAUTHORIZED' ? 401 : 500);
    return new Response(JSON.stringify({ error: e.message }), {
      status,
    headers: { 'content-type': 'application/json' }
});
}
};
export const PUT: RequestHandler = async ({ request, locals }) => {
  const service = new ProfileService(fromLocals(locals));
  try {
    const body = await request.json();
    const profile = await service.updateMine(body);
    return new Response(JSON.stringify(profile), {
      headers: { 'content-type': 'application/json' }
});
} catch (e: any) {
    const status = e.status || (e.message === 'UNAUTHORIZED' ? 401 : 500);
    return new Response(JSON.stringify({ error: e.message }), {
      status,
    headers: { 'content-type': 'application/json' }
});
}
};
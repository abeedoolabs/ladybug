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

/**
 * A detail page: one record by id.
 */
import { error } from '@sveltejs/kit';
import { requireUser } from '@core/auth/route-guards';
import { ProjectService } from '../services';

export async function load({ locals, params }: any) {
  const auth = requireUser(locals);

  // Let the service decide. It applies ownership, scopes, grants and tenancy, and a
  // record the caller may not see comes back as absent rather than forbidden —
  // deliberately, because 403 on a specific id confirms that id exists.
  const record = await new ProjectService(auth).getById(params.id);
  if (!record) throw error(404, 'Project not found');

  return { project: record };
}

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
 * A guarded list page.
 *
 * Copy into `src/routes/<something>/+page.server.ts` and rename the import.
 */
import { requireUser } from '@core/auth/route-guards';
import { ProjectService } from '../services';

export async function load({ locals, url }: any) {
  // Throws 401 for anonymous and for API keys — a page wants a person.
  // Use requireAuth instead if a machine caller should be allowed.
  const auth = requireUser(locals);

  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
  const limit = 20;

  // Only the keys you actually received. Passing `q: ''` is not the same as passing
  // nothing — an empty search term still narrows some backends.
  const criteria: Record<string, any> = { limit, skip: (page - 1) * limit };
  const q = url.searchParams.get('q');
  if (q) criteria.q = q;

  // The caller's auth is what scopes this read. Project is partitioned,
  // so they see their own tenant's records and nothing else. Do not add a tenant filter
  // here — it is applied in the repository, and a hand-written one can only widen it.
  const result = await new ProjectService(auth).list(criteria);

  return {
    items: result.items,
    total: result.totalCount,
    page,
    totalPages: Math.max(1, Math.ceil(result.totalCount / limit)),
    projectQuery: q ?? ''
  };
}

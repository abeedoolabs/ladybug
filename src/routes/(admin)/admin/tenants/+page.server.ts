/**
 * Organisations — the tenancy boundary.
 *
 * Generated only when a blueprint declares `tenant: true` on an entity, and named after
 * whatever that entity is called. There is no hardcoded "Tenant" here — the word is part
 * of the app's own domain language.
 *
 * Editing is deliberately NOT reimplemented — rows link to the entity CRUD the generator
 * already emits at /admin/data/orgs. This page adds what that page cannot
 * know: that this entity is the boundary, and who belongs to it.
 */
import type { PageServerLoad } from './$types';
import { fromLocals } from '@core/auth/guard';
import { OrgService } from '@generated/datalayer/services';

export const load: PageServerLoad = async ({ locals, url }) => {
  const auth = fromLocals(locals);
  const page = parseInt(url.searchParams.get('page') || '1', 10);
  const limit = 50;

  try {
    const result = await new OrgService(auth).list({ limit, skip: (page - 1) * limit });
    const items = result.items || [];

    // No member counts: `orgIds` is not a declared filter on User, so the
    // service cannot answer "which users belong to this organisation". Add it to the
    // User entity's `filters` in the blueprint and the column appears on the next
    // generate — the page is written to pick it up without further change.
    return { items, counts: null, total: result.totalCount ?? items.length, page, limit };
  } catch (err: any) {
    console.error('[admin] Failed to load organisation list:', err.message);
    return { items: [], counts: null, total: 0, page, limit };
  }
};

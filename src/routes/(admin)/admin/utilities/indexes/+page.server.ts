/**
 * MongoDB index management.
 *
 * Deployments run with `autoIndex` on, so newly declared indexes are built at boot — but
 * nothing drops the ones the generator stopped declaring. Those accumulate, and an
 * undeclared *unique* index keeps rejecting writes that the application believes are
 * legal. Fixing it has meant a mongo shell, which a container does not offer.
 *
 * Both actions are deliberately narrow: build one named declared index, or drop one named
 * index after its name is typed back. There is no "sync everything" button, because
 * Mongoose's syncIndexes() drops every undeclared index in a single unreviewable step —
 * the blast radius this page exists to avoid.
 */
import type { PageServerLoad, Actions } from './$types';
import { fail, error } from '@sveltejs/kit';
import { fromLocals } from '@core/auth/guard';
import { getIndexInventory, dropIndex, createDeclaredIndex } from '@core/db/indexes';
// Imported for its registration side effect as much as for the count.
//
// Mongoose only knows a model once the module defining it has been imported, and the
// inventory reads `mongoose.models`. MetadataService statically imports every entity
// service, each of which pulls in its repo and therefore its model, so this one import
// registers all of them. Without it the page reports an inventory of whatever happened to
// be loaded — a check that looks clean because it examined nothing.
import { MetadataService } from '@generated/datalayer/services';
import { systemAuth } from '@generated/datalayer/services';

/**
 * SvelteKit's `error()` rather than a bare throw: a plain Error carrying a `status`
 * property is translated by `load`, but inside a form action it surfaces as a 500
 * "Internal Error". The request was refused either way — the status was just lying about
 * why.
 */
function requireAdmin(auth: any) {
  // `globalRoles`, not `roles`. This page reports on the database itself — every index on
  // every collection — and under tenant-keyed roles `roles` is `global ∪ roles[activeTenant]`,
  // so an admin of one organisation holds the same 'ADMIN' string. There is no tenant here
  // to confine the answer to. Falls back to `roles`, which IS global for an app that has not
  // opted into tenant-keyed roles; see isPlatformAdmin() in @core/auth/route-guards.
  const roles: string[] = auth?.globalRoles ?? auth?.roles ?? [];
  if (!roles.includes('ADMIN')) error(403, 'Administrator access required.');
}

export const load: PageServerLoad = async ({ locals }) => {
  const auth = fromLocals(locals);
  requireAdmin(auth);

  try {
    const inventory = await getIndexInventory();

    // Cross-check rather than trust. If fewer models are registered than there are
    // entities, the inventory is incomplete and every "undeclared" verdict in it is
    // suspect — so say so instead of rendering a confident list.
    //
    // Span-tenant on purpose: indexes are a property of the deployment, not of one
    // organisation, so this must not be narrowed by the caller's active tenant.
    let entityCount: number | null = null;
    try {
      entityCount = (await new MetadataService(systemAuth()).getEntityList()).length;
    } catch {
      entityCount = null;   // the warning is a nicety; never fail the page for it
    }

    return { inventory, entityCount, error: null as string | null };
  } catch (err: any) {
    return {
      inventory: null,
      entityCount: null,
      error: err?.message ?? String(err)
    };
  }
};

export const actions: Actions = {
  drop: async ({ request, locals }) => {
    const auth = fromLocals(locals);
    // Checked here and not only in `load`: a form action does not run the page's load, so
    // without this the POST is unguarded even though the page that renders it is not.
    requireAdmin(auth);

    const fd = await request.formData();
    const collection = fd.get('collection')?.toString() ?? '';
    const name = fd.get('name')?.toString() ?? '';
    const confirm = fd.get('confirm')?.toString().trim() ?? '';

    if (!collection || !name) return fail(400, { error: 'Missing collection or index name.' });

    try {
      const message = await dropIndex(collection, name, confirm);
      return { ok: true, message };
    } catch (err: any) {
      return fail(400, { error: err?.message ?? String(err) });
    }
  },

  create: async ({ request, locals }) => {
    const auth = fromLocals(locals);
    requireAdmin(auth);

    const fd = await request.formData();
    const collection = fd.get('collection')?.toString() ?? '';
    const signature = fd.get('signature')?.toString() ?? '';

    if (!collection || !signature) {
      return fail(400, { error: 'Missing collection or index signature.' });
    }

    try {
      const message = await createDeclaredIndex(collection, signature);
      return { ok: true, message };
    } catch (err: any) {
      // A unique that collides with existing data fails here, and the duplicate it names
      // is the actual thing to fix — surface it rather than "failed".
      return fail(400, { error: err?.message ?? String(err) });
    }
  }
};

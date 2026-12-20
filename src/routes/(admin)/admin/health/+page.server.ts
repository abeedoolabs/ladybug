/**
 * Health — service and database status.
 *
 * Reads the telemetry adapter in process, the same way /admin/telemetry does. It used to
 * `fetch('/api/v1/admin/telemetry')` from this load, which is an HTTP round trip to the
 * same process to call the same `getTelemetry().getStats()` that one line below now calls
 * directly — and it added two ways to fail that the direct call does not have: the
 * request must carry the admin cookie through, and the route must be mounted.
 *
 * Both pages therefore render one payload taken once. They could previously disagree, and
 * did: the Telemetry page read `dbStatus` from a mongoose instance that was never
 * connected, so a healthy database showed as disconnected on one page and not the other.
 * That cause is fixed in telemetry/db-status.ts; reading one source removes the shape of
 * the problem as well as the instance of it.
 *
 * NOT the same thing as /api/v1/health, which stays as it is: that endpoint exists for CI
 * and container healthchecks, returns 503 when degraded, and is deliberately cheap enough
 * to be polled. This page is for a person.
 *
 * Still open (worklist #27): whether Health and Telemetry should be one page at all. They
 * now show consistent data, which is the reported bug; what each is FOR is a product
 * decision and not one to make inside a bug fix.
 */
import type { PageServerLoad } from './$types';
import { requirePlatformAdmin } from '@core/auth/route-guards';
import { error } from '@sveltejs/kit';
import { getTelemetry } from '@generated/datalayer/telemetry';

export const load: PageServerLoad = async ({ locals }) => {
  // Checked here as well as by the (admin) layout, for the reason the telemetry page
  // gives: this reports on the whole process — memory, request paths, error messages —
  // so it is worth being explicit about who may read it.
  // Platform-wide, not the ADMIN role. Under tenant-keyed roles `auth.roles` is
  // `global ∪ roles[activeTenant]`, so an admin of ONE organisation arrives holding the
  // same 'ADMIN' string — and unlike an entity page there is no tenant here to confine
  // the answer to. See isPlatformAdmin() in @core/auth/route-guards.
  requirePlatformAdmin(locals);

  try {
    // Structured-clone through JSON: stats carry Date objects, which cannot cross the
    // server/client boundary as-is.
    const stats = JSON.parse(JSON.stringify(await getTelemetry().getStats()));
    return { stats, error: null as string | null };
  } catch (err: any) {
    // A blank panel beats a 500 on the page you opened to find out why things are
    // failing.
    console.error('[admin/health] failed to read stats:', err?.message);
    return { stats: null, error: err?.message ?? 'Telemetry unavailable' };
  }
};

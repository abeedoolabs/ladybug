/**
 * Redirect: Telemetry merged into /admin/health.
 *
 * The two pages read ONE source — `getTelemetry().getStats()` — behind the same
 * `requirePlatformAdmin` guard, rendered the same fifteen fields, and even shared the
 * `activity` nav icon. The only real differences were that this page showed
 * `memoryUsage.heapTotal` and `errorCount` while Health showed `memoryUsage.rss`, and
 * that Health auto-refreshed while this did not. All of that now lives on Health.
 *
 * They also disagreed about arithmetic: this page tested `errorRate > 0.05` as if it
 * were a fraction, where the adapter emits a percentage, so its error count was red from
 * the first error onward. Health's `> 5` is the correct reading and is what survived.
 *
 * A 301 rather than a deletion, following `(admin)/admin/docs/[...slug]`: bookmarks,
 * runbooks and anything an app linked keep working. Worklist #27 left the merge open as
 * a product decision after fixing the data disagreement; this is that decision.
 */
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
  throw redirect(301, '/admin/health');
};

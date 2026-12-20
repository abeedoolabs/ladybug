import type { PageServerLoad } from './$types';
import { requireUser } from '@core/auth/route-guards';
import { DeliveryService } from '@generated/datalayer/services';

const FILTERS = ['status', 'kind', 'severity', 'reporterType', 'area'] as const;
const LIMIT = 50;

export const load: PageServerLoad = async ({ locals, url, parent }) => {
  const auth = requireUser(locals);
  const { project } = await parent();
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);

  const criteria: Record<string, any> = { projectId: project.id, limit: LIMIT, page, sort: '-receivedAt' };
  const filters: Record<string, string> = {};
  for (const key of FILTERS) {
    const v = url.searchParams.get(key);
    if (v) criteria[key] = filters[key] = v;
  }
  const q = url.searchParams.get('q');
  if (q) criteria.q = filters.q = q;

  const result = await new DeliveryService(auth).list(criteria).catch(() => ({ items: [], totalCount: 0 }));
  return {
    items: result.items,
    total: result.totalCount,
    page,
    totalPages: Math.max(1, Math.ceil(result.totalCount / LIMIT)),
    filters
  };
};

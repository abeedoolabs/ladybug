import type { PageServerLoad } from './$types';
import { requireUser } from '@core/auth/route-guards';
import { DeliveryService } from '@generated/datalayer/services';

const FILTERS = ['projectId', 'status', 'kind', 'severity', 'reporterType', 'area'] as const;
const LIMIT = 50;

export const load: PageServerLoad = async ({ locals, url }) => {
  const auth = requireUser(locals);
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);

  // Only the filters actually present: an empty string is a real value to the service.
  const criteria: Record<string, any> = { limit: LIMIT, page, sort: '-receivedAt' };
  const filters: Record<string, string> = {};
  for (const key of FILTERS) {
    const v = url.searchParams.get(key);
    if (v) criteria[key] = filters[key] = v;
  }
  const q = url.searchParams.get('q');
  if (q) criteria.q = filters.q = q;

  let result = { items: [] as any[], totalCount: 0 };
  let loadError: string | null = null;
  try {
    result = await new DeliveryService(auth).list(criteria);
  } catch (err: any) {
    loadError = err?.details?.fieldErrors ? 'One of the filters is not valid.' : err?.message || 'Could not load deliveries.';
  }

  return {
    items: result.items,
    total: result.totalCount,
    page,
    totalPages: Math.max(1, Math.ceil(result.totalCount / LIMIT)),
    filters,
    loadError
  };
};

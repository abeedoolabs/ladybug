import type { PageServerLoad } from './$types';
import { fromLocals } from '@core/auth/guard';
import { BackendService } from '@generated/datalayer/services';

export const load: PageServerLoad = async ({ locals, url }) => {
  const auth = fromLocals(locals);

  const page = parseInt(url.searchParams.get('page') || '1', 10);
  const limit = 20;
  const search = url.searchParams.get('search') || '';
  const providerFilter = url.searchParams.get('provider') || '';
  const lastCheckStatusFilter = url.searchParams.get('lastCheckStatus') || '';

  try {
    const criteria: Record<string, any> = { limit, skip: (page - 1) * limit };
    if (search) criteria.q = search;
    if (providerFilter) criteria.provider = providerFilter;
    if (lastCheckStatusFilter) criteria.lastCheckStatus = lastCheckStatusFilter;

    const svc = new BackendService(auth);
    const result = await svc.list(criteria);

    return {
      items: result.items || [],
      total: result.totalCount ?? 0,
      page,

      totalPages: Math.ceil((result.totalCount ?? 0) / limit),
      filters: { search, provider: providerFilter, lastCheckStatus: lastCheckStatusFilter }
    };
  } catch (err: any) {
    return {
      items: [],
      total: 0,
      page: 1,
      totalPages: 1,
      filters: { search: '', provider: '', lastCheckStatus: '' },
      error: err.message || 'Failed to load backends.'
    };
  }
};

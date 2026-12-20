import type { PageServerLoad } from './$types';
import { fromLocals } from '@core/auth/guard';
import { ChannelService } from '@generated/datalayer/services';

export const load: PageServerLoad = async ({ locals, url }) => {
  const auth = fromLocals(locals);

  const page = parseInt(url.searchParams.get('page') || '1', 10);
  const limit = 20;
  const search = url.searchParams.get('search') || '';
  const kindFilter = url.searchParams.get('kind') || '';
  const contentFilter = url.searchParams.get('content') || '';
  const lastStatusFilter = url.searchParams.get('lastStatus') || '';

  try {
    const criteria: Record<string, any> = { limit, skip: (page - 1) * limit };
    if (search) criteria.q = search;
    if (kindFilter) criteria.kind = kindFilter;
    if (contentFilter) criteria.content = contentFilter;
    if (lastStatusFilter) criteria.lastStatus = lastStatusFilter;

    const svc = new ChannelService(auth);
    const result = await svc.list(criteria);

    return {
      items: result.items || [],
      total: result.totalCount ?? 0,
      page,

      totalPages: Math.ceil((result.totalCount ?? 0) / limit),
      filters: { search, kind: kindFilter, content: contentFilter, lastStatus: lastStatusFilter }
    };
  } catch (err: any) {
    return {
      items: [],
      total: 0,
      page: 1,
      totalPages: 1,
      filters: { search: '', kind: '', content: '', lastStatus: '' },
      error: err.message || 'Failed to load channels.'
    };
  }
};

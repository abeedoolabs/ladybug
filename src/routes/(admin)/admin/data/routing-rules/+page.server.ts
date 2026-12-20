import type { PageServerLoad } from './$types';
import { fromLocals } from '@core/auth/guard';
import { RoutingRuleService } from '@generated/datalayer/services';

export const load: PageServerLoad = async ({ locals, url }) => {
  const auth = fromLocals(locals);

  const page = parseInt(url.searchParams.get('page') || '1', 10);
  const limit = 20;
  const search = url.searchParams.get('search') || '';
  const matchKindFilter = url.searchParams.get('matchKind') || '';
  const matchSeverityFilter = url.searchParams.get('matchSeverity') || '';
  const matchReporterTypeFilter = url.searchParams.get('matchReporterType') || '';

  try {
    const criteria: Record<string, any> = { limit, skip: (page - 1) * limit };
    if (search) criteria.q = search;
    if (matchKindFilter) criteria.matchKind = matchKindFilter;
    if (matchSeverityFilter) criteria.matchSeverity = matchSeverityFilter;
    if (matchReporterTypeFilter) criteria.matchReporterType = matchReporterTypeFilter;

    const svc = new RoutingRuleService(auth);
    const result = await svc.list(criteria);

    return {
      items: result.items || [],
      total: result.totalCount ?? 0,
      page,

      totalPages: Math.ceil((result.totalCount ?? 0) / limit),
      filters: { search, matchKind: matchKindFilter, matchSeverity: matchSeverityFilter, matchReporterType: matchReporterTypeFilter }
    };
  } catch (err: any) {
    return {
      items: [],
      total: 0,
      page: 1,
      totalPages: 1,
      filters: { search: '', matchKind: '', matchSeverity: '', matchReporterType: '' },
      error: err.message || 'Failed to load routing-rules.'
    };
  }
};

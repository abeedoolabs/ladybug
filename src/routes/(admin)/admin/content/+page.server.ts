import type { PageServerLoad } from './$types';
import { fromLocals } from '@core/auth/guard';
import { ContentBaseService } from '@generated/datalayer/services';
import { MetadataService } from '@generated/datalayer/services';

export const load: PageServerLoad = async ({ locals, url }) => {
  const auth = fromLocals(locals);

  const type = url.searchParams.get('type') || '';
  const status = url.searchParams.get('status') || '';
  const search = url.searchParams.get('search') || '';
  const cursor = url.searchParams.get('cursor') || '';

  try {
    const contentService = new ContentBaseService(auth);
    const criteria: Record<string, any> = { limit: 50 };
    if (type) criteria.types = [type];
    if (status) criteria.status = status;
    if (search) criteria.q = search;
    if (cursor) criteria.cursor = cursor;

    const [feed, stats] = await Promise.all([
      contentService.getFeed(criteria),
      contentService.getStats()
    ]);

    return {
      items: feed.items || [],
      nextCursor: feed.nextCursor,
      totalCount: feed.totalCount,
      stats,
      filters: { type, status, search }
    };
  } catch (err: any) {
    console.error('[admin content] Failed to load content:', err.message);
    return {
      items: [],
      nextCursor: undefined,
      totalCount: 0,
      stats: { totalByType: {}, totalByStatus: {}, recentActivity: [] },
      filters: { type: '', status: '', search: '' }
    };
  }
};

/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

/**
 * ContentBaseService - Universal service for entities that extend ContentBase
 *
 * Provides cross-entity operations for any entity with content fields:
 * - Mixed content feeds
 * - Content search across types
 * - Status management (draft/published/archived)
 * - Tag-based operations
 * - Content analytics
 */
import { BaseService } from './_base.service';
import type { ServiceAuth } from '@core/auth/guard';
// Import all entity services that extend ContentBase
import { ProfileService } from './profile.service';
interface ContentItem {
  id: string;
  type: string; // Entity type (concept, blog, etc.)
  title: string;
  slug?: string;
  summary?: string;
  tags: string[];
  status: 'draft' | 'published' | 'archived';
  publishedAt?: string;
  featuredImage?: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}
interface ContentSearchCriteria {
  q?: string;           // Text search across title/summary
  tags?: string[];      // Filter by tags
  status?: 'draft' | 'published' | 'archived';
  types?: string[];     // Filter by entity types
  limit?: number;
  cursor?: string;
  ownerId?: string;
}
interface ContentFeedResult {
  items: ContentItem[];
  nextCursor?: string;
  totalCount?: number;
}
export class ContentBaseService extends BaseService {
  /**
   * Telemetry attribution. The base class throws, so a service without this logs
   * `entity: "unknown"` on every call — oneTomy met ~80 identical
   * `unknown.list: Access denied` lines and had to read the generator to learn which
   * entity had refused.
   */
  protected getEntityName(): string {
    return 'contentbase';
}
  private services: Record<string, any> = {};
  constructor(auth: ServiceAuth) {
    super(auth);
    // Initialize content entity services
        this.services['profile'] = new ProfileService(auth);
}
  /**
   * Get mixed content feed from all content entities
   */
  async getFeed(criteria: ContentSearchCriteria = {}): Promise<ContentFeedResult> {
    this.guard.requireSignedIn();
    const limit = Math.min(100, Math.max(1, criteria.limit || 20));
    const entityTypes = criteria.types || Object.keys(this.services);
    // Get content from each entity type in parallel
    const promises = entityTypes.map(async (entityType) => {
      const service = this.services[entityType];
      if (!service) return [];
      try {
        // Check if user has permission to view this entity type
        const hasViewAll = await this.hasPermission(`${entityType}:view:all`);
        const hasViewOwn = await this.hasPermission(`${entityType}:view:own`);
        if (!hasViewAll && !hasViewOwn) {
          return [];
}
        // Build criteria for this entity
        const entityCriteria: any = {
          limit: Math.ceil(limit * 1.5), // Get extra to account for filtering
          cursor: criteria.cursor,
    ownerId: criteria.ownerId
};
        // Add content-specific filters
        if (criteria.q) entityCriteria.q = criteria.q;
        if (criteria.tags) entityCriteria.tags = criteria.tags;
        if (criteria.status) entityCriteria.status = criteria.status;
        // If user only has 'own' permission, scope to their resources
        if (hasViewOwn && !hasViewAll) {
          entityCriteria.ownerId = this.ownerIdOrThrow();
}
        const result = await service.list(entityCriteria);
        // Transform to ContentItem format
        return result.items.map((item: any) => this.toContentItem(item, entityType));
} catch (error) {
        console.warn(`Error fetching ${entityType} for content feed:`, error);
        return [];
}
});
    const results = await Promise.all(promises);
    const allItems = results.flat();
    // Sort by publication date (publishedAt) or creation date
    allItems.sort((a, b) => {
      const aDate = new Date(a.publishedAt || a.createdAt).getTime();
      const bDate = new Date(b.publishedAt || b.createdAt).getTime();
      return bDate - aDate; // Newest first
});
    // Apply final limit and pagination
    const items = allItems.slice(0, limit);
    const nextCursor = allItems.length > limit ? allItems[limit].id : undefined;
    return {
      items,
    nextCursor,
    totalCount: allItems.length
};
}
  /**
   * Search content across all entity types
   */
  async search(query: string, options: Omit<ContentSearchCriteria, 'q'> = {}): Promise<ContentFeedResult> {
    return this.getFeed({ ...options, q: query });
}
  /**
   * Get content by status across all types
   */
  async getByStatus(status: 'draft' | 'published' | 'archived', options: Omit<ContentSearchCriteria, 'status'> = {}): Promise<ContentFeedResult> {
    return this.getFeed({ ...options, status });
}
  /**
   * Get content by tags across all types
   */
  async getByTags(tags: string[], options: Omit<ContentSearchCriteria, 'tags'> = {}): Promise<ContentFeedResult> {
    return this.getFeed({ ...options, tags });
}
  /**
   * Get all unique tags across all content entities
   */
  async getAllTags(): Promise<string[]> {
    this.guard.requireSignedIn();
    const allTags = new Set<string>();
    const promises = Object.entries(this.services).map(async ([entityType, service]) => {
      try {
        // Check permissions
        const hasViewAll = await this.hasPermission(`${entityType}:view:all`);
        const hasViewOwn = await this.hasPermission(`${entityType}:view:own`);
        if (!hasViewAll && !hasViewOwn) {
          return;
}
        // Get all items for this entity type
        const criteria: any = { limit: 200 }; // Max limit from CriteriaBase schema
        if (hasViewOwn && !hasViewAll) {
          criteria.ownerId = this.ownerIdOrThrow();
}
        const result = await service.list(criteria);
        result.items.forEach((item: any) => {
          if (item.tags && Array.isArray(item.tags)) {
            item.tags.forEach((tag: string) => allTags.add(tag));
}
});
} catch (error) {
        console.warn(`Error fetching tags from ${entityType}:`, error);
}
});
    await Promise.all(promises);
    return Array.from(allTags).sort();
}
  /**
   * Bulk update status across multiple content items
   */
  async bulkUpdateStatus(
    items: Array<{ type: string; id: string }>,
    status: 'draft' | 'published' | 'archived'
  ): Promise<{ success: number; errors: Array<{ type: string; id: string; error: string }> }> {
    this.guard.requireSignedIn();
    const results = { success: 0, errors: [] as Array<{ type: string; id: string; error: string }> };
    for (const item of items) {
      try {
        const service = this.services[item.type];
        if (!service) {
          results.errors.push({ ...item, error: `Unknown entity type: ${item.type}` });
          continue;
}
        // Update the item
        const updated = await service.update(item.id, { status });
        if (updated) {
          results.success++;
} else {
          results.errors.push({ ...item, error: 'Item not found' });
}
} catch (error) {
        results.errors.push({ ...item, error: error instanceof Error ? error.message : 'Unknown error' });
}
}
    return results;
}
  /**
   * Get content statistics
   */
  async getStats(): Promise<{
    totalByType: Record<string, number>;
    totalByStatus: Record<string, number>;
    recentActivity: ContentItem[];
}> {
    this.guard.requireSignedIn();
    const totalByType: Record<string, number> = {};
    const totalByStatus: Record<string, number> = { draft: 0, published: 0, archived: 0 };
    const allItems: ContentItem[] = [];
    const promises = Object.entries(this.services).map(async ([entityType, service]) => {
      try {
        // Check permissions
        const hasViewAll = await this.hasPermission(`${entityType}:view:all`);
        const hasViewOwn = await this.hasPermission(`${entityType}:view:own`);
        if (!hasViewAll && !hasViewOwn) {
          totalByType[entityType] = 0;
          return;
}
        const criteria: any = { limit: 200 }; // Max limit from CriteriaBase schema
        if (hasViewOwn && !hasViewAll) {
          criteria.ownerId = this.ownerIdOrThrow();
}
        const result = await service.list(criteria);
        totalByType[entityType] = result.items.length;
        // Process items for status counts and recent activity
        result.items.forEach((item: any) => {
          const contentItem = this.toContentItem(item, entityType);
          allItems.push(contentItem);
          totalByStatus[contentItem.status]++;
});
} catch (error) {
        console.warn(`Error getting stats for ${entityType}:`, error);
        totalByType[entityType] = 0;
}
});
    await Promise.all(promises);
    // Get recent activity (last 10 items)
    allItems.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    const recentActivity = allItems.slice(0, 10);
    return {
      totalByType,
    totalByStatus,
    recentActivity
};
}
  /**
   * Transform any content entity to ContentItem format
   */
  private toContentItem(item: any, entityType: string): ContentItem {
    return {
      id: item.id,
    type: entityType,
    title: item.title || `${entityType} ${item.id}`,
    slug: item.slug,
    summary: item.summary,
    tags: item.tags || [],
    status: item.status || 'draft',
    publishedAt: item.publishedAt,
    featuredImage: item.featuredImage,
    ownerId: item.ownerId,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt
};
}
}
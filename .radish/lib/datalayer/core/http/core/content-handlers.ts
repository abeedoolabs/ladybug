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

import { ContentBaseService } from '../../../services/content-base.service.js';
import type { RequestContext } from './types';
import { createServiceAuth } from '../../auth/service-auth';
export function makeContentHandlers() {
  // Get mixed content feed
  const getFeed = async (ctx: RequestContext) => {
    const { query, auth } = ctx;
    const serviceAuth = createServiceAuth(auth);
    const service = new ContentBaseService(serviceAuth);
    const criteria = {
      q: query.q as string,
    tags: query.tags ? (Array.isArray(query.tags) ? query.tags : [query.tags]) as string[] : undefined,
    status: query.status as 'draft' | 'published' | 'archived',
    types: query.types ? (Array.isArray(query.types) ? query.types : [query.types]) as string[] : undefined,
    limit: query.limit ? parseInt(query.limit as string) : undefined,
    cursor: query.cursor as string,
    ownerId: query.ownerId as string
};
    return await service.getFeed(criteria);
};
  // Search content across all types
  const search = async (ctx: RequestContext) => {
    const { query, auth } = ctx;
    const serviceAuth = createServiceAuth(auth);
    const service = new ContentBaseService(serviceAuth);
    const searchQuery = query.q as string;
    if (!searchQuery) {
      throw new Error('Search query (q) is required');
}
    const options = {
      tags: query.tags ? (Array.isArray(query.tags) ? query.tags : [query.tags]) as string[] : undefined,
    status: query.status as 'draft' | 'published' | 'archived',
    types: query.types ? (Array.isArray(query.types) ? query.types : [query.types]) as string[] : undefined,
    limit: query.limit ? parseInt(query.limit as string) : undefined,
    cursor: query.cursor as string,
    ownerId: query.ownerId as string
};
    return await service.search(searchQuery, options);
};
  // Get content by status
  const getByStatus = async (ctx: RequestContext) => {
    const { params, query, auth } = ctx;
    const serviceAuth = createServiceAuth(auth);
    const service = new ContentBaseService(serviceAuth);
    const { status } = params as { status: 'draft' | 'published' | 'archived' };
    if (!['draft', 'published', 'archived'].includes(status)) {
      throw new Error('Invalid status. Must be draft, published, or archived');
}
    const options = {
      tags: query.tags ? (Array.isArray(query.tags) ? query.tags : [query.tags]) as string[] : undefined,
    types: query.types ? (Array.isArray(query.types) ? query.types : [query.types]) as string[] : undefined,
    limit: query.limit ? parseInt(query.limit as string) : undefined,
    cursor: query.cursor as string,
    ownerId: query.ownerId as string
};
    return await service.getByStatus(status, options);
};
  // Get content by tags
  const getByTags = async (ctx: RequestContext) => {
    const { query, auth } = ctx;
    const serviceAuth = createServiceAuth(auth);
    const service = new ContentBaseService(serviceAuth);
    const tags = query.tags ? (Array.isArray(query.tags) ? query.tags : [query.tags]) as string[] : [];
    if (tags.length === 0) {
      throw new Error('At least one tag is required');
}
    const options = {
      status: query.status as 'draft' | 'published' | 'archived',
    types: query.types ? (Array.isArray(query.types) ? query.types : [query.types]) as string[] : undefined,
    limit: query.limit ? parseInt(query.limit as string) : undefined,
    cursor: query.cursor as string,
    ownerId: query.ownerId as string
};
    return await service.getByTags(tags, options);
};
  // Get all tags
  const getAllTags = async (ctx: RequestContext) => {
    const { auth } = ctx;
    const serviceAuth = createServiceAuth(auth);
    const service = new ContentBaseService(serviceAuth);
    return await service.getAllTags();
};
  // Bulk update status
  const bulkUpdateStatus = async (ctx: RequestContext) => {
    const { body, auth } = ctx;
    const serviceAuth = createServiceAuth(auth);
    const service = new ContentBaseService(serviceAuth);
    const { items, status } = body as {
      items: Array<{ type: string; id: string }>;
      status: 'draft' | 'published' | 'archived';
};
    if (!items || !Array.isArray(items)) {
      throw new Error('Items array is required');
}
    if (!['draft', 'published', 'archived'].includes(status)) {
      throw new Error('Invalid status. Must be draft, published, or archived');
}
    return await service.bulkUpdateStatus(items, status);
};
  // Get content statistics
  const getStats = async (ctx: RequestContext) => {
    const { auth } = ctx;
    const serviceAuth = createServiceAuth(auth);
    const service = new ContentBaseService(serviceAuth);
    return await service.getStats();
};
  return {
    getFeed,
    search,
    getByStatus,
    getByTags,
    getAllTags,
    bulkUpdateStatus,
    getStats
};
}
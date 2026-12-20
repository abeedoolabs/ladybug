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

import { BaseService } from './_base.service';
import { JobSnapshotRepo } from '@core/repos/jobsnapshot.repo';
import { createJobSnapshotSchema, updateJobSnapshotSchema } from '@datalayer/contracts/jobsnapshot';
import { resolveMacros } from '@core/util/defaults';
import type { ServiceAuth } from '@core/auth/guard';
import { createError } from '@core/util/errors';
// ═══════════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════════
export interface SeriesQuery {
  /** Handler key (required) */
  handler: string;
  /** Filter to specific dimension values, e.g. { segment: 'all', group: 'Backorder' } */
  dimensions?: Record<string, string>;
  /** Filter to specific metric keys */
  metrics?: string[];
  /** Start of time range (inclusive) */
  from?: string;
  /** End of time range (inclusive) */
  to?: string;
  /** Limit results (default: 1000) */
  limit?: number;
  /** Sort direction by bucket (default: 'asc') */
  sort?: 'asc' | 'desc';
}
export interface SeriesPoint {
  bucket: string;
  bucketGrain: string;
  dimensions: Record<string, string>;
  metrics: Record<string, number>;
  capturedAt: string;
  jobExecutionId?: string;
}
export interface RollupQuery {
  /** Handler key (required) */
  handler: string;
  /** Filter to specific dimension values */
  dimensions?: Record<string, string>;
  /** Start of time range (inclusive) */
  from?: string;
  /** End of time range (inclusive) */
  to?: string;
}
export interface RollupResult {
  /** Number of data points aggregated */
  count: number;
  /** Aggregated metrics — gauges averaged, counters summed, weighted averages computed */
  metrics: Record<string, number>;
  /** Which metric keys were weighted-averaged (and by what) */
  weightedBy: Record<string, string>;
  /** Range covered */
  from: string | null;
  to: string | null;
}
// Re-export snapshot declaration types for handler registration
export type { SnapshotDeclaration, SnapshotDimensionDeclaration, SnapshotMetricDeclaration, BucketGrain, MetricType } from '../jobs/snapshot-buffer';
// ═══════════════════════════════════════════════════════════════════
// Service
// ═══════════════════════════════════════════════════════════════════
export class JobSnapshotService extends BaseService {
  /**
   * Telemetry attribution. The base class throws, so a service without this logs
   * `entity: "unknown"` on every call — oneTomy met ~80 identical
   * `unknown.list: Access denied` lines and had to read the generator to learn which
   * entity had refused.
   */
  protected getEntityName(): string {
    return 'jobsnapshot';
}
  private repo = new JobSnapshotRepo(this.tenantScopeForRepo());
  private entityName = 'jobsnapshot';
  constructor(auth: ServiceAuth) {
    super(auth);
}
  // ─────────────────────────────────────────────────────────────────
  // Standard CRUD
  // ─────────────────────────────────────────────────────────────────
  list = async (criteria: any) => {
    return this.instrument('list', async () => {
      const hasViewAll = await this.hasPermission(`${this.entityName}:view:all`);
      criteria = this.applyTenantPartition(criteria);
      if (hasViewAll) return this.repo.list(criteria);
      this.guard.requireSignedIn();
      throw createError.forbidden();
});
};
  get = async (id: string) => {
    return this.instrument('get', async () => {
      const item = await this.repo.get(id);
      if (!item) return null;
      const hasViewAll = await this.hasPermission(`${this.entityName}:view:all`);
      if (hasViewAll) return item;
      this.guard.requireSignedIn();
      throw createError.forbidden();
});
};
  getById = async (id: string) => this.get(id);
  create = async (input: unknown) => {
    return this.instrument('create', async () => {
      this.guard.requireSignedIn();
      const hasCreate = await this.hasPermission(`${this.entityName}:create`);
      if (!hasCreate) throw createError.forbidden();
      const data = await this.enforceWritePolicy(createJobSnapshotSchema.parse(input));
      const resolved = resolveMacros(data, { userId: this.auth.userId });
      return this.repo.create(this.withTenant(resolved));
});
};
  update = async (id: string, input: unknown) => {
    return this.instrument('update', async () => {
      this.guard.requireSignedIn();
      const hasEditAll = await this.hasPermission(`${this.entityName}:edit:all`);
      if (!hasEditAll) throw createError.forbidden();
      const data = await this.enforceWritePolicy(updateJobSnapshotSchema.parse(input));
      const resolved = resolveMacros(data, { userId: this.auth.userId });
      return this.repo.update(id, resolved);
});
};
  remove = async (id: string) => {
    return this.instrument('remove', async () => {
      this.guard.requireSignedIn();
      const hasSystemAdmin = await this.hasPermission('system:admin');
      if (!hasSystemAdmin) throw createError.forbidden();
      const item = await this.repo.get(id);
      if (!item) return null;
      return this.repo.remove(id);
});
};
  delete = async (id: string) => this.remove(id);
  count = async (criteria: any = {}) => {
    return this.instrument('count', async () => {
      const hasViewAll = await this.hasPermission(`${this.entityName}:view:all`);
      if (hasViewAll) return this.repo.count(criteria);
      this.guard.requireSignedIn();
      throw createError.forbidden();
});
};
  // ─────────────────────────────────────────────────────────────────
  // Upsert — used by SnapshotBuffer.flush()
  // ─────────────────────────────────────────────────────────────────
  /**
   * Upsert a snapshot by (jobId, bucket, dimensionHash).
   * Called by the snapshot buffer after a successful job run.
   * Requires system:admin or jobsnapshot:create permission.
   */
  upsert = async (doc: Record<string, any>) => {
    return this.instrument('upsert', async () => {
      this.guard.requireSignedIn();
      const hasCreate = await this.hasPermission(`${this.entityName}:create`);
      const hasAdmin = await this.hasPermission('system:admin');
      if (!hasCreate && !hasAdmin) throw createError.forbidden();
      const filter = {
        jobId: doc.jobId,
    bucket: doc.bucket,
    dimensionHash: doc.dimensionHash
};
      return this.repo.upsert(filter, doc);
});
};
  // ─────────────────────────────────────────────────────────────────
  // Series — time series query
  // ─────────────────────────────────────────────────────────────────
  /**
   * Query a time series of snapshot points for a handler.
   *
   * Returns raw metric values per bucket — suitable for charting.
   * Dimension filtering is partial-match: { segment: 'all' } returns all
   * points where segment='all' regardless of other dimension values.
   *
   * @example
   *   const points = await svc.series({
   *     handler: 'orders:fo-backlog-report',
   *     dimensions: { segment: 'all', group: 'Backorder' },
   *     from: '2026-09-01',
   *     to: '2026-09-08'
   *   });
   */
  series = async (query: SeriesQuery): Promise<SeriesPoint[]> => {
    return this.instrument('series', async () => {
      const hasViewAll = await this.hasPermission(`${this.entityName}:view:all`);
      if (!hasViewAll) {
        this.guard.requireSignedIn();
        throw createError.forbidden();
}
      const filter: Record<string, any> = { handler: query.handler };
      // Dimension partial-match using dot notation
      if (query.dimensions) {
        for (const [key, value] of Object.entries(query.dimensions)) {
          filter[`dimensions.${key}`] = value;
}
}
      // Bucket range filter
      if (query.from || query.to) {
        filter.bucket = {};
        if (query.from) filter.bucket.$gte = query.from;
        if (query.to) filter.bucket.$lte = query.to;
}
      const limit = Math.min(query.limit || 1000, 10000);
      const sortDir = query.sort === 'desc' ? -1 : 1;
      const results = await this.repo.list({
        ...filter,
    limit,
    sort: { bucket: sortDir }
});
      return results.items.map((item: any) => {
        const point: SeriesPoint = {
          bucket: item.bucket,
    bucketGrain: item.bucketGrain,
    dimensions: item.dimensions,
    metrics: query.metrics
            ? pick(item.metrics, query.metrics)
            : item.metrics,
    capturedAt: item.capturedAt,
};
        if (item.jobExecutionId) {
          point.jobExecutionId = item.jobExecutionId;
}
        return point;
});
});
};
  // ─────────────────────────────────────────────────────────────────
  // Rollup — aggregation across buckets
  // ─────────────────────────────────────────────────────────────────
  /**
   * Aggregate snapshot points across a time range.
   *
   * Aggregation rules:
   *   - gauge  → average (or weighted average if weightBy is declared)
   *   - counter → sum
   *
   * The metric declarations are read from the snapshot document metadata.
   * If no declaration is available, all metrics are treated as gauges (averaged).
   *
   * @example
   *   const summary = await svc.rollup({
   *     handler: 'orders:fo-backlog-report',
   *     dimensions: { segment: 'all', group: 'total' },
   *     from: '2026-09-01',
   *     to: '2026-09-08'
   *   });
   *   // → { count: 8, metrics: { qty: 1432.5, avg_days: 27.8 }, weightedBy: { avg_days: 'qty' }, ... }
   */
  rollup = async (query: RollupQuery, metricDeclarations?: MetricDeclaration[]): Promise<RollupResult> => {
    return this.instrument('rollup', async () => {
      const hasViewAll = await this.hasPermission(`${this.entityName}:view:all`);
      if (!hasViewAll) {
        this.guard.requireSignedIn();
        throw createError.forbidden();
}
      // Build filter criteria — same logic as series(), but we paginate
      // through ALL matching points instead of capping at 10k.
      // Uses only list() so this works with any persistence adapter.
      const filter: Record<string, any> = { handler: query.handler };
      if (query.dimensions) {
        for (const [key, value] of Object.entries(query.dimensions)) {
          filter[`dimensions.${key}`] = value;
}
}
      if (query.from || query.to) {
        filter.bucket = {};
        if (query.from) filter.bucket.$gte = query.from;
        if (query.to) filter.bucket.$lte = query.to;
}
      // Build metric type/weight lookup from declarations
      const metricMeta = new Map<string, { type: string; weightBy?: string }>();
      if (metricDeclarations) {
        for (const m of metricDeclarations) {
          metricMeta.set(m.key, { type: m.type, weightBy: m.weightBy });
}
}
      // Accumulate across all pages — no cap, no silent truncation.
      // Safety: hard limit at 500k points with an explicit error so a
      // misconfigured query does not OOM the process.
      const PAGE_SIZE = 200;
      const HARD_LIMIT = 500_000;
      const sums: Record<string, number> = {};
      const counts: Record<string, number> = {};
      const weightSums: Record<string, number> = {};
      let totalPoints = 0;
      let firstBucket: string | null = null;
      let lastBucket: string | null = null;
      let page = 1;
      while (true) {
        const results = await this.repo.list({
          ...filter,
    limit: PAGE_SIZE,
    page,
    sort: { bucket: 1 }
});
        const items = results.items;
        if (items.length === 0) break;
        for (const item of items as any[]) {
          if (!firstBucket) firstBucket = item.bucket;
          lastBucket = item.bucket;
          const itemMetrics: Record<string, number> = item.metrics || {};
          for (const [key, value] of Object.entries(itemMetrics)) {
            if (typeof value !== 'number') continue;
            const meta = metricMeta.get(key);
            const type = meta?.type || 'gauge';
            if (type === 'counter') {
              sums[key] = (sums[key] || 0) + value;
} else {
              // Gauge — check for weighted average
              const weightKey = meta?.weightBy;
              if (weightKey && typeof itemMetrics[weightKey] === 'number') {
                const weight = itemMetrics[weightKey];
                sums[key] = (sums[key] || 0) + value * weight;
                weightSums[key] = (weightSums[key] || 0) + weight;
} else {
                sums[key] = (sums[key] || 0) + value;
                counts[key] = (counts[key] || 0) + 1;
}
}
}
}
        totalPoints += items.length;
        if (totalPoints >= HARD_LIMIT) {
          throw createError.validation(
            `Rollup exceeded ${HARD_LIMIT.toLocaleString()} points — ` +
            `narrow the time range or dimension filter. ` +
            `(${totalPoints.toLocaleString()} points fetched before abort)`
          );
}
        // Last page — fewer results than requested
        if (items.length < PAGE_SIZE) break;
        page++;
}
      if (totalPoints === 0) {
        return { count: 0, metrics: {}, weightedBy: {}, from: null, to: null };
}
      // Compute final values
      const metrics: Record<string, number> = {};
      const weightedBy: Record<string, string> = {};
      for (const [key, sum] of Object.entries(sums)) {
        const meta = metricMeta.get(key);
        const type = meta?.type || 'gauge';
        if (type === 'counter') {
          metrics[key] = sum;
} else if (weightSums[key]) {
          // Weighted average
          metrics[key] = sum / weightSums[key];
          weightedBy[key] = meta!.weightBy!;
} else if (counts[key]) {
          // Simple average
          metrics[key] = sum / counts[key];
}
}
      return {
        count: totalPoints,
    metrics,
    weightedBy,
    from: firstBucket,
    to: lastBucket
};
});
};
  // ─────────────────────────────────────────────────────────────────
  // Metadata
  // ─────────────────────────────────────────────────────────────────
  async getFieldsMetadata() {
    this.guard.requireSignedIn();
    const hasViewAll = await this.hasPermission(`${this.entityName}:view:all`);
    if (!hasViewAll) throw createError.forbidden();
    const metadata = await import('@datalayer/contracts/metadata/jobsnapshot.metadata');
    return metadata.JobSnapshotFieldsMetadata;
}
}
// ═══════════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════════
interface MetricDeclaration {
  key: string;
  type: string;
  weightBy?: string;
}
function pick<T extends Record<string, any>>(obj: T, keys: string[]): Partial<T> {
  const result: any = {};
  for (const key of keys) {
    if (key in obj) result[key] = obj[key];
}
  return result;
}
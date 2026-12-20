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
 * Job Snapshot Buffer
 *
 * Provides the context.snapshot() API for job handlers.
 * Validates calls against the declared snapshot shape, buffers them in memory,
 * and flushes to MongoDB on success (or discards on failure).
 *
 * Usage in the job scheduler:
 *
 *   import { SnapshotBuffer } from './snapshot-buffer';
 *
 *   // In executeJob():
 *   const buffer = new SnapshotBuffer(handlerConfig.snapshot, {
 *     jobId, handler, jobExecutionId, timezone: job.timezone
 *   });
 *   context.snapshot = buffer.record.bind(buffer);
 *
 *   // After handler completes successfully:
 *   const persisted = await buffer.flush();
 *
 *   // On failure:
 *   buffer.discard();
 */
import { createHash } from 'crypto';
// ═══════════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════════
export type BucketGrain = 'run' | 'hour' | 'day' | 'week';
export type MetricType = 'gauge' | 'counter';
export interface SnapshotDimensionDeclaration {
  key: string;
  label: string;
  /** Known values. If omitted, dimension is free-form (subject to cardinality cap). */
  values?: string[];
}
export interface SnapshotMetricDeclaration {
  key: string;
  label: string;
  type: MetricType;
  unit?: string;
  /** For averages: the companion metric to use as weight in rollups. */
  weightBy?: string;
}
export interface SnapshotDeclaration {
  bucket: BucketGrain;
  dimensions: SnapshotDimensionDeclaration[];
  metrics: SnapshotMetricDeclaration[];
}
export interface SnapshotJobContext {
  jobId: string;
  handler: string;
  jobExecutionId?: string;
  timezone?: string;
}
interface BufferedSnapshot {
  dimensions: Record<string, string>;
  dimensionHash: string;
  metrics: Record<string, number>;
}
// ═══════════════════════════════════════════════════════════════════
// Dimension hash
// ═══════════════════════════════════════════════════════════════════
/**
 * Deterministic hash of dimension key-value pairs.
 * Sorts keys to ensure { a: 1, b: 2 } and { b: 2, a: 1 } produce the same hash.
 * Uses first 16 chars of SHA-256 — collision-safe within a single job's cardinality cap.
 */
export function computeDimensionHash(dimensions: Record<string, string>): string {
  const sorted: Record<string, string> = {};
  for (const key of Object.keys(dimensions).sort()) {
    sorted[key] = dimensions[key];
}
  return createHash('sha256').update(JSON.stringify(sorted)).digest('hex').slice(0, 16);
}
// ═══════════════════════════════════════════════════════════════════
// Bucket formatting
// ═══════════════════════════════════════════════════════════════════
/**
 * Compute the bucket string for a given grain and timestamp.
 *
 * Formats:
 *   run  → executionId (caller must pass it)
 *   hour → YYYY-MM-DDTHH
 *   day  → YYYY-MM-DD
 *   week → YYYY-Www (ISO week)
 */
export function formatBucket(
  grain: BucketGrain,
    now: Date,
    timezone: string,
    executionId?: string
): string {
  if (grain === 'run') {
    if (!executionId) throw new Error('bucket grain "run" requires executionId');
    return executionId;
}
  // Format in the job's timezone using Intl
  const parts = getDatePartsInTZ(now, timezone);
  switch (grain) {
    case 'day':
      return `${parts.year}-${parts.month}-${parts.day}`;
    case 'hour':
      return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}`;
    case 'week':
      return formatISOWeek(now, timezone);
    default:
      throw new Error(`Unknown bucket grain: ${grain}`);
}
}
interface DateParts {
  year: string;
  month: string;
  day: string;
  hour: string;
}
function getDatePartsInTZ(date: Date, timezone: string): DateParts {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false
});
  const parts = Object.fromEntries(
    fmt.formatToParts(date).map(p => [p.type, p.value])
  );
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: (parts.hour || '00').padStart(2, '0')
};
}
/**
 * ISO 8601 week number (YYYY-Www) in the given timezone.
 * ISO week: week starts Monday, week 1 contains Jan 4.
 */
function formatISOWeek(date: Date, timezone: string): string {
  const parts = getDatePartsInTZ(date, timezone);
  // Reconstruct a local-midnight Date from the TZ-projected parts
  const local = new Date(`${parts.year}-${parts.month}-${parts.day}T00:00:00`);
  // Thursday of this week determines the ISO year and week
  const dayOfWeek = local.getDay() || 7; // Convert Sunday=0 to 7
  const thursday = new Date(local);
  thursday.setDate(local.getDate() + (4 - dayOfWeek));
  const yearStart = new Date(thursday.getFullYear(), 0, 1);
  const weekNo = Math.ceil((((thursday.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${thursday.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}
// ═══════════════════════════════════════════════════════════════════
// Snapshot Buffer
// ═══════════════════════════════════════════════════════════════════
/** Default per-job limit on distinct dimension tuples */
const DEFAULT_CARDINALITY_CAP = 1000;
export class SnapshotBuffer {
  private declaration: SnapshotDeclaration;
  private jobCtx: SnapshotJobContext;
  private buffer = new Map<string, BufferedSnapshot>();
  private flushed = false;
  private discarded = false;
  private cardinalityCap: number;
  // Pre-computed lookup sets for validation
  private validMetricKeys: Set<string>;
  private validDimensionKeys: Set<string>;
  private dimensionValues: Map<string, Set<string>>;
  constructor(
    declaration: SnapshotDeclaration,
    jobCtx: SnapshotJobContext,
    opts?: { cardinalityCap?: number }
  ) {
    this.declaration = declaration;
    this.jobCtx = jobCtx;
    this.cardinalityCap = opts?.cardinalityCap ?? DEFAULT_CARDINALITY_CAP;
    // Build validation indexes
    this.validMetricKeys = new Set(declaration.metrics.map(m => m.key));
    this.validDimensionKeys = new Set(declaration.dimensions.map(d => d.key));
    this.dimensionValues = new Map();
    for (const dim of declaration.dimensions) {
      if (dim.values) {
        this.dimensionValues.set(dim.key, new Set(dim.values));
}
}
    // Validate weightBy references at construction time
    for (const metric of declaration.metrics) {
      if (metric.weightBy && !this.validMetricKeys.has(metric.weightBy)) {
        throw new Error(
          `Snapshot declaration error: metric "${metric.key}" has weightBy: "${metric.weightBy}" ` +
          `but no metric with that key exists`
        );
}
}
}
  /**
   * Record a snapshot point. Call from the job handler via context.snapshot().
   *
   * Validates dimensions and metrics against the declaration.
   * Errors are thrown in development, logged as warnings in production.
   *
   * @param dimensions - Dimension key-value pairs, e.g. { segment: 'all', group: 'Backorder' }
   * @param metrics - Metric key-value pairs, e.g. { qty: 781, avg_days: 22.95 }
   */
  record(dimensions: Record<string, string>, metrics: Record<string, number>): void {
    if (this.flushed) {
      this.handleError('Cannot record after flush');
      return;
}
    if (this.discarded) {
      this.handleError('Cannot record after discard');
      return;
}
    // Validate dimensions
    for (const [key, value] of Object.entries(dimensions)) {
      if (!this.validDimensionKeys.has(key)) {
        this.handleError(`Unknown dimension key: "${key}". Declared: [${[...this.validDimensionKeys].join(', ')}]`);
        return;
}
      const allowedValues = this.dimensionValues.get(key);
      if (allowedValues && !allowedValues.has(value)) {
        this.handleError(
          `Dimension "${key}" value "${value}" not in declared values: [${[...allowedValues].join(', ')}]`
        );
        return;
}
}
    // Check all declared dimensions are present
    for (const key of this.validDimensionKeys) {
      if (!(key in dimensions)) {
        this.handleError(`Missing required dimension: "${key}"`);
        return;
}
}
    // Validate metrics
    for (const [key, value] of Object.entries(metrics)) {
      if (!this.validMetricKeys.has(key)) {
        this.handleError(`Unknown metric key: "${key}". Declared: [${[...this.validMetricKeys].join(', ')}]`);
        return;
}
      if (typeof value !== 'number' || !isFinite(value)) {
        this.handleError(`Metric "${key}" must be a finite number, got: ${value}`);
        return;
}
}
    const hash = computeDimensionHash(dimensions);
    // Cardinality check
    if (!this.buffer.has(hash) && this.buffer.size >= this.cardinalityCap) {
      this.handleError(
        `Cardinality cap reached (${this.cardinalityCap}). ` +
        `This dimension tuple would be #${this.buffer.size + 1}. ` +
        `Check that you are not passing high-cardinality values (IDs, timestamps) as dimensions.`
      );
      return;
}
    // Buffer (last write wins within a run — same tuple recorded twice overwrites)
    this.buffer.set(hash, {
      dimensions: sortedDimensions(dimensions),
    dimensionHash: hash,
    metrics: { ...metrics }
});
}
  /**
   * Flush buffered snapshots to the database via upsert.
   * Call after the job handler completes successfully.
   *
   * @param upsertFn - Function that persists one snapshot document (provided by the scheduler)
   * @returns Number of snapshots persisted
   */
  async flush(
    upsertFn: (doc: Record<string, any>) => Promise<void>
  ): Promise<number> {
    if (this.flushed) throw new Error('Already flushed');
    if (this.discarded) throw new Error('Already discarded');
    this.flushed = true;
    if (this.buffer.size === 0) return 0;
    const now = new Date();
    const bucket = formatBucket(
      this.declaration.bucket,
    now,
    this.jobCtx.timezone || 'UTC',
    this.jobCtx.jobExecutionId
    );
    let count = 0;
    for (const entry of this.buffer.values()) {
      await upsertFn({
        jobId: this.jobCtx.jobId,
    handler: this.jobCtx.handler,
    jobExecutionId: this.jobCtx.jobExecutionId,
    bucket,
    bucketGrain: this.declaration.bucket,
    dimensions: entry.dimensions,
    dimensionHash: entry.dimensionHash,
    metrics: entry.metrics,
    capturedAt: now.toISOString()
});
      count++;
}
    return count;
}
  /**
   * Discard all buffered snapshots. Call when the job fails.
   * Logs a summary if snapshots were buffered.
   */
  discard(): { discardedCount: number } {
    const count = this.buffer.size;
    this.discarded = true;
    this.buffer.clear();
    return { discardedCount: count };
}
  /** Number of buffered snapshot points */
  get size(): number {
    return this.buffer.size;
}
  /** The snapshot declaration this buffer validates against */
  get schema(): SnapshotDeclaration {
    return this.declaration;
}
  /**
   * Validation error handling.
   * Throws in development, logs a warning in production.
   */
  private handleError(message: string): void {
    const fullMsg = `[JobSnapshot:${this.jobCtx.handler}] ${message}`;
    if (process.env.NODE_ENV === 'production') {
      console.warn(fullMsg);
} else {
      throw new Error(fullMsg);
}
}
}
/** Sort dimension keys for deterministic storage */
function sortedDimensions(dims: Record<string, string>): Record<string, string> {
  const sorted: Record<string, string> = {};
  for (const key of Object.keys(dims).sort()) {
    sorted[key] = dims[key];
}
  return sorted;
}
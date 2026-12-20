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
 * Console Telemetry Adapter (Default)
 *
 * Tracks metrics in an in-memory ring buffer. No external dependencies.
 * Provides getStats() for the health endpoint and admin dashboard.
 */
import type {
  TelemetryAdapter,
    RequestMetric,
    ServiceMetric,
    ExternalCallMetric,
    TelemetryStats
} from './base.adapter';
import { logger } from '../logger';
import { getDbStatus } from '../db-status';
const BUFFER_SIZE = 2000;
const startTime = Date.now();
class RingBuffer<T> {
  private buffer: T[] = [];
  private index = 0;
  private count = 0;
  constructor(private maxSize: number) {}
  push(item: T) {
    if (this.buffer.length < this.maxSize) {
      this.buffer.push(item);
} else {
      this.buffer[this.index] = item;
}
    this.index = (this.index + 1) % this.maxSize;
    this.count++;
}
  getAll(): T[] {
    return [...this.buffer];
}
  getCount(): number {
    return this.count;
}
}
export class ConsoleAdapter implements TelemetryAdapter {
  private requests = new RingBuffer<RequestMetric>(BUFFER_SIZE);
  private serviceCalls = new RingBuffer<ServiceMetric>(BUFFER_SIZE);
  private externalCalls = new RingBuffer<ExternalCallMetric>(BUFFER_SIZE);
  private errors: { message: string; path?: string; timestamp: Date; context?: any }[] = [];
  private events: { name: string; data?: any; timestamp: Date }[] = [];
  trackRequest(data: RequestMetric): void {
    this.requests.push(data);
    // Log slow requests (>1s)
    if (data.duration > 1000) {
      logger.warn(`Slow request: ${data.method} ${data.path} ${data.duration}ms (${data.status})`, {
        correlationId: data.correlationId, duration: data.duration, status: data.status
});
}
}
  trackServiceCall(data: ServiceMetric): void {
    this.serviceCalls.push(data);
    if (data.success) return;
    // A REFUSAL IS NOT A FAULT. Every unsuccessful call used to be logged at ERROR, so an
    // unauthenticated probe of the API — or any client that forgot a header — filled the
    // error log with the access layers working exactly as designed. ladybug reported it:
    // "a bot probing the API would fill your logs with them", and an error log that is
    // mostly correct refusals is an error log nobody reads.
    //
    // A missing status means the error carried none, which for a layer that catches
    // everything is a genuine fault until proven otherwise.
    const status = data.status ?? 500;
    const where = `${data.entity}.${data.action}`;
    const context = {
      correlationId: data.correlationId,
    entity: data.entity,
    action: data.action,
    status,
    code: data.code
};
    if (status >= 500) {
      logger.error(`Service error: ${where}: ${data.error}`, context);
} else {
      // `info`, not `warn`. These are expected outcomes an operator should be able to
      // search for without them competing for attention with things that are broken — the
      // rate of them is a question for the metrics buffer, which still counts every one.
      logger.info(`Service refused: ${where}: ${data.error}`, context);
}
}
  trackExternalCall(data: ExternalCallMetric): void {
    this.externalCalls.push(data);
    // Log slow external calls (>2s)
    if (data.duration > 2000) {
      logger.warn(`Slow external call: ${data.service} ${data.method} ${data.endpoint} ${data.duration}ms (${data.status})`, {
        correlationId: data.correlationId, service: data.service, duration: data.duration
});
}
    if (!data.success) {
      logger.error(`External call failed: ${data.service} ${data.method} ${data.endpoint}: ${data.error}`, {
        correlationId: data.correlationId, service: data.service, status: data.status
});
}
}
  trackError(error: Error, context?: Record<string, any>): void {
    this.errors.push({
      message: error.message,
    path: context?.path,
    timestamp: new Date(),
    context
});
    // Keep only last 100 errors
    if (this.errors.length > 100) {
      this.errors = this.errors.slice(-100);
}
}
  trackEvent(name: string, data?: Record<string, any>): void {
    this.events.push({ name, data, timestamp: new Date() });
    if (this.events.length > 500) {
      this.events = this.events.slice(-500);
}
}
  async flush(): Promise<void> {
    // Console adapter is synchronous, nothing to flush
}
  /**
   * Get raw external call timeline data from the ring buffer.
   * Optionally filtered by service name (e.g., 'erp').
   * Use for time-series charts of external API performance.
   */
  getExternalCallTimeline(service?: string): ExternalCallMetric[] {
    const all = this.externalCalls.getAll();
    if (!service) return all;
    return all.filter(e => e.service === service);
}
  async getStats(): Promise<TelemetryStats> {
    return this.buildStats(false);
}
  /**
   * Get stats and reset counters. Used by Hub reporter for per-interval snapshots.
   * Returns stats for the current interval, then clears the ring buffers.
   */
  async getStatsAndReset(): Promise<TelemetryStats> {
    return this.buildStats(true);
}
  private async buildStats(reset: boolean): Promise<TelemetryStats> {
    const allRequests = this.requests.getAll();
    const allServiceCalls = this.serviceCalls.getAll();
    const allExternalCalls = this.externalCalls.getAll();
    const requestCount = this.requests.getCount();
    const errorCount = allRequests.filter(r => r.status >= 500).length;
    // Average response time
    const avgResponseTime = allRequests.length > 0
      ? Math.round(allRequests.reduce((sum, r) => sum + r.duration, 0) / allRequests.length)
      : 0;
    // Slowest endpoints (aggregate by path)
    const pathStats = new Map<string, { total: number; count: number }>();
    for (const r of allRequests) {
      // Normalize dynamic segments: /api/v1/products/abc123 → /api/v1/products/:id
      const normalized = r.path.replace(/\/[a-f0-9]{24}/g, '/:id');
      const stat = pathStats.get(normalized) || { total: 0, count: 0 };
      stat.total += r.duration;
      stat.count++;
      pathStats.set(normalized, stat);
}
    const slowestEndpoints = [...pathStats.entries()]
      .map(([path, stat]) => ({ path, avgMs: Math.round(stat.total / stat.count), count: stat.count }))
      .sort((a, b) => b.avgMs - a.avgMs)
      .slice(0, 10);
    // Service metrics (aggregate by entity + action)
    const svcStats = new Map<string, { total: number; count: number; errors: number }>();
    for (const s of allServiceCalls) {
      const key = `${s.entity}.${s.action}`;
      const stat = svcStats.get(key) || { total: 0, count: 0, errors: 0 };
      stat.total += s.duration;
      stat.count++;
      if (!s.success) stat.errors++;
      svcStats.set(key, stat);
}
    const serviceMetrics = [...svcStats.entries()]
      .map(([key, stat]) => {
        const [entity, action] = key.split('.');
        return { entity, action, avgMs: Math.round(stat.total / stat.count), count: stat.count, errorCount: stat.errors };
})
      .sort((a, b) => b.count - a.count);
    // DB status, from whoever owns the connection. NOT `await import('mongoose')`, which
    // resolved this package's copy rather than core's and reported every healthy database
    // as disconnected — see telemetry/db-status.ts.
    const dbStatus = getDbStatus();
    const mem = process.memoryUsage();
    // External call metrics (aggregate by service + endpoint)
    const extStats = new Map<string, { total: number; count: number; errors: number }>();
    for (const e of allExternalCalls) {
      const key = `${e.service}:${e.endpoint}`;
      const stat = extStats.get(key) || { total: 0, count: 0, errors: 0 };
      stat.total += e.duration;
      stat.count++;
      if (!e.success) stat.errors++;
      extStats.set(key, stat);
}
    const externalCallMetrics = [...extStats.entries()]
      .map(([key, stat]) => {
        const [service, endpoint] = key.split(':');
        return { service, endpoint, avgMs: Math.round(stat.total / stat.count), count: stat.count, errorCount: stat.errors };
})
      .sort((a, b) => b.count - a.count);
    // Reset buffers if requested (for interval-scoped snapshots)
    if (reset) {
      this.requests = new RingBuffer<RequestMetric>(BUFFER_SIZE);
      this.serviceCalls = new RingBuffer<ServiceMetric>(BUFFER_SIZE);
      this.externalCalls = new RingBuffer<ExternalCallMetric>(BUFFER_SIZE);
      this.errors = [];
      this.events = [];
}
    return {
      uptime: Math.round((Date.now() - startTime) / 1000),
    requestCount,
    errorCount,
    avgResponseTime,
    slowestEndpoints,
    recentErrors: this.errors.slice(-10).reverse(),
    errorRate: requestCount > 0 ? Math.round((errorCount / requestCount) * 10000) / 100 : 0,
    dbStatus,
    memoryUsage: {
        heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
    heapTotal: Math.round(mem.heapTotal / 1024 / 1024),
    rss: Math.round(mem.rss / 1024 / 1024)
  },
    serviceMetrics,
    externalCallMetrics,
    externalCallTimeline: allExternalCalls
};
}
}
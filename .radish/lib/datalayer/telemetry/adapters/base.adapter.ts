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
 * Abstract Telemetry Adapter
 *
 * Radish owns the telemetry contract — all APM backends implement this interface.
 * Swap backends by changing the adapter, not the application code.
 */
export interface RequestMetric {
  method: string;
  path: string;
  status: number;
  duration: number;
  correlationId?: string;
  userId?: string;
  ip?: string;
  userAgent?: string;
  timestamp: Date;
}
export interface ServiceMetric {
  entity: string;
  action: string;
  duration: number;
  success: boolean;
  error?: string;
  /**
   * HTTP status the failure maps to, when the error carried one.
   *
   * Here so an adapter can tell a REFUSAL from a FAULT. Without it every unsuccessful call
   * looked identical, and the console adapter logged all of them at ERROR — so an
   * unauthenticated probe of the API filled the error log with the system working
   * correctly, which is what ladybug reported.
   */
  status?: number;
  /** The AppError code, e.g. UNAUTHORIZED / FORBIDDEN / VALIDATION_ERROR. */
  code?: string;
  correlationId?: string;
  userId?: string;
  timestamp: Date;
}
export interface ExternalCallMetric {
  service: string;        // 'erp', 'payments', 'search', etc.
  endpoint: string;       // URL pathname (stripped of query for grouping)
  method: string;         // HTTP method
  status: number;         // HTTP status code
  duration: number;       // ms
  success: boolean;
  error?: string;
  correlationId?: string;
  timestamp: Date;
}
export interface TelemetryStats {
  uptime: number;
  requestCount: number;
  errorCount: number;
  avgResponseTime: number;
  slowestEndpoints: { path: string; avgMs: number; count: number }[];
  recentErrors: { message: string; path?: string; timestamp: Date }[];
  errorRate: number;
  dbStatus: 'connected' | 'disconnected' | 'unknown';
  memoryUsage: { heapUsed: number; heapTotal: number; rss: number };
  serviceMetrics: { entity: string; action: string; avgMs: number; count: number; errorCount: number }[];
  externalCallMetrics?: { service: string; endpoint: string; avgMs: number; count: number; errorCount: number }[];
  externalCallTimeline?: ExternalCallMetric[];
}
export interface TelemetryAdapter {
  trackRequest(data: RequestMetric): void;
  trackServiceCall(data: ServiceMetric): void;
  trackExternalCall?(data: ExternalCallMetric): void;
  trackError(error: Error, context?: Record<string, any>): void;
  trackEvent(name: string, data?: Record<string, any>): void;
  flush(): Promise<void>;
  getStats(): Promise<TelemetryStats>;
  getStatsAndReset?(): Promise<TelemetryStats>;
  /** Get raw external call data, optionally filtered by service name. */
  getExternalCallTimeline?(service?: string): ExternalCallMetric[];
}
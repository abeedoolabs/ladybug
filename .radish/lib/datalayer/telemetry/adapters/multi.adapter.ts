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
 * Multi Adapter — Composite telemetry adapter
 *
 * Delegates all telemetry calls to multiple backends simultaneously.
 * Use this to run ConsoleAdapter + PrometheusAdapter (or any combination).
 *
 * Usage:
 *   import { setTelemetryAdapter } from '$lib/telemetry';
 *   import { ConsoleAdapter } from '$lib/telemetry/adapters/console.adapter';
 *   import { MultiAdapter } from '$lib/telemetry/adapters/multi.adapter';
 *
 *   setTelemetryAdapter(new MultiAdapter([
 *     new ConsoleAdapter(),
 *     new PrometheusAdapter({ prefix: 'myapp_' })
 *   ]));
 */
import type {
  TelemetryAdapter,
    RequestMetric,
    ServiceMetric,
    ExternalCallMetric,
    TelemetryStats
} from './base.adapter';
export class MultiAdapter implements TelemetryAdapter {
  constructor(private adapters: TelemetryAdapter[]) {}
  trackRequest(data: RequestMetric): void {
    for (const a of this.adapters) a.trackRequest(data);
}
  trackServiceCall(data: ServiceMetric): void {
    for (const a of this.adapters) a.trackServiceCall(data);
}
  trackExternalCall(data: ExternalCallMetric): void {
    for (const a of this.adapters) a.trackExternalCall?.(data);
}
  trackError(error: Error, context?: Record<string, any>): void {
    for (const a of this.adapters) a.trackError(error, context);
}
  trackEvent(name: string, data?: Record<string, any>): void {
    for (const a of this.adapters) a.trackEvent(name, data);
}
  async flush(): Promise<void> {
    await Promise.all(this.adapters.map(a => a.flush()));
}
  async getStats(): Promise<TelemetryStats> {
    return this.adapters[0].getStats();
}
  async getStatsAndReset(): Promise<TelemetryStats> {
    // Reset-capable adapters return interval data; others return cumulative
    const primary = this.adapters[0];
    return primary.getStatsAndReset ? primary.getStatsAndReset() : primary.getStats();
}
  getExternalCallTimeline(service?: string): ExternalCallMetric[] {
    const primary = this.adapters[0];
    return primary.getExternalCallTimeline ? primary.getExternalCallTimeline(service) : [];
}
}
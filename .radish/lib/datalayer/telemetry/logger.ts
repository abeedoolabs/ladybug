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
 * Structured Logger
 *
 * Lightweight, zero-dependency logger that includes correlation IDs for
 * request tracing. Output is human-readable text (not JSON) — ideal for
 * development and small deployments. Swap to pino/winston for production
 * log aggregation when needed.
 *
 * Format: [ISO-8601] LEVEL [correlation-id] message {context}
 */
type LogLevel = 'debug' | 'info' | 'warn' | 'error';
export interface LogEntry {
  level: LogLevel;
  message: string;
  correlationId?: string;
  timestamp: string;
  context?: Record<string, any>;
}
function formatEntry(entry: LogEntry): string {
  const cid = entry.correlationId ? ` [${entry.correlationId}]` : '';
  const base = `[${entry.timestamp}] ${entry.level.toUpperCase()}${cid} ${entry.message}`;
  if (entry.context && Object.keys(entry.context).length > 0) {
    return `${base} ${JSON.stringify(entry.context)}`;
}
  return base;
}
export class Logger {
  private correlationId?: string;
  constructor(correlationId?: string) {
    this.correlationId = correlationId;
}
  private log(level: LogLevel, message: string, context?: Record<string, any>) {
    const entry: LogEntry = {
      level,
    message,
    correlationId: this.correlationId,
    timestamp: new Date().toISOString(),
    context
};
    const formatted = formatEntry(entry);
    switch (level) {
      case 'error': console.error(formatted); break;
      case 'warn':  console.warn(formatted); break;
      default:      console.log(formatted); break;
}
}
  debug(message: string, context?: Record<string, any>) { this.log('debug', message, context); }
  info(message: string, context?: Record<string, any>)  { this.log('info', message, context); }
  warn(message: string, context?: Record<string, any>)  { this.log('warn', message, context); }
  error(message: string, context?: Record<string, any>) { this.log('error', message, context); }
  /** Create a child logger with a specific correlation ID */
  child(correlationId: string): Logger {
    return new Logger(correlationId);
}
}
/** Create a logger instance, optionally scoped to a correlation ID */
export function createLogger(correlationId?: string): Logger {
  return new Logger(correlationId);
}
/** Global logger for startup / bootstrap (no correlation ID) */
export const logger = new Logger();
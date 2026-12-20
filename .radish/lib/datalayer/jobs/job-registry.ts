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
 * Job Registry - Central registry for all job handlers
 */
import type { SnapshotDeclaration } from './snapshot-buffer';
/**
 * Handlers register themselves by importing this module and calling `registerJob`.
 *
 * This deliberately does NOT import the app's handler barrel. A literal dynamic import is
 * resolved by Vite at BUILD time, not at call time, so `await import('$lib/server/jobs/
 * handlers/index')` fails `vite build` outright in any app that has not created that file:
 *
 *   [vite:load-fallback] Could not load .../src/lib/server/jobs/handlers/index
 *     (imported by .../jobs/job-registry.ts): ENOENT
 *
 * try/catch cannot guard it and `@vite-ignore` does not help — that suppresses the
 * warning, not the resolution. Generated code must never reference a path in the app's
 * source tree that may not exist.
 *
 * The same call was removed from job-scheduler.ts in 0.26.1 and missed here, so the
 * 0.26.0 build regression kept shipping through 0.28.0. Reported from IdeaHub.
 *
 * The app imports its own handlers — from hooks.server.ts, or wherever it starts the
 * scheduler. `registerHandlers()` in the scheduler already checks `listJobHandlers()` and
 * logs when nothing has registered, which is the correct place for that diagnostic.
 */
/**
 * Retained as a no-op so the seven accessors below keep their shape and stay async —
 * callers already await them, and changing those signatures would be a breaking change
 * for no gain. If handler auto-discovery is ever wanted it belongs here, driven by
 * generated imports of paths the generator knows exist, not by guessing at the app's.
 */
async function ensureHandlersLoaded(): Promise<void> {
  /* handlers self-register on import; nothing to do */
}
export type JobHandler = (context: JobContext) => Promise<JobResult>;
export interface JobContext {
  jobId: string;
  jobName: string;
  metadata?: Record<string, any>;
  timezone?: string;
  log: (message: string) => void;
  /**
   * Record a metric point for this run. Only present when the handler declares a
   * `snapshot` block — the scheduler binds it from the generated SnapshotBuffer.
   *
   * Calls are buffered and flushed once on success; a failed run discards them, so a
   * job that dies halfway never leaves half a snapshot. Repeating the same dimension
   * tuple within a run overwrites (last write wins).
   *
   * Optional on the type so handlers without a declaration are unaffected. Guard with
   * `context.snapshot?.(...)` unless the handler declares the block.
   */
  snapshot?: (dimensions: Record<string, string>, metrics: Record<string, number>) => void;
  /**
   * How this run was started. The scheduler already records it on JobExecution; handlers
   * could not see it, so a guard had no way to treat an unattended run differently from
   * one a person is watching.
   *
   * Defaults to 'scheduler' when absent — the safer assumption, since a guard that fails
   * open on an unattended run is the failure mode being fixed.
   */
  triggeredBy?: 'scheduler' | 'manual';
}
export interface JobResult {
  success: boolean;
  output?: any;
  error?: string;
}
/**
 * Grouping label for the admin UI. Free-form on purpose: apps define their own
 * vocabulary ("billing", "sync", "reports"). A closed union would only ever enumerate
 * one app's categories.
 */
export type JobModule = string;
export interface JobHandlerConfig {
  name: string;
  description: string;
  module?: JobModule;
  aliases?: string[];
  suggestedSchedule: string;
  scheduleType?: 'cron' | 'interval';
  timeout?: number;
  configOptions?: JobConfigOption[];
  /**
   * Declares the metric shape this job records, sitting beside configOptions so a job's
   * inputs and outputs are described in one place. Declaring it is what lets the buffer
   * validate calls and the UI chart the series without per-job work.
   *
   * Type comes from the generated buffer so the two cannot drift.
   */
  snapshot?: SnapshotDeclaration;
  /**
   * Keys this handler wants carried from its result's `output` into the job's
   * `metadata`, so the next run can read them.
   *
   * The mechanism is for a handler that has to remember something between runs — a sync
   * cursor, a "full refresh next time" flag. Which keys those are is a property of the
   * handler, so it is declared here beside the rest of the handler's contract.
   *
   * It used to be `['lastSyncTime', 'forceFullSync']`, hardcoded in two places in the
   * scheduler. Those are two of CommerceHub's metadata keys, copied out of every job's
   * result in every generated app — so a handler with a cursor called anything else was
   * silently not persisted, and every app carried two keys belonging to someone else's
   * domain.
   *
   * Undeclared means nothing is persisted, which is the right default: a handler that
   * needs no memory between runs should not accumulate state it never reads.
   */
  persistKeys?: string[];
}
export interface JobConfigOption {
  key: string;
  label: string;
  type: 'string' | 'number' | 'boolean' | 'select';
  description?: string;
  defaultValue?: any;
  required?: boolean;
  options?: { value: any; label: string }[]; // For 'select' type
  min?: number; // For 'number' type
  max?: number; // For 'number' type
  dynamicOptions?: 'hosts'; // Populated at runtime with data from DB
}
interface HandlerEntry {
  handler: JobHandler;
  config?: JobHandlerConfig;
}
const jobHandlers = new Map<string, HandlerEntry>();
const aliasMap = new Map<string, string>(); // alias → canonical name
/**
 * Register a job handler with optional configuration metadata.
 * Aliases allow old handler IDs to resolve to this handler after renaming.
 */
export function registerJobHandler(
  handlerName: string,
    handler: JobHandler,
    config?: JobHandlerConfig
): void {
  if (jobHandlers.has(handlerName)) {
    console.warn(`Job handler "${handlerName}" is being overwritten`);
}
  jobHandlers.set(handlerName, { handler, config });
  // Register aliases
  if (config?.aliases) {
    for (const alias of config.aliases) {
      aliasMap.set(alias, handlerName);
      console.log(`  Alias: ${alias} → ${handlerName}`);
}
}
  console.log(`Registered job handler: ${handlerName}${config?.module ? ` [${config.module}]` : ''}`);
}
/**
 * Resolve a handler name, checking aliases if not found directly.
 */
function resolveHandlerName(name: string): string {
  if (jobHandlers.has(name)) return name;
  return aliasMap.get(name) || name;
}
/**
 * Get a job handler by name (supports aliases)
 */
export async function getJobHandler(name: string): Promise<JobHandler | undefined> {
  await ensureHandlersLoaded();
  return jobHandlers.get(resolveHandlerName(name))?.handler;
}
/**
 * Get handler configuration (supports aliases)
 */
export async function getJobHandlerConfig(name: string): Promise<JobHandlerConfig | undefined> {
  await ensureHandlersLoaded();
  return jobHandlers.get(resolveHandlerName(name))?.config;
}
/**
 * List all registered job handlers (canonical names only, no aliases)
 */
export async function listJobHandlers(): Promise<string[]> {
  await ensureHandlersLoaded();
  return Array.from(jobHandlers.keys());
}
/**
 * List all handlers with their configurations
 */
export async function listJobHandlersWithConfig(): Promise<Array<{ name: string; config?: JobHandlerConfig }>> {
  await ensureHandlersLoaded();
  return Array.from(jobHandlers.entries()).map(([name, entry]) => ({
    name,
    config: entry.config
}));
}
/**
 * List handlers filtered by module
 */
export async function listJobHandlersByModule(module: JobModule): Promise<Array<{ name: string; config?: JobHandlerConfig }>> {
  await ensureHandlersLoaded();
  return Array.from(jobHandlers.entries())
    .filter(([, entry]) => entry.config?.module === module)
    .map(([name, entry]) => ({ name, config: entry.config }));
}
/**
 * Check if a handler exists (supports aliases)
 */
export async function hasJobHandler(name: string): Promise<boolean> {
  await ensureHandlersLoaded();
  return jobHandlers.has(resolveHandlerName(name));
}
/**
 * Get the module for a handler (supports aliases)
 */
export async function getJobHandlerModule(name: string): Promise<JobModule | undefined> {
  await ensureHandlersLoaded();
  return jobHandlers.get(resolveHandlerName(name))?.config?.module;
}
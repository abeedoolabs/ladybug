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
 * Job Scheduler - Main scheduling engine
 */
import { ScheduledJobRepo } from '@core/repos/scheduledjob.repo';
// The claim is a single conditional update, so it goes straight to the model rather
// than through the repo — the repo's list/update surface cannot express "update only
// if the lock is free" atomically, and splitting it would lose the atomicity that is
// the entire point.
import { ScheduledJobModel } from '@core/models/scheduledjob.model';
import { JobExecutionRepo } from '@core/repos/jobexecution.repo';
import { getJobHandler, getJobHandlerConfig, listJobHandlers } from './job-registry';
import type { JobResult } from './job-registry';
import { calculateNextRunTimeFromSchedules, shouldRunNow } from './schedule-parser';
import type { ScheduledJob } from '@generated/datalayer/contracts';
/** Identifies this replica in `ScheduledJob.lockedBy`. Diagnostic only. */
const INSTANCE_ID = `${process.env.HOSTNAME || 'local'}-${process.pid}`;
export class JobScheduler {
  private repo: ScheduledJobRepo;
  private executionRepo: JobExecutionRepo;
  private intervalId: NodeJS.Timeout | null = null;
  private runningJobs = new Map<string, AbortController>();
  private isShuttingDown = false;
  constructor() {
    this.repo = new ScheduledJobRepo();
    this.executionRepo = new JobExecutionRepo();
}
  /**
   * Start the scheduler
   */
  async start(): Promise<void> {
    console.log('🕐 Starting Job Scheduler...');
    this.assertClaimable();
    // Import and register all job handlers
    await this.registerHandlers();
    // Calculate next run times for all jobs
    await this.initializeJobs();
    // Clear any existing interval (prevents stacking after Vite HMR restarts)
    if (this.intervalId) {
      clearInterval(this.intervalId);
}
    // The in-process timer is OPT-IN. A scheduler ticking in every dev shell, test run
    // and CI job is a nuisance that teaches people to distrust the feature — and with
    // atomic claims (see tick) an external trigger is equally correct, so the safe
    // default costs nothing. Set JOBS_SCHEDULER_INTERVAL=1 to enable it, or drive
    // /api/v1/jobs/run from cron or a k8s CronJob instead.
    if (process.env.JOBS_SCHEDULER_INTERVAL !== '1') {
      console.log('⏸  Job Scheduler loaded, timer off (set JOBS_SCHEDULER_INTERVAL=1, or trigger externally)');
      return;
}
    this.intervalId = setInterval(() => {
      this.tick().catch(err => {
        console.error('Error in scheduler tick:', err);
});
}, 60 * 1000);
    await this.tick();
    console.log('✅ Job Scheduler started');
}
  /**
   * Stop the scheduler
   */
  async stop(): Promise<void> {
    console.log('🛑 Stopping Job Scheduler...');
    this.isShuttingDown = true;
    // Stop the interval
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
}
    // Cancel all running jobs
    for (const [jobId, controller] of this.runningJobs.entries()) {
      console.log(`Cancelling running job: ${jobId}`);
      controller.abort();
}
    // Wait for all jobs to finish (with timeout)
    const timeout = 30000; // 30 seconds
    const start = Date.now();
    while (this.runningJobs.size > 0 && Date.now() - start < timeout) {
      await new Promise(resolve => setTimeout(resolve, 1000));
}
    console.log('✅ Job Scheduler stopped');
}
  /**
   * Register all job handlers
   */
  /**
   * Load the app's handlers.
   *
   * Radish generates the scheduler, not the work it runs. Create
   * `src/lib/server/jobs/handlers/index.ts` and have it call `registerJobHandler()` for
   * each of yours; it is imported here if present and skipped silently if not, so a new
   * app starts without one.
   */
  /**
   * Carry declared keys from a run's output into the job's metadata.
   *
   * Which keys is the HANDLER's business — see JobHandlerConfig.persistKeys. This was
   * `['lastSyncTime', 'forceFullSync']` written out twice here, which is two of
   * CommerceHub's metadata keys copied out of every job's result in every generated app.
   * A handler whose cursor was called anything else was silently not persisted.
   */
  private async mergePersistedMetadata(
    job: ScheduledJob,
    output: unknown
  ): Promise<Record<string, any> | undefined> {
    if (!output || typeof output !== 'object') return undefined;
    const config = await getJobHandlerConfig(job.handler);
    const keys = config?.persistKeys ?? [];
    if (keys.length === 0) return undefined;
    const merged = { ...(job.metadata || {}) };
    let touched = false;
    for (const key of keys) {
      if (key in (output as Record<string, any>)) {
        merged[key] = (output as Record<string, any>)[key];
        touched = true;
        console.log(`   💾 Persisting ${key} to metadata: ${(output as Record<string, any>)[key]}`);
}
}
    return touched ? merged : undefined;
}
  private async registerHandlers(): Promise<void> {
    // No import of the app's handler index here, deliberately.
    //
    // A literal dynamic import is resolved by Vite at BUILD time, so a missing file is a
    // hard ENOENT that try/catch cannot swallow — that broke the build of every new app
    // in v0.26.0. The app registers its own handlers at startup instead:
    //
    //   // src/hooks.server.ts
    //   import './lib/server/jobs/handlers';   // calls registerJobHandler() for each
    //
    // Anything registered before the first tick is picked up; the registry is a module
    // singleton, so order is the only requirement.
    const names = await listJobHandlers();
    if (!names.length) {
      console.log('[scheduler] no handlers registered — import your handler module from hooks.server.ts');
}
}
  /**
   * Initialize jobs - calculate next run times
   */
  private async initializeJobs(): Promise<void> {
    console.log('Initializing scheduled jobs...');
    const jobs = await this.repo.list({ enabled: true });
    for (const job of jobs.items) {
      try {
        if (!job.schedules || job.schedules.length === 0) {
          console.error(`  ✗ Job ${job.name} has no schedules configured`);
          continue;
}
        const tz = job.timezone || 'UTC';
        const nextRun = calculateNextRunTimeFromSchedules(
          job.scheduleType,
    job.schedules,
    job.lastRunAt ? new Date(job.lastRunAt) : undefined,
    tz
        );
        await this.repo.update(job.id, {
          nextRunAt: nextRun.toISOString()
});
        const localTime = nextRun.toLocaleString('en-US', { timeZone: tz, dateStyle: 'short', timeStyle: 'short' });
        console.log(`  • ${job.name}: next run at ${localTime} (${tz})`);
} catch (error) {
        console.error(`  ✗ Failed to initialize job ${job.name}:`, error);
}
}
    console.log(`Initialized ${jobs.items.length} job(s)`);
}
  /**
   * Check for jobs to run (called every minute)
   */
  /**
   * Try to take the run slot for this job across all replicas.
   *
   * Returns false when another instance holds an unexpired claim.
   */
  /**
   * Returns the claimed document, or null if another replica won the race.
   *
   * Previously typed `Promise<boolean>` while returning the lean document. It worked by
   * truthiness at the one call site and was one of the emitted type errors.
   */
  /**
   * Can the claim below actually take a lock?
   *
   * It needs two paths on the model, and `strict: true` means that without them Mongoose
   * strips the `$set` — while `findOneAndUpdate` still MATCHES, because
   * `{ lockedUntil: { $exists: false } }` goes on being true forever. So the claim
   * returns the document, every replica believes it won, and every replica runs the job.
   * Reproduced against Mongo 8: two sequential claims both returned the document and
   * nothing persisted. The cross-replica safety is absent while appearing to work, which
   * is the worst of the three possible outcomes.
   *
   * This happened for real: an app declared its own `ScheduledJob` in its blueprint, the
   * declaration was a copy of the builtin predating the lock fields, and the generator
   * substituted it wholesale. The generator now merges instead
   * (src/lib/merge-builtin-entities.mjs), so the cause is gone — but a model is a runtime
   * fact and this is a runtime check, which is the only kind that would have caught it.
   */
  private assertClaimable(): void {
    const missing = ['lockedUntil', 'lockedBy']
      .filter((p) => !ScheduledJobModel.schema.path(p));
    if (missing.length) {
      console.error(
        `[scheduler] ScheduledJob has no ${missing.join(' or ')} path — the cross-replica ` +
        'claim CANNOT take a lock, and every replica will run every job. Check for a ' +
        'ScheduledJob entity in your types blueprint and regenerate.'
      );
}
}
  private async claim(job: ScheduledJob): Promise<ScheduledJob | null> {
    const now = new Date();
    const leaseMs = (job.timeout && job.timeout > 0) ? job.timeout : 5 * 60 * 1000;
    const until = new Date(now.getTime() + leaseMs);
    const won = await ScheduledJobModel.findOneAndUpdate(
      {
        _id: job.id,
        $or: [
          { lockedUntil: null },
          { lockedUntil: { $exists: false } },
          { lockedUntil: { $lt: now } }
        ]
},
      { $set: { lockedUntil: until, lockedBy: INSTANCE_ID } },
      { new: true }
      // `.lean()` yields FlattenMaps<any>, not the contract type. Narrowed here, at the
      // one boundary where the shape is known, rather than leaving the function's return
      // type a lie — which is what `Promise<boolean>` returning a document used to be.
    ).lean().exec() as ScheduledJob | null;
    if (!won) {
      console.log(`[scheduler] ${job.name} claimed by another instance — skipping`);
}
    return won;
}
  private async tick(): Promise<void> {
    if (this.isShuttingDown) {
      return;
}
    const jobs = await this.repo.list({ enabled: true });
    for (const job of jobs.items) {
      try {
        const nextRun = job.nextRunAt ? new Date(job.nextRunAt) : null;
        const lastRun = job.lastRunAt ? new Date(job.lastRunAt) : null;
        // Check if job should run now
        if (shouldRunNow(
          job.scheduleType,
    job.schedules[0],
    lastRun,
    nextRun
        )) {
          // Don't start if this instance is already running it.
          //
          // Said out loud, once a minute, because this is now also how an overrunning job
          // behaves: its slot is held past the deadline (see awaitLateHandler) rather than
          // released into a second concurrent copy. Silent, that is indistinguishable from
          // a job that has quietly stopped being scheduled.
          if (this.runningJobs.has(job.id)) {
            console.log(`[scheduler] ${job.name} is still running — skipping this tick`);
            continue;
}
          // ...and don't start if ANOTHER instance is. setInterval fires once per
          // replica, so an in-process check alone runs every job N times. One
          // conditional update decides the winner; losers fall through silently.
          //
          // The lease expires on the job's own timeout, so a replica that dies
          // mid-run releases its claim instead of wedging the job forever — which a
          // leader election does not give for free.
          if (!(await this.claim(job))) {
            continue;
}
          // Execute job in background
          this.executeJob(job).catch(err => {
            console.error(`Error executing job ${job.name}:`, err);
});
}
} catch (error) {
        console.error(`Error checking job ${job.name}:`, error);
}
}
}
  /**
   * Execute a job
   */
  /**
   * Build a snapshot buffer when the handler declares one, otherwise null — handlers
   * without a declaration get no `snapshot` on their context and are unaffected.
   */
  private async makeSnapshotBuffer(job: ScheduledJob, executionId: string) {
    const config = await getJobHandlerConfig(job.handler);
    if (!config?.snapshot) return null;
    // A relative import, not '@generated/datalayer/jobs/snapshot-buffer'. The package's
    // own exports map declares only ./contracts, ./services and ./metadata, so that
    // specifier resolves to ERR_PACKAGE_PATH_NOT_EXPORTED — and because the import is
    // dynamic and reached only when a handler declares a snapshot, nothing noticed. It is
    // a sibling file in this directory; the package specifier bought nothing.
    //
    // Found by the generated conformance suite the first time it loaded the services
    // barrel: vite resolves dynamic imports at transform time, so it failed loudly there
    // rather than on the one code path that reaches it in production.
    const { SnapshotBuffer } = await import('./snapshot-buffer');
    return new SnapshotBuffer(config.snapshot, {
      jobId: job.id,
    handler: job.handler,
    jobExecutionId: executionId,
    timezone: job.timezone || 'UTC'
});
}
  /**
   * Flush on success, discard on failure — a job that dies halfway leaves no partial
   * snapshot.
   *
   * Never throws. A snapshot problem must not turn a successful job into a failed one,
   * nor mask the original error on the failure path. Reporting is a side effect of the
   * work, not the work.
   */
  private async settleSnapshots(
    buffer: Awaited<ReturnType<JobScheduler['makeSnapshotBuffer']>>,
    succeeded: boolean,
    log: (message: string) => void
  ): Promise<void> {
    if (!buffer) return;
    try {
      if (!succeeded) {
        const { discardedCount } = buffer.discard();
        if (discardedCount > 0) {
          log(`Discarded ${discardedCount} buffered snapshots due to job failure`);
}
        return;
}
      if (buffer.size === 0) return;
      const { JobSnapshotService, systemAuth } = await import('@generated/datalayer/services');
      const svc = new JobSnapshotService(systemAuth());
      const count = await buffer.flush((doc) => svc.upsert(doc));
      log(`Persisted ${count} snapshot points`);
} catch (err: any) {
      log(`Snapshot persistence failed (job result unaffected): ${err.message}`);
}
}
  /**
   * A job's timeout is a reporting deadline, not a kill.
   *
   * Nothing here can stop a handler that is already running — a promise cannot be
   * cancelled, and handler code is the app's. Treating the deadline as though it were a
   * kill is what produced two separate bugs:
   *
   *   The record lied. `Promise.race` rejected at the deadline, the catch wrote
   *   `status: 'failed'`, and the handler's eventual result was discarded. Work that
   *   finished successfully was filed as a failure.
   *
   *   Two copies ran side by side. `finally` deleted the in-process entry and released
   *   the cross-replica claim AT THE DEADLINE, while the handler was still going. A sync
   *   that routinely overran its timeout started again on the next tick with the first
   *   still live — two writers interleaving upserts over the same documents, silently.
   *   The lease made it worse rather than better: it is set to the job's own timeout, so
   *   it expired at the same moment.
   *
   * So the deadline now reports and nothing else. The slot is held until the handler
   * actually settles, and when it does the execution record is corrected to say what
   * really happened.
   *
   * The cost is that a genuinely hung handler holds its slot for the life of the process.
   * That is deliberate: a job that stops running and says so is recoverable, two
   * concurrent writers are not. `tick()` logs each skip so the condition is visible
   * rather than looking like a job that simply stopped being scheduled.
   */
  private async awaitLateHandler(
    job: ScheduledJob,
    executionId: string,
    startTime: Date,
    handlerPromise: Promise<JobResult>,
    logs: string[]
  ): Promise<void> {
    console.warn(
      `[scheduler] ${job.name} passed its ${job.timeout}ms deadline and is STILL RUNNING. ` +
      `Holding its slot — it will not be started again until it finishes.`
    );
    let late: JobResult | null = null;
    let lateError: unknown = null;
    try {
      late = await handlerPromise;
} catch (err) {
      lateError = err;
}
    const endTime = new Date();
    const duration = endTime.getTime() - startTime.getTime();
    const overran = `exceeded its ${job.timeout}ms timeout; ran for ${duration}ms`;
    // Amend the record the deadline already wrote. The status becomes what actually
    // happened, and the overrun is kept in the text so the timeout is not lost from the
    // history — it is the reason this job needs attention even when it succeeded.
    if (lateError) {
      const message = lateError instanceof Error ? lateError.message : String(lateError);
      console.error(`[scheduler] ${job.name} finally failed after the deadline: ${message}`);
      await this.executionRepo.update(executionId, {
        status: 'failed',
    completedAt: endTime.toISOString(),
    duration,
    output: JSON.stringify({ logs }),
    error: `${message} (${overran})`
});
      return;
}
    const succeeded = late?.success !== false;
    console.log(
      `[scheduler] ${job.name} completed AFTER its deadline (${duration}ms) — ` +
      `record corrected to ${succeeded ? 'completed' : 'failed'}`
    );
    await this.executionRepo.update(executionId, {
      status: succeeded ? 'completed' : 'failed',
    completedAt: endTime.toISOString(),
    duration,
    output: JSON.stringify({ logs, result: late?.output, lateCompletion: true }),
    error: succeeded ? overran : `${late?.error ?? 'handler reported failure'} (${overran})`
});
}
  private async executeJob(job: ScheduledJob): Promise<void> {
    const startTime = new Date();
    const controller = new AbortController();
    console.log(`\n▶️  EXECUTING JOB: ${job.name}`);
    console.log(`   Job ID: ${job.id}`);
    console.log(`   Handler: ${job.handler}`);
    console.log(`   Started: ${startTime.toISOString()}`);
    console.log(`   Timeout: ${job.timeout}ms`);
    console.log(`   Metadata: ${JSON.stringify(job.metadata || {})}`);
    // Mark job as running
    this.runningJobs.set(job.id, controller);
    const leaseRenewal = this.startLeaseRenewal(job);
    // Create execution record
    const executionId = await this.createExecution(job, startTime);
    console.log(`   Execution ID: ${executionId}`);
    // Held outside the try so the failure path can discard buffered snapshots.
    let snapshotBufferRef: Awaited<ReturnType<JobScheduler['makeSnapshotBuffer']>> = null;
    // Deadline state, shared between the try and the finally.
    let timedOut = false;
    let handlerPromise: Promise<JobResult> | null = null;
    let timeoutTimer: ReturnType<typeof setTimeout> | null = null;
    let rejectDeadline!: (err: Error) => void;
    const deadlinePromise = new Promise<never>((_, reject) => { rejectDeadline = reject; });
    // Collect logs
    const logs: string[] = [];
    const logFunction = (message: string) => {
      const timestamp = new Date().toISOString();
      const logMessage = `[${timestamp}] ${message}`;
      logs.push(logMessage);
      console.log(`   📝 ${logMessage}`);
};
    try {
      // Get handler
      console.log(`   🔍 Looking up handler: ${job.handler}`);
      const handler = await getJobHandler(job.handler);
      if (!handler) {
        throw new Error(`Handler not found: ${job.handler}`);
}
      console.log(`   ✓ Handler found`);
      // The deadline only reports — see awaitLateHandler. `timedOut` is set before the
      // rejection so the finally block can tell a deadline from any other failure without
      // matching on the message.
      const timer = setTimeout(() => {
        timedOut = true;
        rejectDeadline(new Error(`Job timeout after ${job.timeout}ms`));
}, job.timeout);
      timeoutTimer = timer;
      // Execute with timeout
      console.log(`   🚀 Invoking handler...`);
      const snapshotBuffer = await this.makeSnapshotBuffer(job, executionId);
      snapshotBufferRef = snapshotBuffer;
      // Held so the finally block can wait for it. Without the reference the handler was
      // simply abandoned at the deadline, still running and still writing.
      handlerPromise = handler({
        jobId: job.id,
    jobName: job.name,
    metadata: job.metadata,
    timezone: job.timezone || 'UTC',
    log: logFunction,
    triggeredBy: 'scheduler',
    snapshot: snapshotBuffer ? snapshotBuffer.record.bind(snapshotBuffer) : undefined
});
      const result = await Promise.race([handlerPromise, deadlinePromise]);
      await this.settleSnapshots(snapshotBuffer, true, logFunction);
      // Job completed successfully
      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();
      console.log(`\n✅ JOB COMPLETED: ${job.name}`);
      console.log(`   Duration: ${duration}ms`);
      console.log(`   Result: ${JSON.stringify(result.output)}`);
      await this.completeExecution(executionId, {
        status: 'completed',
    completedAt: endTime.toISOString(),
    duration,
    output: JSON.stringify({ logs, result: result.output })
});
      // Build the job update — merge metadata and scheduling into one write
      const jobUpdate: any = {
        lastRunAt: startTime.toISOString(),
    lastStatus: 'completed',
    failureCount: 0,
    lastError: null
};
      // Persist declared output state back into job metadata for the next run.
      const persisted = await this.mergePersistedMetadata(job, result.output);
      if (persisted) jobUpdate.metadata = persisted;
      // Calculate next run from all schedules
      if (job.schedules && job.schedules.length > 0) {
        const nextRun = calculateNextRunTimeFromSchedules(
          job.scheduleType,
    job.schedules,
    startTime,
    job.timezone || 'UTC'
        );
        console.log(`   📅 Next run scheduled: ${nextRun.toISOString()}`);
        jobUpdate.nextRunAt = nextRun.toISOString();
}
      await this.repo.update(job.id, jobUpdate);
} catch (error) {
      // Job failed
      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();
      const errorMessage = error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : undefined;
      logFunction(`ERROR: ${errorMessage}`);
      await this.settleSnapshots(snapshotBufferRef, false, logFunction);
      console.error(`\n❌ JOB FAILED: ${job.name}`);
      console.error(`   Duration: ${duration}ms`);
      console.error(`   Error: ${errorMessage}`);
      if (errorStack) {
        console.error(`   Stack trace:\n${errorStack}`);
}
      // `timed_out`, not `failed`, when the deadline is what ended the wait.
      //
      // They are different events and were recorded as one. `failed` means the handler
      // threw; this means we stopped waiting and do not yet know. awaitLateHandler below
      // corrects it to the real outcome once the handler settles — so a run that overran
      // and then succeeded ends as `completed`, keeping the overrun in the error text.
      //
      // A handler that NEVER settles leaves it here, which is the useful part: a job
      // stuck forever reads as timed_out rather than as an ordinary failure, and that is
      // the one an operator should alert on.
      await this.completeExecution(executionId, {
        status: timedOut ? 'timed_out' : 'failed',
    completedAt: endTime.toISOString(),
    duration,
    output: JSON.stringify({ logs }),
    error: errorMessage
});
      // Update job - calculate next run from all schedules
      if (job.schedules && job.schedules.length > 0) {
        const nextRun = calculateNextRunTimeFromSchedules(
          job.scheduleType,
    job.schedules,
    startTime,
    job.timezone || 'UTC'
        );
        const newFailureCount = (job.failureCount || 0) + 1;
        console.error(`   Failure count: ${newFailureCount}`);
        console.error(`   📅 Next run scheduled: ${nextRun.toISOString()}`);
        await this.repo.update(job.id, {
          lastRunAt: startTime.toISOString(),
    nextRunAt: nextRun.toISOString(),
    lastStatus: timedOut ? 'timed_out' : 'failed',
    failureCount: newFailureCount,
    lastError: errorMessage
});
}
} finally {
      // The timer is cleared whatever happened. Left pending it keeps the event loop
      // alive for the remainder of the timeout, which on a five-minute job delays process
      // exit by up to five minutes after the work is done.
      if (timeoutTimer) clearTimeout(timeoutTimer);
      // The slot is held until the handler really settles. Ordering is the whole fix:
      // this await sits BEFORE the delete and the release, so nothing can start a second
      // copy while the first is still running past its deadline.
      if (timedOut && handlerPromise) {
        await this.awaitLateHandler(job, executionId, startTime, handlerPromise, logs);
}
      // After the wait above, so the claim is held for the whole of the real run.
      clearInterval(leaseRenewal);
      this.runningJobs.delete(job.id);
      // Release the cross-replica claim too, or the job sits locked until the lease
      // expires and skips its next tick for no reason.
      await this.release(job.id);
}
}
  /**
   * Create a job execution record
   */
  private async createExecution(job: ScheduledJob, startTime: Date): Promise<string> {
    const execution = await this.executionRepo.create({
      jobId: job.id,
    jobName: job.name,
    handler: job.handler,
    status: 'running',
    startedAt: startTime.toISOString(),
    triggeredBy: 'scheduler',
    output: null,
    error: null,
});
    return execution.id;
}
  /**
   * Update execution record when complete
   */
  /**
   * Release the claim.
   *
   * Without this the job stays locked until the lease expires, so a fast job on a short
   * schedule would skip its next tick for no reason. Only clears a claim this instance
   * holds, so a late finisher cannot unlock a run another replica has since taken.
   */
  /**
   * Keep the cross-replica claim alive for as long as the handler is actually running.
   *
   * The lease is deliberately short — `claim()` sets it to the job's own timeout so that a
   * replica which dies mid-run frees the job instead of wedging it. That same shortness is
   * a hole once the deadline stops meaning "the work has stopped": the lease expired at
   * the deadline, so another replica's next tick could claim a job still running here.
   * Holding the in-process slot fixes one process; this is what makes it hold across all
   * of them.
   *
   * A heartbeat rather than a long lease, because the two properties are in tension: a
   * lease long enough to cover the slowest run is also long enough to wedge the job for
   * that duration if the replica dies. Renewing says "still alive" every half-lease, and
   * stops the moment the process does — so crash recovery keeps working unchanged.
   */
  private startLeaseRenewal(job: ScheduledJob): ReturnType<typeof setInterval> {
    const leaseMs = (job.timeout && job.timeout > 0) ? job.timeout : 5 * 60 * 1000;
    // Half the lease: one missed renewal must not be enough to lose the claim.
    const everyMs = Math.max(1000, Math.floor(leaseMs / 2));
    return setInterval(() => {
      ScheduledJobModel.updateOne(
        { _id: job.id, lockedBy: INSTANCE_ID },
        { $set: { lockedUntil: new Date(Date.now() + leaseMs) } }
      )
        .exec()
        .catch((err: any) => {
          // Never throw from a timer. A failed renewal means the claim may lapse and
          // another replica may pick the job up, which is the pre-existing behaviour and
          // recoverable; an unhandled rejection here would take the process down.
          console.error(`[scheduler] lease renewal failed for ${job.name}: ${err?.message ?? err}`);
});
}, everyMs);
}
  private async release(jobId: string): Promise<void> {
    await ScheduledJobModel.updateOne(
      { _id: jobId, lockedBy: INSTANCE_ID },
      { $set: { lockedUntil: null, lockedBy: null } }
    ).exec();
}
  private async completeExecution(executionId: string, data: {
    // `timed_out` is a terminal status here in the same sense as the other two: the
    // execution record stops saying `running`. awaitLateHandler may still amend it to
    // completed or failed once the handler settles, and when the handler never settles
    // this is the state it keeps — which is the point of having it.
    status: 'completed' | 'failed' | 'timed_out';
    completedAt: string;
    duration: number;
    output?: string;
    error?: string;
}): Promise<void> {
    await this.executionRepo.update(executionId, data);
}
  /**
   * Manually trigger a job
   */
  async triggerJob(jobId: string, triggeredByUserId?: string): Promise<string> {
    const job = await this.repo.get(jobId);
    if (!job) {
      throw new Error(`Job not found: ${jobId}`);
}
    if (this.runningJobs.has(jobId)) {
      throw new Error(`Job is already running: ${job.name}`);
}
    // The in-process check above sees only THIS replica. Without the claim below, two
    // replicas could each service a "run now" for the same job and run it twice — the
    // scheduled path has had cross-replica safety since the claim was added, and the
    // manual path never got it, so an operator pressing the button was the one way left
    // to get two concurrent writers.
    //
    // Claimed BEFORE the execution record is created, deliberately: the other order
    // leaves a losing replica's orphan record sitting at `running` forever, with no run
    // behind it and nothing to correct it.
    if (!(await this.claim(job))) {
      throw new Error(`Job is already running on another instance: ${job.name}`);
}
    console.log(`🔧 Manually triggering job: ${job.name}`);
    const startTime = new Date();
    const logs: string[] = [];
    const logFunction = (message: string) => {
      const timestamp = new Date().toISOString();
      const logMessage = `[${timestamp}] ${message}`;
      logs.push(logMessage);
};
    // Create execution record
    const execution = await this.executionRepo.create({
      jobId: job.id,
    jobName: job.name,
    handler: job.handler,
    status: 'running',
    startedAt: startTime.toISOString(),
    triggeredBy: 'manual',
    triggeredByUserId: triggeredByUserId || null,
    output: null,
    error: null,
});
    // Execute in background (don't await). executeManualJob owns the claim from here —
    // it releases in its own finally, after any late handler has settled.
    this.executeManualJob(job, execution.id, logFunction).catch(async (err) => {
      console.error(`Error in manual job execution: ${err}`);
      // Belt and braces: executeManualJob releases in its finally, but if it throws
      // before reaching the try the claim would otherwise be held until the lease
      // expires, blocking the job for a full timeout for no reason.
      await this.release(job.id).catch(() => {});
});
    return execution.id;
}
  /**
   * Execute a manually triggered job
   */
  private async executeManualJob(job: ScheduledJob, executionId: string, logFunction: (msg: string) => void): Promise<void> {
    const startTime = new Date();
    const controller = new AbortController();
    const logs: string[] = [];
    console.log(`\n▶️  EXECUTING MANUAL JOB: ${job.name}`);
    console.log(`   Job ID: ${job.id}`);
    console.log(`   Handler: ${job.handler}`);
    console.log(`   Started: ${startTime.toISOString()}`);
    console.log(`   Timeout: ${job.timeout}ms`);
    console.log(`   Metadata: ${JSON.stringify(job.metadata || {})}`);
    console.log(`   Execution ID: ${executionId}`);
// Renewed on a half-lease heartbeat, as the scheduled path does. The lease is the
    // job's own timeout, so a manual run that legitimately takes longer would otherwise
    // lose its claim mid-flight and let another replica start a second copy — which is
    // the failure this claim was added to prevent, arriving a few minutes late.
    const leaseRenewal = this.startLeaseRenewal(job);
        this.runningJobs.set(job.id, controller);
    // Enhanced log function that also prints to console
    const enhancedLogFunction = (message: string) => {
      const timestamp = new Date().toISOString();
      const logMessage = `[${timestamp}] ${message}`;
      logs.push(logMessage);
      logFunction(message);
      console.log(`   📝 ${logMessage}`);
};
    // Held outside the try so the failure path can discard buffered snapshots.
    let snapshotBufferRef: Awaited<ReturnType<JobScheduler['makeSnapshotBuffer']>> = null;
    // Same deadline state as the scheduled path. A manual run abandoned at its deadline
    // overlaps just as badly — and an operator pressing "run now" on a job that looks
    // failed is exactly how the second copy gets started.
    let timedOut = false;
    let handlerPromise: Promise<JobResult> | null = null;
    let timeoutTimer: ReturnType<typeof setTimeout> | null = null;
    let rejectDeadline!: (err: Error) => void;
    const deadlinePromise = new Promise<never>((_, reject) => { rejectDeadline = reject; });
    try {
      console.log(`   🔍 Looking up handler: ${job.handler}`);
      const handler = await getJobHandler(job.handler);
      if (!handler) {
        throw new Error(`Handler not found: ${job.handler}`);
}
      console.log(`   ✓ Handler found`);
      const timer = setTimeout(() => {
        timedOut = true;
        rejectDeadline(new Error(`Job timeout after ${job.timeout}ms`));
}, job.timeout);
      timeoutTimer = timer;
      console.log(`   🚀 Invoking handler...`);
      const snapshotBuffer = await this.makeSnapshotBuffer(job, executionId);
      snapshotBufferRef = snapshotBuffer;
      handlerPromise = handler({
        jobId: job.id,
    jobName: job.name,
    metadata: job.metadata,
    timezone: job.timezone || 'UTC',
    log: enhancedLogFunction,
    triggeredBy: 'manual',
    snapshot: snapshotBuffer ? snapshotBuffer.record.bind(snapshotBuffer) : undefined
});
      const result = await Promise.race([handlerPromise, deadlinePromise]);
      await this.settleSnapshots(snapshotBuffer, true, enhancedLogFunction);
      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();
      console.log(`\n✅ MANUAL JOB COMPLETED: ${job.name}`);
      console.log(`   Duration: ${duration}ms`);
      console.log(`   Success: ${result.success}`);
      if (result.output) console.log(`   Output: ${JSON.stringify(result.output)}`);
      if (result.error) console.log(`   Error: ${result.error}`);
      await this.executionRepo.update(executionId, {
        status: 'completed',
    completedAt: endTime.toISOString(),
    duration,
    output: JSON.stringify({ logs, result: result.output })
});
      // Same as the scheduled path, through the same helper — the two copies of this
      // loop were free to drift, and the manual path's copy already differed in that it
      // skipped the job update entirely when a handler returned no output.
      const persisted = await this.mergePersistedMetadata(job, result.output);
      await this.repo.update(job.id, {
        lastRunAt: startTime.toISOString(),
    lastStatus: 'completed',
    failureCount: 0,
    lastError: null,
        ...(persisted ? { metadata: persisted } : {})
} as any);
} catch (error) {
      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();
      const errorMessage = error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : undefined;
      enhancedLogFunction(`ERROR: ${errorMessage}`);
      await this.settleSnapshots(snapshotBufferRef, false, enhancedLogFunction);
      console.error(`\n❌ MANUAL JOB FAILED: ${job.name}`);
      console.error(`   Duration: ${duration}ms`);
      console.error(`   Error: ${errorMessage}`);
      if (errorStack) {
        console.error(`   Stack trace:\n${errorStack}`);
}
      // Same distinction as the scheduled path: the deadline ending the wait is not the
      // handler failing. awaitLateHandler corrects it when the handler settles.
      await this.executionRepo.update(executionId, {
        status: timedOut ? 'timed_out' : 'failed',
    completedAt: endTime.toISOString(),
    duration,
    output: JSON.stringify({ logs }),
    error: errorMessage
});
} finally {
      if (timeoutTimer) clearTimeout(timeoutTimer);
      // Before the delete, for the same reason as the scheduled path.
      if (timedOut && handlerPromise) {
        await this.awaitLateHandler(job, executionId, startTime, handlerPromise, logs);
}
      // After that wait, so the claim covers the whole of the real run.
      clearInterval(leaseRenewal);
      this.runningJobs.delete(job.id);
      // Release the cross-replica claim, or the job stays locked until the lease expires
      // and silently skips its next scheduled tick.
      await this.release(job.id);
}
}
}
// Singleton instance
/**
 * Get the scheduler instance (survives HMR via globalThis)
 */
export function getScheduler(): JobScheduler {
  // App-scoped, derived from the app name at generation time — the same derivation the
  // search collection prefix uses. A fixed key meant two radish apps in one process
  // shared a scheduler singleton, and the second to start silently drove the first's
  // jobs.
  const key = '__radish_ladybug_scheduler__';
  if (!(globalThis as any)[key]) {
    (globalThis as any)[key] = new JobScheduler();
}
  return (globalThis as any)[key];
}
import type { PageServerLoad, Actions } from './$types';
import { fromLocals } from '@core/auth/guard';
import { isPlatformAdmin } from '@core/auth/route-guards';
import { fail } from '@sveltejs/kit';
import { ScheduledJobService, JobExecutionService, getScheduler } from '@generated/datalayer/services';
import { listJobHandlersWithConfig } from '@generated/datalayer/jobs/job-registry';
import { calculateNextRunTime, calculateNextRunTimeFromSchedules } from '@generated/datalayer/jobs/schedule-parser';

/**
 * Which hours of a given day a job fires, computed with the REAL scheduler.
 *
 * Deliberately server-side. The obvious alternative is a small cron parser in the
 * component, but that is a second implementation of "when does this run" that can
 * disagree with the one actually running the jobs — and a timeline that disagrees with
 * the scheduler is worse than no timeline, because it looks authoritative.
 *
 * Walks forward from midnight, capped: a job on a one-minute interval would otherwise
 * iterate 1440 times per row, and once every hour is lit there is nothing left to learn.
 */
function fireHours(job: any, dayStart: Date): number[] {
  const schedules: string[] = job.schedules?.length ? job.schedules : job.schedule ? [job.schedule] : [];
  if (!schedules.length) return [];

  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
  const hours = new Set<number>();

  for (const schedule of schedules) {
    // One millisecond before midnight, because calculateNextRunTime returns the next run
    // strictly AFTER the cursor — starting exactly at 00:00 silently drops a job that
    // fires at midnight, so "every hour" rendered 23 dots and "every 4h" lost its first.
    let cursor = new Date(dayStart.getTime() - 1);
    for (let guard = 0; guard < 200 && hours.size < 24; guard++) {
      let next: Date;
      try {
        next = calculateNextRunTime(job.scheduleType === 'interval' ? 'interval' : 'cron', schedule, cursor, job.timezone || 'UTC');
      } catch {
        break; // an unparseable schedule shows as an empty row rather than failing the page
      }
      if (!next || isNaN(next.getTime()) || next >= dayEnd) break;
      hours.add(next.getHours());
      // Advance past this firing, or an interval shorter than a minute loops forever.
      cursor = new Date(next.getTime() + 60 * 1000);
    }
  }
  return [...hours].sort((a, b) => a - b);
}

/**
 * The next firing of a schedule, as an ISO string, or undefined if it cannot be computed.
 *
 * Shared by createJob and toggleJob because an unparseable cron must not cost an operator
 * the write they asked for: without nextRunAt the job is merely due early, whereas a
 * throw here would surface as "Failed to create job" on a job that is otherwise fine.
 */
function nextRunFor(scheduleType: string, schedules: string[], timezone?: string): string | undefined {
  if (!schedules?.length) return undefined;
  try {
    return calculateNextRunTimeFromSchedules(
      scheduleType === 'interval' ? 'interval' : 'cron',
      schedules,
      undefined,
      timezone || 'UTC'
    ).toISOString();
  } catch {
    return undefined;
  }
}

export const load: PageServerLoad = async ({ locals }) => {
  const auth = fromLocals(locals);

  try {
    const jobService = new ScheduledJobService(auth);
    const execService = new JobExecutionService(auth);

    const [jobs, recentExecs] = await Promise.all([
      jobService.list({ limit: 200, sort: { field: 'createdAt', direction: 'desc' } }),
      execService.list({ limit: 20, sort: { field: 'startedAt', direction: 'desc' } })
    ]);

    // Compute stats
    const jobItems = jobs.items || [];
    const execItems = recentExecs.items || [];
    const enabledCount = jobItems.filter((j: any) => j.enabled).length;
    const failedRecently = jobItems.filter((j: any) => j.lastStatus === 'failed').length;
    const today = new Date().toISOString().slice(0, 10);
    const execsToday = execItems.filter((e: any) =>
      e.startedAt && new Date(e.startedAt).toISOString().slice(0, 10) === today
    ).length;

    // Handler metadata carries `module`, which is where the categories come from. It is
    // declared by whichever app registered the handler — JobModule is an open string, so
    // the tabs are whatever this app actually uses rather than a taxonomy invented here.
    let handlers: Array<{ name: string; config?: any }> = [];
    try {
      handlers = await listJobHandlersWithConfig();
    } catch {
      // No registry in this process — the page still renders, just without categories.
    }
    const moduleFor = new Map(handlers.map((h) => [h.name, h.config?.module || 'system']));

    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);

    const timeline = jobItems.map((j: any) => ({
      id: j.id,
      name: j.name,
      handler: j.handler,
      enabled: j.enabled !== false,
      module: moduleFor.get(j.handler) || 'system',
      cadence: j.schedules?.length ? j.schedules.join(', ') : j.schedule || '',
      hours: j.enabled === false ? [] : fireHours(j, dayStart)
    }));

    return {
      jobs: JSON.parse(JSON.stringify(jobItems)),
      recentExecutions: JSON.parse(JSON.stringify(execItems)),
      timeline,
      modules: [...new Set(timeline.map((t: any) => t.module))].sort(),
      stats: {
        total: jobItems.length,
        enabled: enabledCount,
        failedRecently,
        execsToday
      }
    };
  } catch {
    return { jobs: [], recentExecutions: [], timeline: [], modules: [], stats: { total: 0, enabled: 0, failedRecently: 0, execsToday: 0 } };
  }
};

export const actions: Actions = {
  createJob: async ({ request, locals }) => {
    const auth = fromLocals(locals);
    const form = await request.formData();

    const name = form.get('name') as string;
    const handler = form.get('handler') as string;
    const scheduleType = (form.get('scheduleType') as string) || 'cron';
    const schedulesRaw = form.get('schedules') as string;
    const timezone = (form.get('timezone') as string) || 'UTC';
    const timeout = parseInt(form.get('timeout') as string) || 300000;
    const enabled = form.get('enabled') === 'true';

    if (!name) return fail(400, { error: 'Job name is required.' });
    if (!handler) return fail(400, { error: 'Handler is required.' });
    if (!schedulesRaw) return fail(400, { error: 'At least one schedule is required.' });

    try {
      let schedules: string[];
      try {
        schedules = JSON.parse(schedulesRaw);
        if (!Array.isArray(schedules)) schedules = [schedulesRaw];
      } catch {
        schedules = [schedulesRaw];
      }

      // Computed here, not left to the scheduler, because `shouldRunNow()` reads a missing
      // nextRunAt as "never run before, should run now" and returns true. So an enabled
      // job created without one fires on the next tick regardless of its cron: a nightly
      // 2am report, created at 3pm, ran at 3pm. The scheduler's initialize() does fill it
      // in — on the next process start, which is far too late to be the answer.
      const nextRunAt = enabled ? nextRunFor(scheduleType, schedules, timezone) : undefined;

      await new ScheduledJobService(auth).create({
        name,
        handler,
        scheduleType,
        schedules,
        timezone,
        timeout,
        enabled,
        ...(nextRunAt ? { nextRunAt } : {})
      });

      return { success: true, message: `Job "${name}" created.` };
    } catch (err: any) {
      return fail(400, { error: err.message || 'Failed to create job.' });
    }
  },

  toggleJob: async ({ request, locals }) => {
    const auth = fromLocals(locals);
    const form = await request.formData();
    const id = form.get('id') as string;
    const enabled = form.get('enabled') === 'true';

    try {
      const service = new ScheduledJobService(auth);

      // Re-enabling needs a fresh nextRunAt for the same reason createJob does, and here
      // the stale value makes it worse: disabling does not clear nextRunAt, so the one on
      // the row is whenever the job was last due — in the past. Past or absent, both read
      // as due, so flipping a job back on ran it immediately either way.
      const update: Record<string, any> = { enabled };
      if (enabled) {
        const job = await service.get(id);
        if (job?.schedules?.length) {
          const next = nextRunFor(job.scheduleType, job.schedules, job.timezone);
          if (next) update.nextRunAt = next;
        }
      }

      await service.update(id, update);
      return { success: true, message: enabled ? 'Job enabled.' : 'Job disabled.' };
    } catch (err: any) {
      return fail(400, { error: err.message || 'Failed to toggle job.' });
    }
  },

  /**
   * Run a job now, outside its schedule.
   *
   * WHO MAY. isPlatformAdmin, and this one is not a judgement call: a job runs for the
   * PROCESS, not inside one tenant. A handler sweeping every organisation's records is
   * the normal case, so an admin of a single organisation triggering one acts well
   * outside their boundary. The predicate rather than requirePlatformAdmin because this
   * returns fail() and the page re-renders with a toast — a thrown error(403) would
   * replace the jobs list with an error page, and `handleResult` would not see it.
   *
   * The guard has to be HERE. A form action does not run the layout's load, and nothing
   * downstream performs a check: `scheduler.triggerJob()` goes to the repository, not
   * through ScheduledJobService, so none of the four access layers is consulted. Every
   * other action on this page is incidentally covered by the service refusing the write;
   * this is the one that would have had nothing between an authenticated non-admin and a
   * full sync.
   */
  triggerJob: async ({ request, locals }) => {
    if (!isPlatformAdmin(locals)) {
      return fail(403, { error: 'Administrator access required for the whole platform.' });
    }

    const form = await request.formData();
    const id = form.get('id') as string;
    const principal = locals.auth?.principal;

    // The hidden form is submitted by the confirm dialog, so an empty id means the dialog
    // fired with nothing selected rather than that a job is missing. Say which.
    if (!id) return fail(400, { error: 'No job selected.' });

    try {
      const executionId = await getScheduler().triggerJob(
        id,
        principal?.type === 'user' ? principal.id : undefined
      );
      return { success: true, message: 'Job triggered.', executionId };
    } catch (err: any) {
      // "Already running" is an answer rather than a failure: two concurrent runs of one
      // job interleave their writes. Said plainly so an operator does not read it as the
      // trigger being broken and click again.
      const message = String(err?.message ?? err);
      if (/already running/i.test(message)) {
        return fail(409, { error: 'That job is already running.' });
      }
      return fail(400, { error: message || 'Failed to trigger job.' });
    }
  },

  deleteJob: async ({ request, locals }) => {
    const auth = fromLocals(locals);
    const form = await request.formData();
    const id = form.get('id') as string;

    try {
      const service = new ScheduledJobService(auth);
      const job = await service.get(id);
      await service.delete(id);
      return { success: true, message: `Job "${job?.name || id}" deleted.` };
    } catch (err: any) {
      return fail(400, { error: err.message || 'Failed to delete job.' });
    }
  }
};

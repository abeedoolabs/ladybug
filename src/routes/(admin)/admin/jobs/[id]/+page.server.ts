import type { PageServerLoad, Actions } from './$types';
import { fromLocals } from '@core/auth/guard';
import { isPlatformAdmin } from '@core/auth/route-guards';
import { fail, redirect } from '@sveltejs/kit';
import { ScheduledJobService, JobExecutionService, JobSnapshotService, getScheduler } from '@generated/datalayer/services';
import { calculateNextRunTimeFromSchedules } from '@generated/datalayer/jobs/schedule-parser';

export const load: PageServerLoad = async ({ params, locals, url }) => {
  const auth = fromLocals(locals);
  const tab = url.searchParams.get('tab') || 'overview';

  try {
    const jobService = new ScheduledJobService(auth);
    const job = await jobService.get(params.id);
    if (!job) throw redirect(302, '/admin/jobs');

    const execService = new JobExecutionService(auth);
    const executions = await execService.list({
      jobId: params.id,
      limit: 50,
      sort: { field: 'startedAt', direction: 'desc' }
    });

    // Compute execution stats
    const execItems = executions.items || [];
    const completed = execItems.filter((e: any) => e.status === 'completed');
    const failed = execItems.filter((e: any) => e.status === 'failed');
    const avgDuration = completed.length > 0
      ? Math.round(completed.reduce((sum: number, e: any) => sum + (e.duration || 0), 0) / completed.length)
      : 0;

    // Load snapshots for the handler
    let snapshots: any[] = [];
    let snapshotBuckets: string[] = [];
    try {
      const snapService = new JobSnapshotService(auth);
      // 500 is fine here, and this is the exception worth knowing about.
      //
      // JobSnapshot is NOT served by system-entity.service.ts. It has its own template,
      // `job-snapshot.service.ts`, whose list() takes `criteria: any` and hands it to the
      // repo unparsed — so the 200 cap in the criteria schema never applies to it. Using
      // listAll() here would call a method that template does not define.
      //
      // That it does not parse is the same gap #104 closed for system entities, and it is
      // tracked for the remaining bespoke templates as #116.
      const snapResult = await snapService.list({
        jobId: params.id,
        limit: 500,
        sort: { field: 'bucket', direction: 'desc' }
      });
      snapshots = snapResult.items || [];
      snapshotBuckets = [...new Set(snapshots.map((s: any) => s.bucket))];
    } catch {
      // JobSnapshot queries may fail if no snapshots exist yet
    }

    return {
      job: JSON.parse(JSON.stringify(job)),
      executions: JSON.parse(JSON.stringify(execItems)),
      execStats: { total: execItems.length, completed: completed.length, failed: failed.length, avgDuration },
      snapshots: JSON.parse(JSON.stringify(snapshots)),
      snapshotBuckets,
      tab
    };
  } catch (e: any) {
    if (e?.status === 302) throw e;
    throw redirect(302, '/admin/jobs');
  }
};

export const actions: Actions = {
  updateJob: async ({ params, request, locals }) => {
    const auth = fromLocals(locals);
    const form = await request.formData();

    const updates: Record<string, any> = {};
    const name = form.get('name') as string;
    const description = form.get('description') as string;
    const schedulesRaw = form.get('schedules') as string;
    const scheduleType = form.get('scheduleType') as string;
    const timezone = form.get('timezone') as string;
    const timeout = form.get('timeout') as string;

    if (name) updates.name = name;
    if (description !== null) updates.description = description;
    if (scheduleType) updates.scheduleType = scheduleType;
    if (timezone) updates.timezone = timezone;
    if (timeout) updates.timeout = parseInt(timeout);

    // An unchecked checkbox posts NOTHING, so `get('enabled')` returning null is how
    // "disable this job" arrives — and reading null as "field not submitted" meant the
    // edit form could enable a job and never disable one. Unchecking the toggle, saving,
    // and watching the job come back enabled reads as the save failing silently. Only
    // this form posts to this action, so presence is the value.
    updates.enabled = form.has('enabled');

    if (schedulesRaw) {
      try {
        const schedules = JSON.parse(schedulesRaw);
        updates.schedules = Array.isArray(schedules) ? schedules : [schedulesRaw];
      } catch {
        updates.schedules = [schedulesRaw];
      }
    }

    try {
      const service = new ScheduledJobService(auth);

      // Editing a schedule has to move nextRunAt with it, or the stored value keeps
      // governing until the next process restart: tighten a cron and the job stays late,
      // loosen one and it fires early. The same `shouldRunNow()` reading as on the list
      // page — absent means due — makes the enable case the sharp one.
      //
      // Only when a schedule-defining field actually moved, or the job is being enabled.
      // Recomputing on EVERY save looks harmless and is not: calculateNextRunTime for an
      // `interval` job with no anchor returns now + interval, so renaming a 10-minute job
      // would push its next run ten minutes out, and saving the form repeatedly would
      // keep a job that is enabled, scheduled and visibly fine from ever running.
      //
      // Compared against the stored row, not merely present: this form posts schedules,
      // scheduleType and timezone on every save whether or not they were touched, so a
      // presence test is a test that always passes.
      const current = await service.get(params.id);
      const scheduleMoved =
        (updates.schedules && JSON.stringify(updates.schedules) !== JSON.stringify(current?.schedules ?? [])) ||
        (updates.scheduleType && updates.scheduleType !== current?.scheduleType) ||
        (updates.timezone && updates.timezone !== (current?.timezone ?? 'UTC'));
      const beingEnabled = updates.enabled === true && current?.enabled !== true;

      if (scheduleMoved || beingEnabled) {
        const schedules = updates.schedules ?? current?.schedules;
        if (schedules?.length) {
          try {
            // No anchor, deliberately: "the next time this schedule fires from now". For
            // cron that is the only sensible reading; for an interval it restarts the
            // clock, which is what changing an interval means.
            updates.nextRunAt = calculateNextRunTimeFromSchedules(
              (updates.scheduleType ?? current?.scheduleType) === 'interval' ? 'interval' : 'cron',
              schedules,
              undefined,
              updates.timezone ?? current?.timezone ?? 'UTC'
            ).toISOString();
          } catch {
            // An unparseable schedule leaves nextRunAt alone rather than failing the save.
          }
        }
      }

      await service.update(params.id, updates);
      return { success: true, message: 'Job updated.' };
    } catch (err: any) {
      return fail(400, { error: err.message || 'Failed to update job.' });
    }
  },

  deleteJob: async ({ params, locals }) => {
    const auth = fromLocals(locals);
    try {
      await new ScheduledJobService(auth).delete(params.id);
      return { deleted: true };
    } catch (err: any) {
      return fail(400, { error: err.message || 'Failed to delete job.' });
    }
  },

  /**
   * Run this job now. Same privilege and the same reasoning as the list page's
   * triggerJob — a job runs for the process, `scheduler.triggerJob()` reaches the
   * repository without passing a service, and a form action does not run the layout's
   * load, so the check belongs here.
   */
  triggerJob: async ({ params, locals }) => {
    if (!isPlatformAdmin(locals)) {
      return fail(403, { error: 'Administrator access required for the whole platform.' });
    }

    const principal = locals.auth?.principal;

    try {
      const executionId = await getScheduler().triggerJob(
        params.id,
        principal?.type === 'user' ? principal.id : undefined
      );
      return { success: true, message: 'Job triggered.', executionId };
    } catch (err: any) {
      const message = String(err?.message ?? err);
      if (/already running/i.test(message)) {
        return fail(409, { error: 'That job is already running.' });
      }
      return fail(400, { error: message || 'Failed to trigger job.' });
    }
  }
};

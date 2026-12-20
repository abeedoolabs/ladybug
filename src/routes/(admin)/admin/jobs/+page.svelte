<script lang="ts">
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import { Modal, ConfirmDialog, PageHeader, Card, Icon, toast } from '@abeedoo/radish-components';
  import JobScheduleTimeline from '$lib/components/admin/JobScheduleTimeline.svelte';

  let { data }: { data: any } = $props();   // narrow to PageData when you customise this page
  let jobs = $derived(data.jobs || []);
  let recentExecutions = $derived(data.recentExecutions || []);
  let stats = $derived(data.stats || {});
  let timeline = $derived(data.timeline || []);
  let modules = $derived(data.modules || []);

  // Category filter, from the modules this app's handlers actually declare. JobModule is
  // an open string, so there is no fixed taxonomy to offer — a tab bar is only shown
  // when more than one module is in play, because a single "All / system" pair is
  // chrome that filters nothing.
  let activeModule = $state('all');
  const moduleOf = $derived(new Map(timeline.map((t: any) => [t.id, t.module])));
  const visibleJobs = $derived(
    activeModule === 'all' ? jobs : jobs.filter((j: any) => moduleOf.get(j.id) === activeModule)
  );
  const visibleTimeline = $derived(
    activeModule === 'all' ? timeline : timeline.filter((t: any) => t.module === activeModule)
  );

  let showCreateModal = $state(false);
  let deletingJob = $state<any>(null);
  let triggeringJob = $state<any>(null);

  // One hidden enhanced form for the trigger, submitted by the confirm dialog, rather
  // than a form per row. ConfirmDialog's onConfirm is a plain callback, so the delete
  // below builds a form imperatively and loses `use:enhance` with it — a full page POST
  // and no toast. Starting a job is the action whose outcome most wants reporting back
  // ("already running" is a real answer), so this one keeps the enhanced path.
  let triggerForm = $state<HTMLFormElement | null>(null);

  function formatDate(d: string) {
    if (!d) return '—';
    return new Date(d).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function formatDuration(ms: number) {
    if (!ms) return '—';
    if (ms < 1000) return ms + 'ms';
    if (ms < 60000) return (ms / 1000).toFixed(1) + 's';
    return (ms / 60000).toFixed(1) + 'm';
  }

  function statusColor(status: string) {
    switch (status) {
      case 'completed': return 'badge-success';
      case 'failed': return 'badge-error';
      // Not badge-error: a deadline ending the wait is a different event from a handler
      // throwing, and the run may yet be corrected to completed. Amber says "needs a
      // look", red says "it broke".
      case 'timed_out': return 'badge-warning';
      case 'running': return 'badge-warning';
      case 'cancelled': return 'badge-ghost';
      default: return 'badge-ghost';
    }
  }

  function handleResult(result: any) {
    if (result.type === 'success') {
      toast.success(result.data?.message || 'Done');
      invalidateAll();
      showCreateModal = false;
      deletingJob = null;
      triggeringJob = null;
    } else if (result.type === 'failure') {
      toast.error(result.data?.error || 'Operation failed');
      // Cleared on failure as well, or a refused trigger leaves the dialog open over a
      // toast that already explained why.
      triggeringJob = null;
    }
  }
</script>

<div class="space-y-6">
  <!--
    `subtitle` and an `actions` snippet, because PageHeader accepts nothing else.

    This block previously passed `description=` (an unknown prop, silently dropped) and
    put the New Job button in the default slot — but PageHeader renders only
    `{@render actions()}`, with no children render at all. So both the subtitle and the
    button were discarded, and the page had no way to create a job despite shipping a
    complete create modal behind it. Svelte does not warn about either: an unknown prop
    is just a prop, and unrendered children are silently nothing.
  -->
  <PageHeader
    title="Scheduled Jobs"
    subtitle="Manage background tasks and automated processes"
  >
    {#snippet actions()}
      <button class="btn btn-primary btn-sm gap-1" onclick={() => showCreateModal = true}>
        <Icon name="plus" size={16} /> New Job
      </button>
    {/snippet}
  </PageHeader>

  {#if modules.length > 1}
    <div role="tablist" class="tabs tabs-boxed w-fit mb-4">
      <button role="tab" class="tab {activeModule === 'all' ? 'tab-active' : ''}"
              onclick={() => (activeModule = 'all')}>
        All <span class="badge badge-sm badge-ghost ml-1">{jobs.length}</span>
      </button>
      {#each modules as m}
        <button role="tab" class="tab {activeModule === m ? 'tab-active' : ''}"
                onclick={() => (activeModule = m)}>
          {m}
          <span class="badge badge-sm badge-ghost ml-1">
            {timeline.filter((t: any) => t.module === m).length}
          </span>
        </button>
      {/each}
    </div>
  {/if}

  <JobScheduleTimeline rows={visibleTimeline} {modules} />

  <!-- Stats -->
  <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
    <Card class="text-center py-4">
      <div class="text-2xl font-bold">{stats.total}</div>
      <div class="text-sm text-base-content/60">Total Jobs</div>
    </Card>
    <Card class="text-center py-4">
      <div class="text-2xl font-bold text-success">{stats.enabled}</div>
      <div class="text-sm text-base-content/60">Enabled</div>
    </Card>
    <Card class="text-center py-4">
      <div class="text-2xl font-bold" class:text-error={stats.failedRecently > 0}>{stats.failedRecently}</div>
      <div class="text-sm text-base-content/60">Failed Recently</div>
    </Card>
    <Card class="text-center py-4">
      <div class="text-2xl font-bold">{stats.execsToday}</div>
      <div class="text-sm text-base-content/60">Runs Today</div>
    </Card>
  </div>

  <!-- Jobs Table -->
  <Card>
    <div class="overflow-x-auto">
      <table class="table table-sm">
        <thead>
          <tr>
            <th>Status</th>
            <th>Job Name</th>
            <th>Handler</th>
            <th>Schedule</th>
            <th>Last Run</th>
            <th>Next Run</th>
            <th class="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {#each visibleJobs as job}
            <tr>
              <td>
                <form method="POST" action="?/toggleJob" use:enhance={() => {
                  return async ({ result }) => handleResult(result);
                }}>
                  <input type="hidden" name="id" value={job.id} />
                  <input type="hidden" name="enabled" value={!job.enabled ? 'true' : 'false'} />
                  <button type="submit" class="swap swap-rotate" title={job.enabled ? 'Disable' : 'Enable'}>
                    {#if job.enabled}
                      <Icon name="check-circle" class="w-5 h-5 text-success" />
                    {:else}
                      <Icon name="x" class="w-5 h-5 text-base-content/30" />
                    {/if}
                  </button>
                </form>
              </td>
              <td>
                <a href="/admin/jobs/{job.id}" class="font-medium hover:underline">{job.name}</a>
                {#if job.lastStatus === 'failed'}
                  <span class="badge badge-error badge-xs ml-1">failed</span>
                {:else if job.lastStatus === 'timed_out'}
                  <!-- Worth its own badge rather than folding into "failed": this is the
                       one that may still be running, holding its slot, with the next tick
                       skipping it. -->
                  <span class="badge badge-warning badge-xs ml-1">timed out</span>
                {/if}
              </td>
              <td><code class="text-xs">{job.handler}</code></td>
              <td>
                <span class="badge badge-ghost badge-xs">{job.scheduleType}</span>
                <code class="text-xs ml-1">{job.schedules?.[0] || '—'}</code>
                {#if job.schedules?.length > 1}
                  <span class="text-xs text-base-content/50">+{job.schedules.length - 1}</span>
                {/if}
              </td>
              <td class="text-sm">{formatDate(job.lastRunAt)}</td>
              <td class="text-sm">{formatDate(job.nextRunAt)}</td>
              <td class="text-right">
                <div class="flex gap-1 justify-end">
                  <button class="btn btn-ghost btn-xs" title="Run now" onclick={() => triggeringJob = job}>
                    <Icon name="play" class="w-4 h-4" />
                  </button>
                  <a href="/admin/jobs/{job.id}" class="btn btn-ghost btn-xs" title="View">
                    <Icon name="eye" class="w-4 h-4" />
                  </a>
                  <button class="btn btn-ghost btn-xs text-error" title="Delete" onclick={() => deletingJob = job}>
                    <Icon name="trash-2" class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          {:else}
            <tr>
              <td colspan="7" class="text-center py-8 text-base-content/50">
                No scheduled jobs yet. Create one to get started.
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </Card>

  <!-- Recent Executions -->
  {#if recentExecutions.length > 0}
    <Card>
      <h3 class="font-semibold mb-3">Recent Executions</h3>
      <div class="overflow-x-auto">
        <table class="table table-sm">
          <thead>
            <tr>
              <th>Status</th>
              <th>Job</th>
              <th>Started</th>
              <th>Duration</th>
              <th>Triggered By</th>
            </tr>
          </thead>
          <tbody>
            {#each recentExecutions as exec}
              <tr>
                <td><span class="badge {statusColor(exec.status)} badge-sm">{exec.status}</span></td>
                <td>
                  <span class="font-medium">{exec.jobName}</span>
                  <code class="text-xs text-base-content/50 ml-1">{exec.handler}</code>
                </td>
                <td class="text-sm">{formatDate(exec.startedAt)}</td>
                <td class="text-sm">{formatDuration(exec.duration)}</td>
                <td><span class="badge badge-ghost badge-xs">{exec.triggeredBy}</span></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </Card>
  {/if}
</div>

<!-- Create Job Modal -->
<Modal bind:open={showCreateModal} title="Create Scheduled Job" size="lg">
  <form method="POST" action="?/createJob" use:enhance={() => {
    return async ({ result }) => handleResult(result);
  }}>
    <div class="space-y-4">
      <div class="form-control">
        <label class="label" for="name"><span class="label-text">Job Name</span></label>
        <input id="name" name="name" type="text" class="input input-bordered" required placeholder="e.g. Daily Backlog Report" />
      </div>

      <div class="form-control">
        <label class="label" for="handler"><span class="label-text">Handler</span></label>
        <input id="handler" name="handler" type="text" class="input input-bordered" required placeholder="e.g. orders:fo-backlog-report" />
        <label class="label"><span class="label-text-alt">The handler function key registered in the job runner</span></label>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div class="form-control">
          <label class="label" for="scheduleType"><span class="label-text">Schedule Type</span></label>
          <select id="scheduleType" name="scheduleType" class="select select-bordered">
            <option value="cron">Cron</option>
            <option value="interval">Interval</option>
          </select>
        </div>
        <div class="form-control">
          <label class="label" for="timezone"><span class="label-text">Timezone</span></label>
          <select id="timezone" name="timezone" class="select select-bordered">
            <option value="UTC">UTC</option>
            <option value="America/New_York">US Eastern</option>
            <option value="America/Chicago">US Central</option>
            <option value="America/Denver">US Mountain</option>
            <option value="America/Los_Angeles">US Pacific</option>
            <option value="Europe/London">London</option>
            <option value="Europe/Berlin">Berlin</option>
            <option value="Asia/Tokyo">Tokyo</option>
            <option value="Australia/Sydney">Sydney</option>
          </select>
        </div>
      </div>

      <div class="form-control">
        <label class="label" for="schedules"><span class="label-text">Schedule</span></label>
        <input id="schedules" name="schedules" type="text" class="input input-bordered" required placeholder="0 2 * * * (cron) or 5m (interval)" />
        <label class="label"><span class="label-text-alt">Cron expression or interval (e.g. 5m, 1h). For multiple, use JSON: ["0 2 * * *", "0 14 * * *"]</span></label>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div class="form-control">
          <label class="label" for="timeout"><span class="label-text">Timeout (ms)</span></label>
          <input id="timeout" name="timeout" type="number" class="input input-bordered" value="300000" min="1000" />
        </div>
        <div class="form-control">
          <label class="label cursor-pointer justify-start gap-3 mt-9">
            <input name="enabled" type="checkbox" class="toggle toggle-primary" value="true" checked />
            <span class="label-text">Enabled</span>
          </label>
        </div>
      </div>
    </div>

    <div class="modal-action">
      <button type="button" class="btn btn-ghost" onclick={() => showCreateModal = false}>Cancel</button>
      <button type="submit" class="btn btn-primary">Create Job</button>
    </div>
  </form>
</Modal>

<!-- Delete Confirmation -->
<ConfirmDialog
  open={!!deletingJob}
  title="Delete Job"
  message={"Are you sure you want to delete \"" + (deletingJob?.name || '') + "\"? This cannot be undone."}
  confirmLabel="Delete"
  confirmVariant="error"
  onCancel={() => (deletingJob = null)}
  onConfirm={() => {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = '?/deleteJob';
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'id';
    input.value = deletingJob?.id;
    form.appendChild(input);
    document.body.appendChild(form);
    form.requestSubmit();
    form.remove();
  }}
/>

<!--
  Run now. Confirmed rather than one click, because a trigger is not undoable and the
  handler behind it may export, mail or overwrite — and the button sits one row-height
  from Delete.

  Deliberately says the job will run with its CONFIGURED metadata: this reuses the real
  record, so the run does what the schedule would do. A manual run that quietly fell back
  to a handler's own defaults is the defect POST /api/v1/jobs/run was changed to stop.
-->
<ConfirmDialog
  open={!!triggeringJob}
  title="Run Job Now"
  message={"Run \"" + (triggeringJob?.name || '') + "\" now, outside its schedule? It runs with its saved configuration."}
  confirmLabel="Run now"
  confirmVariant="primary"
  onCancel={() => (triggeringJob = null)}
  onConfirm={() => triggerForm?.requestSubmit()}
/>

<form
  method="POST"
  action="?/triggerJob"
  class="hidden"
  bind:this={triggerForm}
  use:enhance={() => {
    return async ({ result }) => handleResult(result);
  }}
>
  <input type="hidden" name="id" value={triggeringJob?.id || ''} />
</form>

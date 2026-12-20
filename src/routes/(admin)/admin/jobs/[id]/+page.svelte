<script lang="ts">
  import { enhance } from '$app/forms';
  import { invalidateAll, goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { Modal, ConfirmDialog, PageHeader, Card, Icon, toast } from '@abeedoo/radish-components';

  let { data }: { data: any } = $props();   // narrow to PageData when you customise this page
  let job = $derived(data.job);
  let executions = $derived(data.executions || []);
  let execStats = $derived(data.execStats || {});
  let snapshots = $derived(data.snapshots || []);
  let snapshotBuckets = $derived(data.snapshotBuckets || []);

  let activeTab = $state(data.tab || 'overview');
  let showEditModal = $state(false);
  let showDeleteConfirm = $state(false);
  let selectedExec = $state<any>(null);
  let snapshotDimFilter = $state<string>('');

  // Auto-refresh executions tab
  $effect(() => {
    if (activeTab !== 'executions') return;
    const interval = setInterval(() => invalidateAll(), 10000);
    return () => clearInterval(interval);
  });

  function setTab(tab: string) {
    activeTab = tab;
    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    history.replaceState({}, '', url.toString());
  }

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
      if (result.data?.deleted) {
        toast.success('Job deleted');
        goto('/admin/jobs');
        return;
      }
      toast.success(result.data?.message || 'Done');
      invalidateAll();
      showEditModal = false;
      showDeleteConfirm = false;
      // A triggered run exists only in the executions list, so send the operator there
      // rather than leaving them on an Overview that looks unchanged for a few seconds.
      if (result.data?.executionId) setTab('executions');
    } else if (result.type === 'failure') {
      toast.error(result.data?.error || 'Operation failed');
    }
  }

  // Snapshot helpers
  let uniqueDimKeys = $derived(() => {
    const keys = new Set<string>();
    snapshots.forEach((s: any) => {
      if (s.dimensions) Object.keys(s.dimensions).forEach(k => keys.add(k));
    });
    return [...keys];
  });

  let filteredSnapshots = $derived(() => {
    if (!snapshotDimFilter) return snapshots;
    return snapshots.filter((s: any) => {
      const dimStr = JSON.stringify(s.dimensions);
      return dimStr.toLowerCase().includes(snapshotDimFilter.toLowerCase());
    });
  });

  function formatMetrics(metrics: Record<string, number>) {
    return Object.entries(metrics || {})
      .map(([k, v]) => k + ': ' + (typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: 2 }) : v))
      .join(', ');
  }

  function formatDimensions(dims: Record<string, string>) {
    return Object.entries(dims || {}).map(([k, v]) => k + '=' + v).join(', ');
  }
</script>

<div class="space-y-6">
  <!-- Header -->
  <div class="flex items-start justify-between">
    <div>
      <div class="text-sm breadcrumbs mb-1">
        <ul>
          <li><a href="/admin">Admin</a></li>
          <li><a href="/admin/jobs">Jobs</a></li>
          <li>{job.name}</li>
        </ul>
      </div>
      <h1 class="text-xl font-semibold flex items-center gap-2">
        {job.name}
        {#if job.enabled}
          <span class="badge badge-success badge-sm">enabled</span>
        {:else}
          <span class="badge badge-ghost badge-sm">disabled</span>
        {/if}
        {#if job.lastStatus}
          <span class="badge {statusColor(job.lastStatus)} badge-sm">{job.lastStatus}</span>
        {/if}
      </h1>
      <p class="text-base-content/60 mt-1">{job.description || ''}</p>
    </div>
    <div class="flex gap-2">
      <!--
        Run now, ahead of Edit, because it is the thing an operator opens this page to do.
        The run lands in the Executions tab, with its log and result, and handleResult
        switches to that tab — so the one surface that shows what happened is the one you
        are looking at when it starts happening.
      -->
      <form method="POST" action="?/triggerJob" use:enhance={() => {
        return async ({ result }) => handleResult(result);
      }}>
        <button type="submit" class="btn btn-sm btn-primary btn-outline">
          <Icon name="play" class="w-4 h-4" /> Run now
        </button>
      </form>
      <button class="btn btn-sm btn-outline" onclick={() => showEditModal = true}>
        <Icon name="edit" class="w-4 h-4" /> Edit
      </button>
      <button class="btn btn-sm btn-error btn-outline" onclick={() => showDeleteConfirm = true}>
        <Icon name="trash-2" class="w-4 h-4" /> Delete
      </button>
    </div>
  </div>

  <!-- Tabs -->
  <div role="tablist" class="tabs tabs-lifted">
    <button role="tab" class="tab" class:tab-active={activeTab === 'overview'} onclick={() => setTab('overview')}>Overview</button>
    <button role="tab" class="tab" class:tab-active={activeTab === 'executions'} onclick={() => setTab('executions')}>
      Executions <span class="badge badge-ghost badge-xs ml-1">{execStats.total}</span>
    </button>
    {#if snapshots.length > 0}
      <button role="tab" class="tab" class:tab-active={activeTab === 'snapshots'} onclick={() => setTab('snapshots')}>
        Snapshots <span class="badge badge-ghost badge-xs ml-1">{snapshots.length}</span>
      </button>
    {/if}
  </div>

  <!-- Overview Tab -->
  {#if activeTab === 'overview'}
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Card>
        <h3 class="font-semibold mb-3 flex items-center gap-2"><Icon name="calendar" class="w-4 h-4" /> Schedule</h3>
        <dl class="space-y-2 text-sm">
          <div class="flex justify-between"><dt class="text-base-content/60">Type</dt><dd><span class="badge badge-ghost badge-sm">{job.scheduleType}</span></dd></div>
          <div class="flex justify-between"><dt class="text-base-content/60">Expression</dt><dd><code>{job.schedules?.join(', ') || '—'}</code></dd></div>
          <div class="flex justify-between"><dt class="text-base-content/60">Timezone</dt><dd>{job.timezone || 'UTC'}</dd></div>
          <div class="flex justify-between"><dt class="text-base-content/60">Last Run</dt><dd>{formatDate(job.lastRunAt)}</dd></div>
          <div class="flex justify-between"><dt class="text-base-content/60">Next Run</dt><dd>{formatDate(job.nextRunAt)}</dd></div>
        </dl>
      </Card>

      <Card>
        <h3 class="font-semibold mb-3 flex items-center gap-2"><Icon name="settings" class="w-4 h-4" /> Handler</h3>
        <dl class="space-y-2 text-sm">
          <div class="flex justify-between"><dt class="text-base-content/60">Handler</dt><dd><code>{job.handler}</code></dd></div>
          <div class="flex justify-between"><dt class="text-base-content/60">Timeout</dt><dd>{formatDuration(job.timeout)}</dd></div>
          <div class="flex justify-between"><dt class="text-base-content/60">Failures</dt><dd class:text-error={job.failureCount > 0}>{job.failureCount || 0}</dd></div>
          {#if job.lastError}
            <div>
              <dt class="text-base-content/60 mb-1">Last Error</dt>
              <dd class="text-error text-xs bg-error/5 rounded p-2">{job.lastError}</dd>
            </div>
          {/if}
        </dl>
      </Card>
    </div>

    <!-- Execution Summary -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <Card class="text-center py-3">
        <div class="text-xl font-bold">{execStats.total}</div>
        <div class="text-xs text-base-content/60">Total Runs</div>
      </Card>
      <Card class="text-center py-3">
        <div class="text-xl font-bold text-success">{execStats.completed}</div>
        <div class="text-xs text-base-content/60">Successful</div>
      </Card>
      <Card class="text-center py-3">
        <div class="text-xl font-bold" class:text-error={execStats.failed > 0}>{execStats.failed}</div>
        <div class="text-xs text-base-content/60">Failed</div>
      </Card>
      <Card class="text-center py-3">
        <div class="text-xl font-bold">{formatDuration(execStats.avgDuration)}</div>
        <div class="text-xs text-base-content/60">Avg Duration</div>
      </Card>
    </div>
  {/if}

  <!-- Executions Tab -->
  {#if activeTab === 'executions'}
    <Card>
      <div class="overflow-x-auto">
        <table class="table table-sm">
          <thead>
            <tr>
              <th>Status</th>
              <th>Started</th>
              <th>Completed</th>
              <th>Duration</th>
              <th>Triggered By</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {#each executions as exec}
              <tr>
                <td><span class="badge {statusColor(exec.status)} badge-sm">{exec.status}</span></td>
                <td class="text-sm">{formatDate(exec.startedAt)}</td>
                <td class="text-sm">{formatDate(exec.completedAt)}</td>
                <td class="text-sm">{formatDuration(exec.duration)}</td>
                <td><span class="badge badge-ghost badge-xs">{exec.triggeredBy}</span></td>
                <td>
                  <button class="btn btn-ghost btn-xs" onclick={() => selectedExec = exec}>
                    <Icon name="eye" class="w-3 h-3" />
                  </button>
                </td>
              </tr>
            {:else}
              <tr><td colspan="6" class="text-center py-8 text-base-content/50">No executions yet.</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    </Card>
  {/if}

  <!-- Snapshots Tab -->
  {#if activeTab === 'snapshots'}
    <Card>
      <div class="flex items-center justify-between mb-4">
        <h3 class="font-semibold">Metric Snapshots</h3>
        <input
          type="text"
          class="input input-bordered input-sm w-64"
          placeholder="Filter dimensions..."
          bind:value={snapshotDimFilter}
        />
      </div>

      <!-- Snapshot summary by bucket -->
      {#if snapshotBuckets.length > 0}
        <div class="mb-4 flex flex-wrap gap-2">
          <span class="text-sm text-base-content/60">Buckets:</span>
          {#each snapshotBuckets.slice(0, 20) as bucket}
            <span class="badge badge-ghost badge-sm">{bucket}</span>
          {/each}
          {#if snapshotBuckets.length > 20}
            <span class="text-sm text-base-content/50">+{snapshotBuckets.length - 20} more</span>
          {/if}
        </div>
      {/if}

      <div class="overflow-x-auto">
        <table class="table table-sm">
          <thead>
            <tr>
              <th>Bucket</th>
              <th>Dimensions</th>
              <th>Metrics</th>
              <th>Captured</th>
            </tr>
          </thead>
          <tbody>
            {#each filteredSnapshots() as snap}
              <tr>
                <td><code class="text-xs">{snap.bucket}</code> <span class="badge badge-ghost" style="font-size:0.6rem">{snap.bucketGrain}</span></td>
                <td class="text-sm">{formatDimensions(snap.dimensions)}</td>
                <td class="text-sm font-mono">{formatMetrics(snap.metrics)}</td>
                <td class="text-sm">{formatDate(snap.capturedAt)}</td>
              </tr>
            {:else}
              <tr><td colspan="4" class="text-center py-8 text-base-content/50">No snapshots match the filter.</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    </Card>
  {/if}
</div>

<!-- Execution Detail Modal -->
<Modal open={!!selectedExec} title="Execution Details" onclose={() => selectedExec = null}>
  {#if selectedExec}
    <div class="grid grid-cols-2 gap-4 mb-4">
      <div>
        <div class="text-xs text-base-content/60">Status</div>
        <span class="badge {statusColor(selectedExec.status)} badge-sm">{selectedExec.status}</span>
      </div>
      <div>
        <div class="text-xs text-base-content/60">Duration</div>
        <span class="font-medium">{formatDuration(selectedExec.duration)}</span>
      </div>
      <div>
        <div class="text-xs text-base-content/60">Started</div>
        <span class="text-sm">{formatDate(selectedExec.startedAt)}</span>
      </div>
      <div>
        <div class="text-xs text-base-content/60">Completed</div>
        <span class="text-sm">{formatDate(selectedExec.completedAt)}</span>
      </div>
    </div>
    {#if selectedExec.error}
      <div class="alert alert-error text-sm mb-3">
        <Icon name="alert-triangle" class="w-4 h-4" />
        <span>{selectedExec.error}</span>
      </div>
    {/if}
    {#if selectedExec.output}
      <div>
        <div class="text-xs text-base-content/60 mb-1">Output</div>
        <pre class="bg-base-200 rounded p-3 text-xs max-h-64 overflow-auto whitespace-pre-wrap">{selectedExec.output}</pre>
      </div>
    {/if}
  {/if}
</Modal>

<!-- Edit Job Modal -->
<Modal bind:open={showEditModal} title="Edit Job" size="lg">
  <form method="POST" action="?/updateJob" use:enhance={() => {
    return async ({ result }) => handleResult(result);
  }}>
    <div class="space-y-4">
      <div class="form-control">
        <label class="label"><span class="label-text">Job Name</span></label>
        <input name="name" type="text" class="input input-bordered" value={job.name} />
      </div>
      <div class="form-control">
        <label class="label"><span class="label-text">Description</span></label>
        <input name="description" type="text" class="input input-bordered" value={job.description || ''} />
      </div>
      <div class="form-control">
        <label class="label"><span class="label-text">Handler</span></label>
        <input type="text" class="input input-bordered input-disabled" value={job.handler} disabled />
        <label class="label"><span class="label-text-alt">Handler cannot be changed after creation</span></label>
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div class="form-control">
          <label class="label"><span class="label-text">Schedule Type</span></label>
          <select name="scheduleType" class="select select-bordered" value={job.scheduleType}>
            <option value="cron" selected={job.scheduleType === 'cron'}>Cron</option>
            <option value="interval" selected={job.scheduleType === 'interval'}>Interval</option>
          </select>
        </div>
        <div class="form-control">
          <label class="label"><span class="label-text">Timezone</span></label>
          <select name="timezone" class="select select-bordered">
            {#each ['UTC','America/New_York','America/Chicago','America/Denver','America/Los_Angeles','Europe/London','Europe/Berlin','Asia/Tokyo','Australia/Sydney'] as tz}
              <option value={tz} selected={job.timezone === tz}>{tz}</option>
            {/each}
          </select>
        </div>
      </div>
      <div class="form-control">
        <label class="label"><span class="label-text">Schedule(s)</span></label>
        <input name="schedules" type="text" class="input input-bordered" value={JSON.stringify(job.schedules)} />
      </div>
      <div class="grid grid-cols-2 gap-4">
        <div class="form-control">
          <label class="label"><span class="label-text">Timeout (ms)</span></label>
          <input name="timeout" type="number" class="input input-bordered" value={job.timeout} min="1000" />
        </div>
        <div class="form-control">
          <label class="label cursor-pointer justify-start gap-3 mt-9">
            <input name="enabled" type="checkbox" class="toggle toggle-primary" value="true" checked={job.enabled} />
            <span class="label-text">Enabled</span>
          </label>
        </div>
      </div>
    </div>
    <div class="modal-action">
      <button type="button" class="btn btn-ghost" onclick={() => showEditModal = false}>Cancel</button>
      <button type="submit" class="btn btn-primary">Save Changes</button>
    </div>
  </form>
</Modal>

<!-- Delete Confirmation -->
<ConfirmDialog
  open={showDeleteConfirm}
  title="Delete Job"
  message={"Permanently delete \"" + job.name + "\" and all its execution history?"}
  confirmLabel="Delete"
  confirmVariant="error"
  onCancel={() => (showDeleteConfirm = false)}
  onConfirm={() => {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = '?/deleteJob';
    document.body.appendChild(form);
    form.requestSubmit();
    form.remove();
  }}
  oncancel={() => showDeleteConfirm = false}
/>

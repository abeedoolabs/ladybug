<script lang="ts">
  import { Icon } from '@abeedoo/radish-components';
  import { onMount } from 'svelte';

  let { data }: { data: any } = $props();   // narrow to PageData when you customise this page
  let stats = $state(data.stats);
  let error = $state(data.error);

  // Auto-refresh every 30 seconds
  onMount(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/v1/admin/telemetry');
        if (res.ok) {
          stats = await res.json();
          error = null;
        }
      } catch {}
    }, 30000);
    return () => clearInterval(interval);
  });

  function formatUptime(seconds: number) {
    if (!seconds) return '—';
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (d > 0) return d + 'd ' + h + 'h';
    if (h > 0) return h + 'h ' + m + 'm';
    return m + 'm';
  }
</script>

<div class="space-y-6">
  <div>
    <h1 class="text-xl font-semibold">System Health</h1>
    <p class="text-base-content/60 mt-1">Live application metrics — refreshes every 30 seconds</p>
  </div>

  {#if error}
    <div class="alert alert-error"><span>{error}</span></div>
  {/if}

  {#if stats}
    <!-- Overview Stats -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
      <div class="card bg-base-100 shadow-sm border">
        <div class="card-body items-center text-center py-4">
          <Icon name="clock" class="w-6 h-6 text-base-content/40" />
          <p class="text-xs text-base-content/60 mt-1">Uptime</p>
          <p class="text-lg font-bold">{formatUptime(stats.uptime)}</p>
        </div>
      </div>
      <div class="card bg-base-100 shadow-sm border">
        <div class="card-body items-center text-center py-4">
          <Icon name="activity" class="w-6 h-6 text-info" />
          <p class="text-xs text-base-content/60 mt-1">Requests</p>
          <p class="text-lg font-bold">{stats.requestCount?.toLocaleString()}</p>
        </div>
      </div>
      <div class="card bg-base-100 shadow-sm border">
        <div class="card-body items-center text-center py-4">
          <Icon name="zap" class="w-6 h-6 text-warning" />
          <p class="text-xs text-base-content/60 mt-1">Avg Response</p>
          <p class="text-lg font-bold">{stats.avgResponseTime}ms</p>
        </div>
      </div>
      <div class="card bg-base-100 shadow-sm border">
        <div class="card-body items-center text-center py-4">
          <Icon name="alert-triangle" class={"w-6 h-6 " + (stats.errorRate > 5 ? 'text-error' : 'text-success')} />
          <p class="text-xs text-base-content/60 mt-1">Error Rate</p>
          <!--
            Compared against 5, because errorRate is a PERCENTAGE: the adapter computes
            `Math.round((errorCount / requestCount) * 10000) / 100`. The Telemetry page
            this one absorbed compared the same field against 0.05, as though it were a
            fraction, so its error count turned red at one error in two thousand — which
            is to say, permanently. Keeping the arithmetic that matches the source is
            half the reason the two pages became one.
          -->
          <p class="text-lg font-bold">{stats.errorRate}%</p>
          <p class="text-xs text-base-content/50">{stats.errorCount ?? 0} total</p>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div class="card bg-base-100 shadow-sm border">
        <div class="card-body items-center text-center py-4">
          <Icon name="database" class={"w-6 h-6" + ' ' + (stats.dbStatus === 'connected' ? 'text-success' : '') + ' ' + (stats.dbStatus === 'disconnected' ? 'text-error' : '')} />
          <p class="text-xs text-base-content/60 mt-1">Database</p>
          <p class="text-sm font-semibold capitalize">{stats.dbStatus}</p>
        </div>
      </div>
      <div class="card bg-base-100 shadow-sm border">
        <div class="card-body items-center text-center py-4">
          <Icon name="terminal" class="w-6 h-6 text-base-content/40" />
          <p class="text-xs text-base-content/60 mt-1">Heap Used</p>
          <!-- heapUsed of heapTotal: used alone says nothing about headroom. -->
          <p class="text-sm font-semibold">
            {stats.memoryUsage?.heapUsed} MB
            {#if stats.memoryUsage?.heapTotal}<span class="font-normal opacity-50">/ {stats.memoryUsage.heapTotal} MB</span>{/if}
          </p>
        </div>
      </div>
      <div class="card bg-base-100 shadow-sm border">
        <div class="card-body items-center text-center py-4">
          <Icon name="database" class="w-6 h-6 text-base-content/40" />
          <p class="text-xs text-base-content/60 mt-1">RSS</p>
          <p class="text-sm font-semibold">{stats.memoryUsage?.rss} MB</p>
        </div>
      </div>
    </div>

    <!-- Slowest Endpoints -->
    {#if stats.slowestEndpoints?.length}
    <div class="card bg-base-100 shadow-sm border">
      <div class="card-body">
        <h2 class="text-sm font-semibold mb-3">Slowest Endpoints</h2>
        <div class="overflow-x-auto">
          <table class="table table-sm">
            <thead>
              <tr><th>Path</th><th class="text-right">Avg</th><th class="text-right">Calls</th></tr>
            </thead>
            <tbody>
              {#each stats.slowestEndpoints as ep}
              <tr>
                <td class="font-mono text-xs">{ep.path}</td>
                <td class="text-right">{ep.avgMs}ms</td>
                <td class="text-right">{ep.count}</td>
              </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    {/if}

    <!-- Service Metrics -->
    {#if stats.serviceMetrics?.length}
    <div class="card bg-base-100 shadow-sm border">
      <div class="card-body">
        <h2 class="text-sm font-semibold mb-3">Service Metrics</h2>
        <div class="overflow-x-auto">
          <table class="table table-sm">
            <thead>
              <tr><th>Entity</th><th>Action</th><th class="text-right">Avg</th><th class="text-right">Calls</th><th class="text-right">Errors</th></tr>
            </thead>
            <tbody>
              {#each stats.serviceMetrics as svc}
              <tr>
                <td>{svc.entity}</td>
                <td>{svc.action}</td>
                <td class="text-right">{svc.avgMs}ms</td>
                <td class="text-right">{svc.count}</td>
                <td class="text-right" class:text-error={svc.errorCount > 0}>{svc.errorCount}</td>
              </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    {/if}

    <!-- External Call Metrics -->
    {#if stats.externalCallMetrics?.length}
    <div class="card bg-base-100 shadow-sm border">
      <div class="card-body">
        <h2 class="text-sm font-semibold mb-3">External API Calls</h2>
        <div class="overflow-x-auto">
          <table class="table table-sm">
            <thead>
              <tr><th>Service</th><th>Endpoint</th><th class="text-right">Avg</th><th class="text-right">Calls</th><th class="text-right">Errors</th></tr>
            </thead>
            <tbody>
              {#each stats.externalCallMetrics as ext}
              <tr>
                <td class="font-semibold">{ext.service}</td>
                <td class="font-mono text-xs">{ext.endpoint}</td>
                <td class="text-right">{ext.avgMs}ms</td>
                <td class="text-right">{ext.count}</td>
                <td class="text-right" class:text-error={ext.errorCount > 0}>{ext.errorCount}</td>
              </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    {/if}

    <!-- Recent Errors -->
    {#if stats.recentErrors?.length}
    <div class="card bg-base-100 shadow-sm border">
      <div class="card-body">
        <h2 class="text-sm font-semibold mb-3">Recent Errors</h2>
        <div class="space-y-2">
          {#each stats.recentErrors as err}
          <div class="text-sm p-2 bg-error/5 rounded">
            <span class="font-mono text-error">{err.message}</span>
            {#if err.path}<span class="text-base-content/40 ml-2">{err.path}</span>{/if}
          </div>
          {/each}
        </div>
      </div>
    </div>
    {/if}
  {:else if !error}
    <div class="card bg-base-100 shadow-sm border">
      <div class="card-body items-center text-center py-12">
        <Icon name="activity" class="w-12 h-12 text-base-content/20" />
        <p class="text-base-content/60 mt-4">Loading health data...</p>
      </div>
    </div>
  {/if}
</div>

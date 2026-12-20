<script lang="ts">
  import { Icon } from '@abeedoo/radish-components';
  import DeliveryTable from '$lib/components/DeliveryTable.svelte';
  import { CHECK_BADGE, PROVIDER_LABELS, STATUS_BADGE, ago } from '$lib/portal';

  let { data } = $props();

  const tiles = [
    { status: 'delivered', label: 'Delivered' },
    { status: 'duplicate', label: 'Duplicates' },
    { status: 'pending', label: 'Pending' },
    { status: 'failed', label: 'Failed' }
  ];
</script>

<svelte:head><title>Overview · ladybug</title></svelte:head>

<div class="flex items-end justify-between gap-4 mb-6">
  <div>
    <h1 class="text-2xl font-semibold">Overview</h1>
    <p class="text-sm opacity-60">{data.activeOrg?.name ?? 'Your organisation'} · last 7 days</p>
  </div>
</div>

<div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
  {#each tiles as t (t.status)}
    <a
      href="/deliveries?status={t.status}"
      class="card bg-base-100 border border-base-300 p-4 hover:border-base-content/30 transition-colors"
    >
      <div class="flex items-center justify-between">
        <span class="text-sm opacity-70">{t.label}</span>
        <span class="badge badge-xs {STATUS_BADGE[t.status]}"></span>
      </div>
      <div class="text-3xl font-semibold tabular-nums mt-1">{data.counts[t.status] ?? 0}</div>
    </a>
  {/each}
</div>

{#if data.failed.length}
  <section class="card bg-base-100 border border-error/40 mb-8">
    <div class="card-body p-4">
      <h2 class="font-semibold flex items-center gap-2 text-error">
        <Icon name="alert-circle" size={18} /> Failed deliveries
      </h2>
      <DeliveryTable items={data.failed} projects={data.projects} />
    </div>
  </section>
{/if}

<div class="grid lg:grid-cols-3 gap-6">
  <section class="card bg-base-100 border border-base-300 lg:col-span-2">
    <div class="card-body p-4">
      <div class="flex items-center justify-between">
        <h2 class="font-semibold">Recent deliveries</h2>
        <a href="/deliveries" class="link link-hover text-sm">All deliveries</a>
      </div>
      <DeliveryTable
        items={data.recent}
        projects={data.projects}
        compact
        empty="Nothing received yet. Reports appear here once a client key starts sending."
      />
    </div>
  </section>

  <section class="card bg-base-100 border border-base-300">
    <div class="card-body p-4">
      <h2 class="font-semibold">Projects</h2>
      {#if data.projectHealth.length === 0}
        <p class="text-sm opacity-70">
          No projects yet.
          {#if data.can.write}<a href="/projects/new" class="link">Create the first one</a>.{/if}
        </p>
      {:else}
        <ul class="divide-y divide-base-300">
          {#each data.projectHealth as p (p.id)}
            <li class="py-2.5 flex items-center justify-between gap-3">
              <div class="min-w-0">
                <a href="/projects/{p.slug}" class="font-medium link link-hover truncate block">{p.name}</a>
                <div class="text-xs opacity-60 truncate">
                  {#if p.provider}
                    {PROVIDER_LABELS[p.provider]} · {p.trackerProject}
                  {:else if p.fullChannels}
                    Channels only
                  {:else}
                    Nowhere to send reports
                  {/if}
                </div>
              </div>
              {#if p.check}
                <span class="badge badge-sm {CHECK_BADGE[p.check]}" title={p.checkedAt ? `Checked ${ago(p.checkedAt)}` : 'Never checked'}>
                  {p.check === 'ok' ? 'connected' : p.check === 'failed' ? 'check failed' : 'unchecked'}
                </span>
              {:else if !p.fullChannels}
                <a href="/projects/{p.slug}/destinations" class="badge badge-sm badge-outline">set up</a>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  </section>
</div>

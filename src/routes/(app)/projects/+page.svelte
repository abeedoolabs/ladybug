<script lang="ts">
  import { Icon } from '@abeedoo/radish-components';
  import { CHECK_BADGE, PROVIDER_LABELS } from '$lib/portal';

  let { data } = $props();
</script>

<svelte:head><title>Projects · ladybug</title></svelte:head>

<div class="flex items-end justify-between gap-4 mb-6">
  <div>
    <h1 class="text-2xl font-semibold">Projects</h1>
    <p class="text-sm opacity-60">A product or app that reports into one tracker project.</p>
  </div>
  {#if data.can.write}
    <a href="/projects/new" class="btn btn-primary btn-sm"><Icon name="plus" size={16} /> New project</a>
  {/if}
</div>

{#if data.rows.length === 0}
  <div class="card bg-base-100 border border-base-300">
    <div class="card-body items-center text-center py-12">
      <Icon name="folder" size={32} class="opacity-40" />
      <h2 class="font-semibold mt-2">No projects yet</h2>
      <p class="text-sm opacity-70 max-w-sm">
        Create a project, connect it to a GitLab or GitHub project, then issue a client key for
        each app or agent that should report into it.
      </p>
      {#if data.can.write}
        <a href="/projects/new" class="btn btn-primary btn-sm mt-3">Create a project</a>
      {/if}
    </div>
  </div>
{:else}
  <div class="card bg-base-100 border border-base-300 overflow-x-auto">
    <table class="table">
      <thead>
        <tr><th>Name</th><th>Destination</th><th class="w-28">Active keys</th><th class="w-28">Status</th></tr>
      </thead>
      <tbody>
        {#each data.rows as p (p.id)}
          <tr class="hover:bg-base-200">
            <td>
              <a href="/projects/{p.slug}" class="font-medium link link-hover">{p.name}</a>
              <div class="text-xs opacity-60 font-mono">{p.slug}</div>
            </td>
            <td class="text-sm">
              {#if p.provider}
                {PROVIDER_LABELS[p.provider]} · <span class="font-mono">{p.trackerProject}</span>
                <span class="badge badge-xs ml-1 {CHECK_BADGE[p.check ?? 'never']}">{p.check}</span>
              {:else if p.fullChannels}
                Channels only · {p.fullChannels} posting full reports
              {:else}
                <a href="/projects/{p.slug}/destinations" class="link opacity-70">Not connected</a>
              {/if}
            </td>
            <td class="tabular-nums">{p.keys}</td>
            <td>
              {#if p.active}<span class="badge badge-sm badge-success badge-soft">active</span>{:else}<span class="badge badge-sm badge-ghost">inactive</span>{/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}

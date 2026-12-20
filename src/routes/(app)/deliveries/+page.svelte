<script lang="ts">
  import DeliveryTable from '$lib/components/DeliveryTable.svelte';
  import DeliveryFilters from '$lib/components/DeliveryFilters.svelte';
  import Pager from '$lib/components/Pager.svelte';

  let { data } = $props();
</script>

<svelte:head><title>Deliveries · ladybug</title></svelte:head>

<h1 class="text-2xl font-semibold">Deliveries</h1>
<p class="text-sm opacity-60 mb-6">
  Every report received and what happened to it. Only metadata is kept; the report itself
  lives in your tracker.
</p>

<DeliveryFilters filters={data.filters} projects={data.projects} />

{#if data.loadError}
  <div role="alert" class="alert alert-error mb-4">{data.loadError}</div>
{/if}

<div class="card bg-base-100 border border-base-300">
  <div class="card-body p-2 md:p-4">
    <DeliveryTable
      items={data.items}
      projects={data.projects}
      empty={Object.keys(data.filters).length ? 'No deliveries match these filters.' : 'No deliveries yet.'}
    />
  </div>
</div>
<Pager page={data.page} totalPages={data.totalPages} total={data.total} />

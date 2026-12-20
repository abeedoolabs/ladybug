<script lang="ts">
  import DeliveryTable from '$lib/components/DeliveryTable.svelte';
  import DeliveryFilters from '$lib/components/DeliveryFilters.svelte';
  import Pager from '$lib/components/Pager.svelte';

  let { data } = $props();
</script>

<svelte:head><title>{data.project.name} · ladybug</title></svelte:head>

<DeliveryFilters filters={data.filters} showProject={false} />

<div class="card bg-base-100 border border-base-300">
  <div class="card-body p-2 md:p-4">
    <DeliveryTable
      items={data.items}
      showProject={false}
      empty={Object.keys(data.filters).length
        ? 'No deliveries match these filters.'
        : 'Nothing received yet. Choose a destination and issue a client key to start.'}
    />
  </div>
</div>
<Pager page={data.page} totalPages={data.totalPages} total={data.total} />

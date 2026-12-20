<script lang="ts">
  import { Icon, DataTable } from '@abeedoo/radish-components';

  let { data }: { data: any } = $props();   // narrow to PageData when you customise this page

  const columns = [
    { key: 'createdAt', label: 'Timestamp' },
    { key: 'level', label: 'Level' },
    { key: 'message', label: 'Message' },
    { key: 'source', label: 'Source' },
  ];
</script>

<div class="space-y-6">
  <div>
    <h1 class="text-xl font-semibold">System Logs</h1>
    <p class="text-base-content/60 mt-1">View application log entries and system events</p>
  </div>

  {#if data.logs.length > 0}
    <DataTable items={data.logs} {columns} />
  {:else}
    <div class="card bg-base-100 shadow-sm border">
      <div class="card-body items-center text-center py-16">
        <Icon name="file-text" class="w-12 h-12 text-base-content/20" />
        <p class="text-base-content/60 mt-4">No log entries yet</p>
      </div>
    </div>
  {/if}
</div>

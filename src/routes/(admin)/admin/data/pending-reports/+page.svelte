<script lang="ts">
  import { goto, invalidateAll } from '$app/navigation';
  import { page } from '$app/stores';
  import { DataTable, PageHeader, Badge, Icon } from '@abeedoo/radish-components';

  let { data }: { data: any } = $props();   // narrow to PageData when you customise this page

  const columns = [
    { key: 'deliveryId', label: 'Delivery', sortable: true },
    { key: 'orgId', label: 'Organisation', sortable: true },
    { key: 'expiresAt', label: 'Expires at', sortable: true,
          render: (item: any) => item.expiresAt ? new Date(item.expiresAt).toLocaleDateString() : '—' },
    { key: 'nextAttemptAt', label: 'Next attempt', sortable: true,
          render: (item: any) => item.nextAttemptAt ? new Date(item.nextAttemptAt).toLocaleDateString() : '—' }
  ];

  function handleSearch(q: string) {
    const params = new URLSearchParams($page.url.searchParams);
    if (q) params.set('search', q);
    else params.delete('search');
    params.delete('page');
    goto(`?${params}`);
  }

  function handlePageChange(p: number) {
    const params = new URLSearchParams($page.url.searchParams);
    params.set('page', String(p));
    goto(`?${params}`);
  }

  function handleRowClick(item: any) {
    goto(`/admin/data/pending-reports/${item.id}`);
  }

</script>

<PageHeader
  title="Pending-reports"
  subtitle="Manage pending-reports records"
  breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Pending-reports' }]}
>
  {#snippet actions()}
    <a href="/admin/data/pending-reports/create" class="btn btn-primary btn-sm">
      <Icon name="plus" class="w-4 h-4" />
      Create Pending report
    </a>
  {/snippet}
</PageHeader>

<div class="card bg-base-100 shadow-sm mt-6">
  <div class="card-body">
    <DataTable
      items={data.items}
      {columns}
      searchable={false}
      onSearch={handleSearch}
      onRowClick={handleRowClick}
      onPageChange={handlePageChange}
      page={data.page}
      totalPages={data.totalPages}
    />

    {#if data.items.length === 0}
      <div class="text-center py-8 text-base-content/50">
        No pending-reports found.
      </div>
    {/if}
  </div>
</div>

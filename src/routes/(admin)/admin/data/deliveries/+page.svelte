<script lang="ts">
  import { goto, invalidateAll } from '$app/navigation';
  import { page } from '$app/stores';
  import { DataTable, PageHeader, Badge, Icon } from '@abeedoo/radish-components';

  let { data }: { data: any } = $props();   // narrow to PageData when you customise this page

  const columns = [
    { key: 'title', label: 'Title', sortable: true },
    { key: 'orgId', label: 'Organisation', sortable: true },
    { key: 'projectId', label: 'Project', sortable: true },
    { key: 'clientKeyId', label: 'Client key', sortable: true },
    { key: 'receivedAt', label: 'Received at', sortable: true,
          render: (item: any) => item.receivedAt ? new Date(item.receivedAt).toLocaleDateString() : '—' },
    { key: 'kind', label: 'Kind', sortable: true,
          render: (item: any) => item.kind || '—' }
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
    goto(`/admin/data/deliveries/${item.id}`);
  }

  function handleFilter(name: string, value: string) {
    const params = new URLSearchParams($page.url.searchParams);
    if (value) params.set(name, value);
    else params.delete(name);
    params.delete('page');
    goto(`?${params}`);
  }
</script>

<PageHeader
  title="Deliveries"
  subtitle="Manage deliveries records"
  breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Deliveries' }]}
>
  {#snippet actions()}
    <a href="/admin/data/deliveries/create" class="btn btn-primary btn-sm">
      <Icon name="plus" class="w-4 h-4" />
      Create Delivery
    </a>
  {/snippet}
</PageHeader>

<div class="card bg-base-100 shadow-sm mt-6">
  <div class="card-body">
    <!-- Filters -->
    <div class="flex flex-wrap gap-3 mb-4">
      <select
        class="select select-bordered select-sm"
        value={data.filters.reporterType || ''}
        onchange={(e: any) => handleFilter('reporterType', e.target.value)}
      >
        <option value="">All Reporter type</option>
          <option value="human">human</option>
          <option value="agent">agent</option>
      </select>
      <select
        class="select select-bordered select-sm"
        value={data.filters.kind || ''}
        onchange={(e: any) => handleFilter('kind', e.target.value)}
      >
        <option value="">All Kind</option>
          <option value="bug">bug</option>
          <option value="ui">ui</option>
          <option value="feedback">feedback</option>
          <option value="idea">idea</option>
      </select>
      <select
        class="select select-bordered select-sm"
        value={data.filters.severity || ''}
        onchange={(e: any) => handleFilter('severity', e.target.value)}
      >
        <option value="">All Severity</option>
          <option value="low">low</option>
          <option value="medium">medium</option>
          <option value="high">high</option>
          <option value="critical">critical</option>
      </select>
    </div>
    <DataTable
      items={data.items}
      {columns}
      searchable={true}
      onSearch={handleSearch}
      onRowClick={handleRowClick}
      onPageChange={handlePageChange}
      page={data.page}
      totalPages={data.totalPages}
    />

    {#if data.items.length === 0}
      <div class="text-center py-8 text-base-content/50">
        No deliveries found.
      </div>
    {/if}
  </div>
</div>

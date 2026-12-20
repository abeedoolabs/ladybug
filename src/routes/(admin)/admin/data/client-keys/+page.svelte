<script lang="ts">
  import { goto, invalidateAll } from '$app/navigation';
  import { page } from '$app/stores';
  import { DataTable, PageHeader, Badge, Icon } from '@abeedoo/radish-components';

  let { data }: { data: any } = $props();   // narrow to PageData when you customise this page

  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'orgId', label: 'Organisation', sortable: true },
    { key: 'projectId', label: 'Project', sortable: true },
    { key: 'kind', label: 'Kind', sortable: true,
          render: (item: any) => item.kind || '—' },
    { key: 'titlePrefix', label: 'Title prefix', sortable: true },
    { key: 'ratePerHour', label: 'Rate per hour', sortable: true }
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
    goto(`/admin/data/client-keys/${item.id}`);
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
  title="Client-keys"
  subtitle="Manage client-keys records"
  breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Client-keys' }]}
>
  {#snippet actions()}
    <a href="/admin/data/client-keys/create" class="btn btn-primary btn-sm">
      <Icon name="plus" class="w-4 h-4" />
      Create Client key
    </a>
  {/snippet}
</PageHeader>

<div class="card bg-base-100 shadow-sm mt-6">
  <div class="card-body">
    <!-- Filters -->
    <div class="flex flex-wrap gap-3 mb-4">
      <select
        class="select select-bordered select-sm"
        value={data.filters.kind || ''}
        onchange={(e: any) => handleFilter('kind', e.target.value)}
      >
        <option value="">All Kind</option>
          <option value="web">Web</option>
          <option value="app">App</option>
          <option value="agent">Agent</option>
          <option value="cli">CLI</option>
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
        No client-keys found.
      </div>
    {/if}
  </div>
</div>

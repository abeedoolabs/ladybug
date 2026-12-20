<script lang="ts">
  import { goto, invalidateAll } from '$app/navigation';
  import { page } from '$app/stores';
  import { DataTable, PageHeader, Badge, Icon } from '@abeedoo/radish-components';

  let { data }: { data: any } = $props();   // narrow to PageData when you customise this page

  const columns = [
    { key: 'orgId', label: 'Organisation', sortable: true },
    { key: 'projectId', label: 'Project', sortable: true },
    { key: 'provider', label: 'Provider', sortable: true,
          render: (item: any) => item.provider || '—' },
    { key: 'baseUrl', label: 'Base URL', sortable: true },
    { key: 'trackerProject', label: 'Tracker project (ID, path or owner/repo)', sortable: true },
    { key: 'active', label: 'Active', sortable: true,
          render: (item: any) => item.active ? 'Yes' : 'No' }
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
    goto(`/admin/data/backends/${item.id}`);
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
  title="Backends"
  subtitle="Manage backends records"
  breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Backends' }]}
>
  {#snippet actions()}
    <a href="/admin/data/backends/create" class="btn btn-primary btn-sm">
      <Icon name="plus" class="w-4 h-4" />
      Create Backend
    </a>
  {/snippet}
</PageHeader>

<div class="card bg-base-100 shadow-sm mt-6">
  <div class="card-body">
    <!-- Filters -->
    <div class="flex flex-wrap gap-3 mb-4">
      <select
        class="select select-bordered select-sm"
        value={data.filters.provider || ''}
        onchange={(e: any) => handleFilter('provider', e.target.value)}
      >
        <option value="">All Provider</option>
          <option value="gitlab">GitLab</option>
          <option value="github">GitHub</option>
      </select>
      <select
        class="select select-bordered select-sm"
        value={data.filters.lastCheckStatus || ''}
        onchange={(e: any) => handleFilter('lastCheckStatus', e.target.value)}
      >
        <option value="">All Last check</option>
          <option value="never">never</option>
          <option value="ok">ok</option>
          <option value="failed">failed</option>
      </select>
    </div>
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
        No backends found.
      </div>
    {/if}
  </div>
</div>

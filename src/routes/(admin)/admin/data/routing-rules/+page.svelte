<script lang="ts">
  import { goto, invalidateAll } from '$app/navigation';
  import { page } from '$app/stores';
  import { DataTable, PageHeader, Badge, Icon } from '@abeedoo/radish-components';

  let { data }: { data: any } = $props();   // narrow to PageData when you customise this page

  const columns = [
    { key: 'orgId', label: 'Organisation', sortable: true },
    { key: 'projectId', label: 'Project', sortable: true },
    { key: 'position', label: 'Order', sortable: true },
    { key: 'matchKind', label: 'Match kind', sortable: true,
          render: (item: any) => item.matchKind || '—' },
    { key: 'matchArea', label: 'Match area', sortable: true },
    { key: 'matchSeverity', label: 'Match severity', sortable: true,
          render: (item: any) => item.matchSeverity || '—' }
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
    goto(`/admin/data/routing-rules/${item.id}`);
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
  title="Routing-rules"
  subtitle="Manage routing-rules records"
  breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Routing-rules' }]}
>
  {#snippet actions()}
    <a href="/admin/data/routing-rules/create" class="btn btn-primary btn-sm">
      <Icon name="plus" class="w-4 h-4" />
      Create Routing rule
    </a>
  {/snippet}
</PageHeader>

<div class="card bg-base-100 shadow-sm mt-6">
  <div class="card-body">
    <!-- Filters -->
    <div class="flex flex-wrap gap-3 mb-4">
      <select
        class="select select-bordered select-sm"
        value={data.filters.matchKind || ''}
        onchange={(e: any) => handleFilter('matchKind', e.target.value)}
      >
        <option value="">All Match kind</option>
          <option value="bug">bug</option>
          <option value="ui">ui</option>
          <option value="feedback">feedback</option>
          <option value="idea">idea</option>
      </select>
      <select
        class="select select-bordered select-sm"
        value={data.filters.matchSeverity || ''}
        onchange={(e: any) => handleFilter('matchSeverity', e.target.value)}
      >
        <option value="">All Match severity</option>
          <option value="low">low</option>
          <option value="medium">medium</option>
          <option value="high">high</option>
          <option value="critical">critical</option>
      </select>
      <select
        class="select select-bordered select-sm"
        value={data.filters.matchReporterType || ''}
        onchange={(e: any) => handleFilter('matchReporterType', e.target.value)}
      >
        <option value="">All Match reporter type</option>
          <option value="human">human</option>
          <option value="agent">agent</option>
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
        No routing-rules found.
      </div>
    {/if}
  </div>
</div>

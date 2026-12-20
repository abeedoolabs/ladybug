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
    { key: 'content', label: 'What to post', sortable: true,
          render: (item: any) => item.content || '—' },
    { key: 'chatId', label: 'Telegram chat ID', sortable: true }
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
    goto(`/admin/data/channels/${item.id}`);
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
  title="Channels"
  subtitle="Manage channels records"
  breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Channels' }]}
>
  {#snippet actions()}
    <a href="/admin/data/channels/create" class="btn btn-primary btn-sm">
      <Icon name="plus" class="w-4 h-4" />
      Create Channel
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
          <option value="webhook">Webhook</option>
          <option value="slack">Slack</option>
          <option value="discord">Discord</option>
          <option value="telegram">Telegram</option>
      </select>
      <select
        class="select select-bordered select-sm"
        value={data.filters.content || ''}
        onchange={(e: any) => handleFilter('content', e.target.value)}
      >
        <option value="">All What to post</option>
          <option value="full">Each report in full</option>
          <option value="alert">An alert with the issue link</option>
      </select>
      <select
        class="select select-bordered select-sm"
        value={data.filters.lastStatus || ''}
        onchange={(e: any) => handleFilter('lastStatus', e.target.value)}
      >
        <option value="">All Last send</option>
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
        No channels found.
      </div>
    {/if}
  </div>
</div>

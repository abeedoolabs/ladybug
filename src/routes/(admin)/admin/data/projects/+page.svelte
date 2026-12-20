<script lang="ts">
  import { goto, invalidateAll } from '$app/navigation';
  import { page } from '$app/stores';
  import { DataTable, PageHeader, Badge, Icon } from '@abeedoo/radish-components';

  let { data }: { data: any } = $props();   // narrow to PageData when you customise this page

  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'orgId', label: 'Organisation', sortable: true },
    { key: 'slug', label: 'Slug', sortable: true },
    { key: 'description', label: 'Description', sortable: true },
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
    goto(`/admin/data/projects/${item.id}`);
  }

</script>

<PageHeader
  title="Projects"
  subtitle="Manage projects records"
  breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Projects' }]}
>
  {#snippet actions()}
    <a href="/admin/data/projects/create" class="btn btn-primary btn-sm">
      <Icon name="plus" class="w-4 h-4" />
      Create Project
    </a>
  {/snippet}
</PageHeader>

<div class="card bg-base-100 shadow-sm mt-6">
  <div class="card-body">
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
        No projects found.
      </div>
    {/if}
  </div>
</div>

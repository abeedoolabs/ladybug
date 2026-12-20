<script lang="ts">
  import { goto } from '$app/navigation';
  import { PageHeader, DataTable, Badge, Card } from '@abeedoo/radish-components';
  import { esc } from '$lib/components/admin/escape-html';

  let { data }: { data: any } = $props();   // narrow to PageData when you customise this page

  let items = $derived(data.items || []);
  let filters = $state({ ...data.filters });

  const typeOptions = [
    { value: 'passwordresettoken', label: 'Password Reset Token' },
    { value: 'invitation', label: 'Invitation' },
    { value: 'scheduledjob', label: 'Scheduled Job' },
    { value: 'jobexecution', label: 'Job Execution' },
    { value: 'jobsnapshot', label: 'Job Snapshot' },
    { value: 'org', label: 'Organisation' },
    { value: 'project', label: 'Project' },
    { value: 'backend', label: 'Backend' },
    { value: 'channel', label: 'Channel' },
    { value: 'clientkey', label: 'Client key' },
    { value: 'routingrule', label: 'Routing rule' },
    { value: 'delivery', label: 'Delivery' },
    { value: 'pendingreport', label: 'Pending report' }
  ];

  const statusOptions = [
    { value: 'draft', label: 'Draft' },
    { value: 'published', label: 'Published' },
    { value: 'archived', label: 'Archived' }
  ];

  function applyFilters() {
    const params = new URLSearchParams();
    if (filters.type) params.set('type', filters.type);
    if (filters.status) params.set('status', filters.status);
    if (filters.search) params.set('search', filters.search);
    goto(`?${params.toString()}`, { replaceState: true, invalidateAll: true });
  }

  // Stats summary
  const totalByType = $derived(data.stats?.totalByType || {});
  const totalByStatus = $derived(data.stats?.totalByStatus || {});

  const columns = [
    {
      key: 'title',
      label: 'Title',
      sortable: true,
      // esc() on every record value: renderHtml output reaches {@html} unescaped.
      renderHtml: (item: any) => {
        const title = esc(item.title) || '(untitled)';
        const summary = item.summary ? `<div class="text-sm text-base-content/50 truncate max-w-xs">${esc(item.summary)}</div>` : '';
        return `<div><div class="font-semibold">${title}</div>${summary}</div>`;
      }
    },
    {
      key: 'type',
      label: 'Type',
      sortable: true,
      renderHtml: (item: any) =>
        `<span class="badge badge-outline badge-sm">${esc(item.type)}</span>`
    },
    {
      key: 'status',
      label: 'Status',
      renderHtml: (item: any) => {
        const colors: Record<string, string> = { published: 'badge-success', draft: 'badge-ghost', archived: 'badge-neutral' };
        // The class is bound to a local first so that EVERY `${}` holding a record value
        // is an esc() call — which is what makes the invariant check a simple rule rather
        // than a judgement about which lookups happen to be safe.
        const tone = colors[item.status] || 'badge-ghost';
        return `<span class="badge badge-sm ${tone}">${esc(item.status)}</span>`;
      }
    },
    {
      key: 'updatedAt',
      label: 'Updated',
      sortable: true,
      render: (item: any) => {
        try { return new Date(item.updatedAt).toLocaleDateString(); }
        catch { return '—'; }
      }
    }
  ];
</script>

<PageHeader
  title="Content Management"
  subtitle="Browse and manage all content across entity types"
  breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Content' }]}
/>

<!-- Stats summary -->
<div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
  {#each Object.entries(totalByType) as [type, count]}
    <Card compact>
      <div class="text-sm text-base-content/60">{type}</div>
      <div class="text-2xl font-bold">{count}</div>
    </Card>
  {/each}
</div>

<!-- Filters -->
<div class="flex items-center gap-3 mb-4 flex-wrap">
  <select
    bind:value={filters.type}
    onchange={applyFilters}
    class="select select-bordered select-sm"
  >
    <option value="">All Types</option>
    {#each typeOptions as opt}
      <option value={opt.value}>{opt.label}</option>
    {/each}
  </select>

  <select
    bind:value={filters.status}
    onchange={applyFilters}
    class="select select-bordered select-sm"
  >
    <option value="">All Statuses</option>
    {#each statusOptions as opt}
      <option value={opt.value}>{opt.label}</option>
    {/each}
  </select>
</div>

<DataTable
  {items}
  {columns}
  searchable
  searchValue={filters.search}
  totalCount={data.totalCount}
  nextCursor={data.nextCursor}
  emptyMessage="No content matches your filters."
/>

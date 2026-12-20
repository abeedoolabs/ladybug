<!--
  Organisations — the tenancy boundary.

  Columns come from the blueprint, scored by the same pickListColumns() the entity CRUD
  pages use, so the two never disagree about which fields matter. Nothing is hardcoded:
  another app's columns would be empty ones here.
-->
<script lang="ts">
  import { DataTable, PageHeader, Icon } from '@abeedoo/radish-components';

  let { data }: { data: any } = $props();   // narrow to PageData when you customise this page

  const items = $derived(data.items ?? []);

  const columns = [
    {"key":"name","label":"Name","sortable":true},
    {"key":"slug","label":"Slug","sortable":true},
    {"key":"active","label":"Active","sortable":true}
  ];

  const actions = [
    {
      label: 'Edit',
      icon: 'edit',
      variant: 'ghost',
      onClick: (row: any) => (window.location.href = `/admin/data/orgs/${row.id}/edit`)
    },
    {
      label: 'View',
      icon: 'eye',
      variant: 'ghost',
      onClick: (row: any) => (window.location.href = `/admin/data/orgs/${row.id}`)
    }
  ];
</script>

<PageHeader
  title="Organisations"
  subtitle="A walled-off organisation"
  breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Organisations' }]}
>
  {#snippet actions()}
    <a href="/admin/data/orgs/create" class="btn btn-primary btn-sm gap-1">
      <Icon name="plus" size={16} /> Add Organisation
    </a>
  {/snippet}
</PageHeader>

<DataTable
  {items}
  {columns}
  {actions}
  totalCount={data.total ?? items.length}
  searchable
  emptyMessage="No organisations yet." />

<!--
  Shown rather than silently omitted: an admin looking for member counts should learn why
  they are absent and how to get them, instead of concluding the panel cannot do it.
-->
<p class="text-xs opacity-50 mt-3">
  Member counts are unavailable because <code>orgIds</code> is not a declared
  filter on User. Add it to that entity's <code>filters</code> in the blueprint and
  regenerate.
</p>

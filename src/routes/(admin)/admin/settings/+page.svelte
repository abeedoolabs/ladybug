<script lang="ts">
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import { Modal, ConfirmDialog, DataTable, PageHeader, Card, FormField, Icon, toast } from '@abeedoo/radish-components';
  import AdminPanelGrid from '$lib/components/admin/AdminPanelGrid.svelte';
  // The app's own settings blocks. Seeded empty in src/lib/admin-config.ts, which is
  // never overwritten, so these survive every regeneration of this page.
  import { settingsSections } from '$lib/admin-config.resolved';

  let { data }: { data: any } = $props();   // narrow to PageData when you customise this page

  let settings = $derived(data.settings || []);
  let showCreateModal = $state(false);
  let editingSetting = $state<any>(null);
  let showEditModal = $state(false);
  let deletingSetting = $state<any>(null);
  let showDeleteConfirm = $state(false);

  function openEdit(setting: any) {
    editingSetting = { ...setting };
    showEditModal = true;
  }

  function openDelete(setting: any) {
    deletingSetting = setting;
    showDeleteConfirm = true;
  }

  function handleFormSubmit() {
    return async ({ result }: any) => {
      if (result.type === 'success') {
        toast.success('Setting saved');
        showCreateModal = false;
        showEditModal = false;
        editingSetting = null;
        await invalidateAll();
      } else if (result.type === 'failure') {
        toast.error(result.data?.error || 'Operation failed');
      }
    };
  }

  let deleteForm: HTMLFormElement;
  function handleDeleteConfirm() {
    deleteForm?.requestSubmit();
  }

  function handleDeleteSubmit() {
    return async ({ result }: any) => {
      if (result.type === 'success') {
        toast.success('Setting deleted');
        showDeleteConfirm = false;
        deletingSetting = null;
        await invalidateAll();
      } else if (result.type === 'failure') {
        toast.error(result.data?.error || 'Failed to delete');
      }
    };
  }

  const columns = [
    { key: 'key', label: 'Key', sortable: true, className: 'font-mono text-sm' },
    { key: 'value', label: 'Value', className: 'font-mono text-sm max-w-xs truncate' },
    { key: 'description', label: 'Description', render: (s: any) => s.description || '—', className: 'text-sm text-base-content/60' }
  ];

  const actions = [
    { label: 'Edit', icon: 'edit', onClick: openEdit, variant: 'ghost' },
    { label: 'Delete', icon: 'trash', onClick: openDelete, variant: 'ghost' }
  ];
</script>

<PageHeader
  title="Settings"
  subtitle="Application configuration and feature flags"
  breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Settings' }]}
>
  {#snippet actions()}
    <button class="btn btn-primary btn-sm" onclick={() => showCreateModal = true}>
      <Icon name="plus" size={16} /> New Setting
    </button>
  {/snippet}
</PageHeader>

<!--
  The two builtin control planes used to be rendered here as cards, with their live status.
  They are on /admin/integrations now — the page whose whole subject they are, and which
  generated EMPTY while these sat under Settings where nothing announced them.

  The forms themselves stay at /admin/settings/{ldap,email}: the cards link to them and
  apps deep-link them, so moving the ROUTES would break those links to fix a discovery
  problem the card already fixes.
-->
<div class="alert alert-info mb-6">
  <Icon name="link" size={18} />
  <span class="text-sm">
    Directory authentication and outbound mail are configured under
    <a href="/admin/integrations" class="link font-medium">Integrations</a>.
  </span>
</div>

<div class="space-y-6">
  <!-- Settings DataTable -->
  <DataTable
    items={settings}
    {columns}
    {actions}
    totalCount={settings.length}
    searchable
    emptyMessage="No settings configured."
  />
</div>

<!-- Create setting modal -->
<Modal bind:open={showCreateModal} title="Create Setting">
  <form method="POST" action="?/setSetting" use:enhance={handleFormSubmit} class="space-y-4">
    <FormField name="key" label="Key" required placeholder="app.feature.flag" />
    <FormField name="value" label="Value" required />
    <FormField name="description" label="Description" type="textarea" rows={2} />
    <div class="modal-action">
      <button type="button" class="btn btn-ghost" onclick={() => showCreateModal = false}>Cancel</button>
      <button type="submit" class="btn btn-primary">Save</button>
    </div>
  </form>
</Modal>

<!-- Edit setting modal -->
<Modal bind:open={showEditModal} title="Edit Setting" onclose={() => { showEditModal = false; editingSetting = null; }}>
  {#if editingSetting}
    <form method="POST" action="?/setSetting" use:enhance={handleFormSubmit} class="space-y-4">
      <FormField name="key" label="Key" value={editingSetting.key} readonly />
      <FormField name="value" label="Value" value={editingSetting.value} />
      <FormField name="description" label="Description" type="textarea" value={editingSetting.description || ''} rows={2} />
      <div class="modal-action">
        <button type="button" class="btn btn-ghost" onclick={() => { showEditModal = false; editingSetting = null; }}>Cancel</button>
        <button type="submit" class="btn btn-primary">Save</button>
      </div>
    </form>
  {/if}
</Modal>

<!-- Delete confirmation -->
<ConfirmDialog
  bind:open={showDeleteConfirm}
  title="Delete Setting"
  message="Are you sure you want to delete '{deletingSetting?.key}'?"
  confirmLabel="Delete"
  confirmVariant="error"
  onConfirm={handleDeleteConfirm}
  onCancel={() => { showDeleteConfirm = false; deletingSetting = null; }}
/>

<!--
  Application-defined settings blocks, rendered after the generated key/value editor.
  Add them to `settingsSections` in src/lib/admin-config.ts — grouping related
  configuration into sections beats adding a sidebar entry per knob.
-->
{#if settingsSections.length}
  <div class="mt-10">
    <AdminPanelGrid sections={settingsSections} />
  </div>
{/if}

<form bind:this={deleteForm} method="POST" action="?/deleteSetting" use:enhance={handleDeleteSubmit} class="hidden">
  <input type="hidden" name="id" value={deletingSetting?.id || ''} />
</form>

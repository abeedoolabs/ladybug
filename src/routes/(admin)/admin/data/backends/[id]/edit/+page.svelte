<script lang="ts">
  import { goto } from '$app/navigation';
  import { enhance } from '$app/forms';
  import { PageHeader, AutoForm } from '@abeedoo/radish-components';

  let { data, form: actionResult } = $props();

  const fields = [
      { name: 'orgId', label: 'Organisation', type: 'objectId', required: true, placeholder: 'Enter Org ID' },
      { name: 'projectId', label: 'Project', type: 'objectId', required: true, placeholder: 'Enter Project ID' },
      { name: 'provider', label: 'Provider', type: 'enum', required: true, options: [{ value: 'gitlab', label: 'GitLab' }, { value: 'github', label: 'GitHub' }] },
      { name: 'baseUrl', label: 'Base URL', type: 'url', required: true },
      { name: 'trackerProject', label: 'Tracker project (ID, path or owner/repo)', type: 'string', required: true },
      { name: 'token', label: 'Access token', type: 'password', required: true, hidden: true },
      { name: 'defaultLabels', label: 'Default labels', type: 'textarea' },
      { name: 'active', label: 'Active', type: 'boolean' }
  ];

  // Pre-populate from loaded item, override with action result values on error
  let values = $state({ ...data.item, ...(actionResult?.values || {}) });
  let loading = $state(false);
  let errors = $state({});

  function handleSubmit(formValues: any) {
    // Values are bound — the form action handles the actual submit
  }
</script>

<PageHeader
  title="Edit Backend"
  subtitle={data.item.id}
  breadcrumbs={[
    { label: 'Admin', href: '/admin' },
    { label: 'Backends', href: '/admin/data/backends' },
    { label: 'Detail', href: '/admin/data/backends/' + data.item.id },
    { label: 'Edit' }
  ]}
/>

<div class="card bg-base-100 shadow-sm mt-6">
  <div class="card-body max-w-2xl">
    {#if actionResult?.error}
      <div class="alert alert-error mb-4">
        <span>{actionResult.error}</span>
      </div>
    {/if}

    <form method="POST" use:enhance={() => {
      loading = true;
      return async ({ update }) => {
        loading = false;
        await update();
      };
    }}>
      <AutoForm
        {fields}
        bind:values
        {errors}
        columns={1}
        submitLabel="Save Changes"
        showCancel={true}
        {loading}
        oncancel={() => goto('/admin/data/backends/' + data.item.id)}
        onsubmit={handleSubmit}
      />
      <!-- Hidden inputs to pass AutoForm values to the form action -->
      {#each Object.entries(values) as [key, val]}
        <input type="hidden" name={key} value={typeof val === 'object' ? JSON.stringify(val) : val ?? ''} />
      {/each}
    </form>
  </div>
</div>

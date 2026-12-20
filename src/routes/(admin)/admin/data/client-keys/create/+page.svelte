<script lang="ts">
  import { goto } from '$app/navigation';
  import { enhance } from '$app/forms';
  import { PageHeader, AutoForm } from '@abeedoo/radish-components';

  let { form: actionResult } = $props();

  const fields = [
      { name: 'orgId', label: 'Organisation', type: 'objectId', required: true, placeholder: 'Enter Org ID' },
      { name: 'projectId', label: 'Project', type: 'objectId', required: true, placeholder: 'Enter Project ID' },
      { name: 'name', label: 'Name', type: 'string', required: true },
      { name: 'kind', label: 'Kind', type: 'enum', required: true, options: [{ value: 'web', label: 'Web' }, { value: 'app', label: 'App' }, { value: 'agent', label: 'Agent' }, { value: 'cli', label: 'CLI' }] },
      { name: 'key', label: 'Key', type: 'password', required: true },
      { name: 'labels', label: 'Labels', type: 'textarea' },
      { name: 'titlePrefix', label: 'Title prefix', type: 'string' },
      { name: 'allowedOrigins', label: 'Allowed origins (web)', type: 'textarea' },
      { name: 'ratePerHour', label: 'Rate per hour', type: 'int', default: 30 },
      { name: 'active', label: 'Active', type: 'boolean' },
      { name: 'expiresAt', label: 'Expires', type: 'isoDate' }
  ];

  let values = $state(actionResult?.values || {});
  let loading = $state(false);
  let errors = $state({});

  function handleSubmit(formValues: any) {
    // Values are bound — the form action handles the actual submit
  }
</script>

<PageHeader
  title="Create Client key"
  breadcrumbs={[
    { label: 'Admin', href: '/admin' },
    { label: 'Client-keys', href: '/admin/data/client-keys' },
    { label: 'Create' }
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
        submitLabel="Create Client key"
        showCancel={true}
        {loading}
        oncancel={() => goto('/admin/data/client-keys')}
        onsubmit={handleSubmit}
      />
      <!-- Hidden inputs to pass AutoForm values to the form action -->
      {#each Object.entries(values) as [key, val]}
        <input type="hidden" name={key} value={typeof val === 'object' ? JSON.stringify(val) : val ?? ''} />
      {/each}
    </form>
  </div>
</div>

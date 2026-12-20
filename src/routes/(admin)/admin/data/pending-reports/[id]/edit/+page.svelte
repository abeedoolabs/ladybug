<script lang="ts">
  import { goto } from '$app/navigation';
  import { enhance } from '$app/forms';
  import { PageHeader, AutoForm } from '@abeedoo/radish-components';

  let { data, form: actionResult } = $props();

  const fields = [
      { name: 'orgId', label: 'Organisation', type: 'objectId', required: true, placeholder: 'Enter Org ID' },
      { name: 'deliveryId', label: 'Delivery', type: 'objectId', required: true, placeholder: 'Enter Delivery ID' },
      { name: 'payload', label: 'Payload', type: 'password', required: true, hidden: true },
      { name: 'expiresAt', label: 'Expires at', type: 'isoDate', required: true },
      { name: 'nextAttemptAt', label: 'Next attempt', type: 'isoDate', required: true }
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
  title="Edit Pending report"
  subtitle={data.item.id}
  breadcrumbs={[
    { label: 'Admin', href: '/admin' },
    { label: 'Pending-reports', href: '/admin/data/pending-reports' },
    { label: 'Detail', href: '/admin/data/pending-reports/' + data.item.id },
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
        oncancel={() => goto('/admin/data/pending-reports/' + data.item.id)}
        onsubmit={handleSubmit}
      />
      <!-- Hidden inputs to pass AutoForm values to the form action -->
      {#each Object.entries(values) as [key, val]}
        <input type="hidden" name={key} value={typeof val === 'object' ? JSON.stringify(val) : val ?? ''} />
      {/each}
    </form>
  </div>
</div>

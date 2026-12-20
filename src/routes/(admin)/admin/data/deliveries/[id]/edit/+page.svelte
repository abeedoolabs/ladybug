<script lang="ts">
  import { goto } from '$app/navigation';
  import { enhance } from '$app/forms';
  import { PageHeader, AutoForm } from '@abeedoo/radish-components';

  let { data, form: actionResult } = $props();

  const fields = [
      { name: 'orgId', label: 'Organisation', type: 'objectId', required: true, placeholder: 'Enter Org ID' },
      { name: 'projectId', label: 'Project', type: 'objectId', required: true, placeholder: 'Enter Project ID' },
      { name: 'clientKeyId', label: 'Client key', type: 'objectId', required: true, placeholder: 'Enter ClientKey ID' },
      { name: 'receivedAt', label: 'Received at', type: 'isoDate', required: true },
      { name: 'reporterType', label: 'Reporter type', type: 'enum', options: [{ value: 'human', label: 'human' }, { value: 'agent', label: 'agent' }], default: "human" },
      { name: 'reporterAgent', label: 'Agent', type: 'string' },
      { name: 'kind', label: 'Kind', type: 'enum', required: true, options: [{ value: 'bug', label: 'bug' }, { value: 'ui', label: 'ui' }, { value: 'feedback', label: 'feedback' }, { value: 'idea', label: 'idea' }] },
      { name: 'area', label: 'Area', type: 'string' },
      { name: 'severity', label: 'Severity', type: 'enum', options: [{ value: 'low', label: 'low' }, { value: 'medium', label: 'medium' }, { value: 'high', label: 'high' }, { value: 'critical', label: 'critical' }] },
      { name: 'title', label: 'Title', type: 'string' },
      { name: 'dedupeKeyHash', label: 'Duplicate key (hashed)', type: 'string' },
      { name: 'status', label: 'Status', type: 'enum', options: [{ value: 'pending', label: 'pending' }, { value: 'delivered', label: 'delivered' }, { value: 'failed', label: 'failed' }, { value: 'duplicate', label: 'duplicate' }], default: "pending" },
      { name: 'duplicateOfId', label: 'Duplicate of', type: 'objectId', placeholder: 'Enter Delivery ID' },
      { name: 'issueRef', label: 'Issue ref', type: 'string' },
      { name: 'issueUrl', label: 'Issue URL', type: 'url' },
      { name: 'postedTo', label: 'Posted in full to (channel names)', type: 'textarea' },
      { name: 'attempts', label: 'Attempts', type: 'int', default: 0 },
      { name: 'error', label: 'Error', type: 'string' }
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
  title="Edit Delivery"
  subtitle={data.item.id}
  breadcrumbs={[
    { label: 'Admin', href: '/admin' },
    { label: 'Deliveries', href: '/admin/data/deliveries' },
    { label: 'Detail', href: '/admin/data/deliveries/' + data.item.id },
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
        oncancel={() => goto('/admin/data/deliveries/' + data.item.id)}
        onsubmit={handleSubmit}
      />
      <!-- Hidden inputs to pass AutoForm values to the form action -->
      {#each Object.entries(values) as [key, val]}
        <input type="hidden" name={key} value={typeof val === 'object' ? JSON.stringify(val) : val ?? ''} />
      {/each}
    </form>
  </div>
</div>

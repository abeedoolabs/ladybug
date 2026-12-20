<script lang="ts">
  import { goto } from '$app/navigation';
  import { enhance } from '$app/forms';
  import { PageHeader, AutoForm } from '@abeedoo/radish-components';

  let { data, form: actionResult } = $props();

  const fields = [
      { name: 'orgId', label: 'Organisation', type: 'objectId', required: true, placeholder: 'Enter Org ID' },
      { name: 'projectId', label: 'Project', type: 'objectId', required: true, placeholder: 'Enter Project ID' },
      { name: 'position', label: 'Order', type: 'int', default: 0 },
      { name: 'matchKind', label: 'Match kind', type: 'enum', options: [{ value: 'bug', label: 'bug' }, { value: 'ui', label: 'ui' }, { value: 'feedback', label: 'feedback' }, { value: 'idea', label: 'idea' }] },
      { name: 'matchArea', label: 'Match area', type: 'string' },
      { name: 'matchSeverity', label: 'Match severity', type: 'enum', options: [{ value: 'low', label: 'low' }, { value: 'medium', label: 'medium' }, { value: 'high', label: 'high' }, { value: 'critical', label: 'critical' }] },
      { name: 'matchReporterType', label: 'Match reporter type', type: 'enum', options: [{ value: 'human', label: 'human' }, { value: 'agent', label: 'agent' }] },
      { name: 'addLabels', label: 'Add labels', type: 'textarea' },
      { name: 'assignee', label: 'Assignee', type: 'string' },
      { name: 'titlePrefix', label: 'Title prefix', type: 'string' },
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
  title="Edit Routing rule"
  subtitle={data.item.id}
  breadcrumbs={[
    { label: 'Admin', href: '/admin' },
    { label: 'Routing-rules', href: '/admin/data/routing-rules' },
    { label: 'Detail', href: '/admin/data/routing-rules/' + data.item.id },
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
        oncancel={() => goto('/admin/data/routing-rules/' + data.item.id)}
        onsubmit={handleSubmit}
      />
      <!-- Hidden inputs to pass AutoForm values to the form action -->
      {#each Object.entries(values) as [key, val]}
        <input type="hidden" name={key} value={typeof val === 'object' ? JSON.stringify(val) : val ?? ''} />
      {/each}
    </form>
  </div>
</div>

<script lang="ts">
  import { goto } from '$app/navigation';
  import { enhance } from '$app/forms';
  import { PageHeader, AutoForm } from '@abeedoo/radish-components';

  let { form: actionResult } = $props();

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

  let values = $state(actionResult?.values || {});
  let loading = $state(false);
  let errors = $state({});

  function handleSubmit(formValues: any) {
    // Values are bound — the form action handles the actual submit
  }
</script>

<PageHeader
  title="Create Routing rule"
  breadcrumbs={[
    { label: 'Admin', href: '/admin' },
    { label: 'Routing-rules', href: '/admin/data/routing-rules' },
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
        submitLabel="Create Routing rule"
        showCancel={true}
        {loading}
        oncancel={() => goto('/admin/data/routing-rules')}
        onsubmit={handleSubmit}
      />
      <!-- Hidden inputs to pass AutoForm values to the form action -->
      {#each Object.entries(values) as [key, val]}
        <input type="hidden" name={key} value={typeof val === 'object' ? JSON.stringify(val) : val ?? ''} />
      {/each}
    </form>
  </div>
</div>

<script lang="ts">
  import { goto } from '$app/navigation';
  import { enhance } from '$app/forms';
  import { PageHeader, Icon, ConfirmDialog } from '@abeedoo/radish-components';

  let { data, form: actionResult } = $props();
  let showDestroy = $state(false);

</script>

<PageHeader
  title="Routing rule Detail"
  subtitle={data.item.id}
  breadcrumbs={[
    { label: 'Admin', href: '/admin' },
    { label: 'Routing-rules', href: '/admin/data/routing-rules' },
    { label: 'Detail' }
  ]}
>
  {#snippet actions()}
    <a href="/admin/data/routing-rules/{data.item.id}/edit" class="btn btn-primary btn-sm">
      <Icon name="edit" class="w-4 h-4" />
      Edit
    </a>
    <button class="btn btn-error btn-sm btn-outline" onclick={() => showDestroy = true}>
      <Icon name="trash" class="w-4 h-4" />
      Delete
    </button>
  {/snippet}
</PageHeader>

{#if actionResult?.error}
  <div class="alert alert-error mt-4">
    <span>{actionResult.error}</span>
  </div>
{/if}

<div class="card bg-base-100 shadow-sm mt-6">
  <div class="card-body">
    <table class="table">
      <tbody>
        <tr>
          <td class="font-medium w-48">ID</td>
          <td class="font-mono text-sm">{data.item.id}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Organisation</td>
          <td>{#if data.item.orgId}<a href="/admin/data/orgs/{data.item.orgId}" class="link link-primary font-mono text-sm">{data.item.orgId}</a>{:else}—{/if}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Project</td>
          <td>{#if data.item.projectId}<a href="/admin/data/projects/{data.item.projectId}" class="link link-primary font-mono text-sm">{data.item.projectId}</a>{:else}—{/if}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Order</td>
          <td>{data.item.position ?? '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Match kind</td>
          <td>{data.item.matchKind || '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Match area</td>
          <td>{data.item.matchArea ?? '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Match severity</td>
          <td>{data.item.matchSeverity || '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Match reporter type</td>
          <td>{data.item.matchReporterType || '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Add labels</td>
          <td><pre class="text-xs bg-base-200 p-2 rounded overflow-auto max-h-40">{JSON.stringify(data.item.addLabels, null, 2)}</pre></td>
        </tr>
        <tr>
          <td class="font-medium w-48">Assignee</td>
          <td>{data.item.assignee ?? '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Title prefix</td>
          <td>{data.item.titlePrefix ?? '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Active</td>
          <td>{data.item.active ? 'Yes' : 'No'}</td>
        </tr>
        {#if data.item.createdAt}
        <tr>
          <td class="font-medium w-48">Created</td>
          <td>{new Date(data.item.createdAt).toLocaleString()}</td>
        </tr>
        {/if}
        {#if data.item.updatedAt}
        <tr>
          <td class="font-medium w-48">Updated</td>
          <td>{new Date(data.item.updatedAt).toLocaleString()}</td>
        </tr>
        {/if}
      </tbody>
    </table>
  </div>
</div>

<ConfirmDialog
  bind:open={showDestroy}
  title="Delete Routing rule"
  message="Delete this routing rule? This cannot be undone."
  confirmLabel="Delete"
  confirmVariant="error"
  onCancel={() => (showDestroy = false)}
  onConfirm={() => {
    const form = document.getElementById('destroy-form') as HTMLFormElement | null;
    form?.requestSubmit();
  }}
/>

<form id="destroy-form" method="POST" action="?/destroy" use:enhance class="hidden"></form>

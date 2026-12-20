<script lang="ts">
  import { goto } from '$app/navigation';
  import { enhance } from '$app/forms';
  import { PageHeader, Icon, ConfirmDialog } from '@abeedoo/radish-components';

  let { data, form: actionResult } = $props();
  let showDestroy = $state(false);

</script>

<PageHeader
  title="Client key Detail"
  subtitle={data.item.id}
  breadcrumbs={[
    { label: 'Admin', href: '/admin' },
    { label: 'Client-keys', href: '/admin/data/client-keys' },
    { label: 'Detail' }
  ]}
>
  {#snippet actions()}
    <a href="/admin/data/client-keys/{data.item.id}/edit" class="btn btn-primary btn-sm">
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
          <td class="font-medium w-48">Name</td>
          <td>{data.item.name ?? '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Kind</td>
          <td>{data.item.kind || '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Labels</td>
          <td><pre class="text-xs bg-base-200 p-2 rounded overflow-auto max-h-40">{JSON.stringify(data.item.labels, null, 2)}</pre></td>
        </tr>
        <tr>
          <td class="font-medium w-48">Title prefix</td>
          <td>{data.item.titlePrefix ?? '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Allowed origins (web)</td>
          <td><pre class="text-xs bg-base-200 p-2 rounded overflow-auto max-h-40">{JSON.stringify(data.item.allowedOrigins, null, 2)}</pre></td>
        </tr>
        <tr>
          <td class="font-medium w-48">Rate per hour</td>
          <td>{data.item.ratePerHour ?? '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Active</td>
          <td>{data.item.active ? 'Yes' : 'No'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Last used</td>
          <td>{data.item.lastUsedAt ? new Date(data.item.lastUsedAt).toLocaleString() : '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Expires</td>
          <td>{data.item.expiresAt ? new Date(data.item.expiresAt).toLocaleString() : '—'}</td>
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
  title="Delete Client key"
  message="Delete this client key? This cannot be undone."
  confirmLabel="Delete"
  confirmVariant="error"
  onCancel={() => (showDestroy = false)}
  onConfirm={() => {
    const form = document.getElementById('destroy-form') as HTMLFormElement | null;
    form?.requestSubmit();
  }}
/>

<form id="destroy-form" method="POST" action="?/destroy" use:enhance class="hidden"></form>

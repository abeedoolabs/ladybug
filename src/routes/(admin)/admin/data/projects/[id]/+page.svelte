<script lang="ts">
  import { goto } from '$app/navigation';
  import { enhance } from '$app/forms';
  import { PageHeader, Icon, ConfirmDialog } from '@abeedoo/radish-components';

  let { data, form: actionResult } = $props();
  let showDestroy = $state(false);

</script>

<PageHeader
  title="Project Detail"
  subtitle={data.item.id}
  breadcrumbs={[
    { label: 'Admin', href: '/admin' },
    { label: 'Projects', href: '/admin/data/projects' },
    { label: 'Detail' }
  ]}
>
  {#snippet actions()}
    <a href="/admin/data/projects/{data.item.id}/edit" class="btn btn-primary btn-sm">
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
          <td class="font-medium w-48">Name</td>
          <td>{data.item.name ?? '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Slug</td>
          <td>{data.item.slug ?? '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Description</td>
          <td>{data.item.description ?? '—'}</td>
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
  title="Delete Project"
  message="Delete this project? This cannot be undone."
  confirmLabel="Delete"
  confirmVariant="error"
  onCancel={() => (showDestroy = false)}
  onConfirm={() => {
    const form = document.getElementById('destroy-form') as HTMLFormElement | null;
    form?.requestSubmit();
  }}
/>

<form id="destroy-form" method="POST" action="?/destroy" use:enhance class="hidden"></form>

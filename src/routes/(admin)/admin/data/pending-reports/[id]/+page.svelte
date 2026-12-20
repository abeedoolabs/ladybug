<script lang="ts">
  import { goto } from '$app/navigation';
  import { enhance } from '$app/forms';
  import { PageHeader, Icon, ConfirmDialog } from '@abeedoo/radish-components';

  let { data, form: actionResult } = $props();
  let showDestroy = $state(false);

</script>

<PageHeader
  title="Pending report Detail"
  subtitle={data.item.id}
  breadcrumbs={[
    { label: 'Admin', href: '/admin' },
    { label: 'Pending-reports', href: '/admin/data/pending-reports' },
    { label: 'Detail' }
  ]}
>
  {#snippet actions()}
    <a href="/admin/data/pending-reports/{data.item.id}/edit" class="btn btn-primary btn-sm">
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
          <td class="font-medium w-48">Delivery</td>
          <td>{#if data.item.deliveryId}<a href="/admin/data/deliverys/{data.item.deliveryId}" class="link link-primary font-mono text-sm">{data.item.deliveryId}</a>{:else}—{/if}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Expires at</td>
          <td>{data.item.expiresAt ? new Date(data.item.expiresAt).toLocaleString() : '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Next attempt</td>
          <td>{data.item.nextAttemptAt ? new Date(data.item.nextAttemptAt).toLocaleString() : '—'}</td>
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
  title="Delete Pending report"
  message="Delete this pending report? This cannot be undone."
  confirmLabel="Delete"
  confirmVariant="error"
  onCancel={() => (showDestroy = false)}
  onConfirm={() => {
    const form = document.getElementById('destroy-form') as HTMLFormElement | null;
    form?.requestSubmit();
  }}
/>

<form id="destroy-form" method="POST" action="?/destroy" use:enhance class="hidden"></form>

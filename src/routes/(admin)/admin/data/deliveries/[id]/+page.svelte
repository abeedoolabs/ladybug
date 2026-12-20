<script lang="ts">
  import { goto } from '$app/navigation';
  import { enhance } from '$app/forms';
  import { PageHeader, Icon, ConfirmDialog } from '@abeedoo/radish-components';

  let { data, form: actionResult } = $props();
  let showDestroy = $state(false);

</script>

<PageHeader
  title="Delivery Detail"
  subtitle={data.item.id}
  breadcrumbs={[
    { label: 'Admin', href: '/admin' },
    { label: 'Deliveries', href: '/admin/data/deliveries' },
    { label: 'Detail' }
  ]}
>
  {#snippet actions()}
    <a href="/admin/data/deliveries/{data.item.id}/edit" class="btn btn-primary btn-sm">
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
          <td class="font-medium w-48">Client key</td>
          <td>{#if data.item.clientKeyId}<a href="/admin/data/clientkeys/{data.item.clientKeyId}" class="link link-primary font-mono text-sm">{data.item.clientKeyId}</a>{:else}—{/if}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Received at</td>
          <td>{data.item.receivedAt ? new Date(data.item.receivedAt).toLocaleString() : '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Reporter type</td>
          <td>{data.item.reporterType || '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Agent</td>
          <td>{data.item.reporterAgent ?? '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Kind</td>
          <td>{data.item.kind || '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Area</td>
          <td>{data.item.area ?? '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Severity</td>
          <td>{data.item.severity || '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Title</td>
          <td>{data.item.title ?? '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Duplicate key (hashed)</td>
          <td>{data.item.dedupeKeyHash ?? '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Status</td>
          <td>{data.item.status || '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Duplicate of</td>
          <td>{#if data.item.duplicateOfId}<a href="/admin/data/deliverys/{data.item.duplicateOfId}" class="link link-primary font-mono text-sm">{data.item.duplicateOfId}</a>{:else}—{/if}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Issue ref</td>
          <td>{data.item.issueRef ?? '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Issue URL</td>
          <td>{#if data.item.issueUrl}<a href={data.item.issueUrl} target="_blank" class="link link-primary">{data.item.issueUrl}</a>{:else}—{/if}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Posted in full to (channel names)</td>
          <td><pre class="text-xs bg-base-200 p-2 rounded overflow-auto max-h-40">{JSON.stringify(data.item.postedTo, null, 2)}</pre></td>
        </tr>
        <tr>
          <td class="font-medium w-48">Attempts</td>
          <td>{data.item.attempts ?? '—'}</td>
        </tr>
        <tr>
          <td class="font-medium w-48">Error</td>
          <td>{data.item.error ?? '—'}</td>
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
  title="Delete Delivery"
  message="Delete this delivery? This cannot be undone."
  confirmLabel="Delete"
  confirmVariant="error"
  onCancel={() => (showDestroy = false)}
  onConfirm={() => {
    const form = document.getElementById('destroy-form') as HTMLFormElement | null;
    form?.requestSubmit();
  }}
/>

<form id="destroy-form" method="POST" action="?/destroy" use:enhance class="hidden"></form>

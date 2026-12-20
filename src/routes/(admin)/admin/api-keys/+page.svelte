<script lang="ts">
  import { enhance } from '$app/forms';
  import { Icon, PageHeader, Modal } from '@abeedoo/radish-components';

  let { data, form } = $props();

  let showCreate = $state(false);
  let revokeId = $state('');

  // Shown once, after creation, and never retrievable again — only the hash is stored.
  const newToken = $derived(form?.token ?? '');

  function fmt(v: unknown): string {
    if (!v) return '—';
    const d = new Date(String(v));
    if (Number.isNaN(d.getTime())) return String(v);
    // UTC, and said so. toLocaleString() with no zone renders the container's time on the
    // server and the viewer's in the browser — a hydration mismatch on a page whose job
    // is to be precise about what is active.
    return d.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';
  }

  const tenantLabel = (k: any) =>
    k.allTenants ? 'All organisations'
      : k.tenantId ? (data.tenants.find((t: any) => t.id === k.tenantId)?.label ?? k.tenantId)
      : 'Holder’s organisations';
</script>

<PageHeader
  title="API keys"
  subtitle="Programmatic access. Only the hash is stored, so a token is shown once and never again."
  breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'API keys' }]}
>
  {#snippet actions()}
    <button class="btn btn-primary btn-sm gap-2" onclick={() => (showCreate = true)}>
      <Icon name="plus" size={16} /> New key
    </button>
  {/snippet}
</PageHeader>

{#if newToken}
  <!-- Deliberately loud and deliberately not dismissible by navigation: leaving this page
       loses the token permanently. -->
  <div class="alert alert-success mb-4 flex-col items-start gap-2">
    <div class="font-semibold">Key created — copy it now</div>
    <div class="text-sm opacity-80">This is the only time it is shown. Only a hash is stored.</div>
    <code class="font-mono text-xs break-all bg-base-100 rounded p-2 w-full">{newToken}</code>
  </div>
{/if}

{#if form?.error}
  <div class="alert alert-error mb-4">{form.error}</div>
{/if}
{#if data.error}
  <div class="alert alert-warning mb-4">{data.error}</div>
{/if}

<div class="card bg-base-100 border border-base-300">
  <div class="card-body p-0">
    {#if data.items.length === 0}
      <p class="p-6 text-sm opacity-60">No API keys yet.</p>
    {:else}
      <div class="overflow-x-auto">
        <table class="table table-sm">
          <thead>
            <tr>
              <th>Name</th>
              <th>Key</th>
              <th>Organisation</th>
              <th>Scopes</th>
              <th>Last used</th>
              <th>Expires</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {#each data.items as k (k.id)}
              <tr class={k.revoked ? 'opacity-50' : ''}>
                <td>
                  {k.name}
                  {#if k.revoked}<span class="badge badge-sm badge-ghost ml-2">revoked</span>{/if}
                </td>
                <td class="font-mono text-xs">…{k.lastEight ?? '????'}</td>
                <td>
                  {#if k.allTenants}
                    <span class="badge badge-sm badge-warning whitespace-nowrap">{tenantLabel(k)}</span>
                  {:else}
                    <span class="text-xs">{tenantLabel(k)}</span>
                  {/if}
                </td>
                <td class="text-xs">{(k.scopes ?? []).join(', ') || '—'}</td>
                <td class="text-xs">{fmt(k.lastUsedAt)}</td>
                <td class="text-xs">{fmt(k.expiresAt)}</td>
                <td class="text-right">
                  {#if !k.revoked}
                    <button class="btn btn-ghost btn-xs text-error" onclick={() => (revokeId = k.id)}>
                      Revoke
                    </button>
                  {/if}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</div>

<Modal bind:open={showCreate} title="New API key">
  <form method="POST" action="?/create" use:enhance={() => { showCreate = false; }} class="space-y-4">
    <label class="form-control w-full">
      <span class="label-text">Name</span>
      <input name="name" required class="input input-bordered w-full" placeholder="CI deploy key" />
    </label>

    <label class="form-control w-full">
      <span class="label-text">Organisation</span>
      <select name="tenantScope" class="select select-bordered w-full">
        <option value="none">Follow the holder's organisations</option>
        {#each data.tenants as t}
          <option value={t.id}>{t.label}</option>
        {/each}
        {#if data.canSpan}
          <option value="all">All organisations — platform key</option>
        {/if}
      </select>
      <span class="label-text-alt opacity-60 mt-1">
        A key acts in one organisation. Choosing one means it cannot reach the others, even
        if you can.
      </span>
    </label>

    <label class="form-control w-full">
      <span class="label-text">Scopes <span class="opacity-50">(optional)</span></span>
      <input name="scopes" class="input input-bordered w-full" placeholder="read:all write:own" />
      <span class="label-text-alt opacity-60 mt-1">Narrows the key. Space or comma separated.</span>
    </label>

    <label class="form-control w-full">
      <span class="label-text">Extra permissions <span class="opacity-50">(optional)</span></span>
      <input name="permissions" class="input input-bordered w-full" placeholder="report:export" />
      <span class="label-text-alt opacity-60 mt-1">
        Added to the holder's own. You cannot grant what you do not hold.
      </span>
    </label>

    <label class="form-control w-full">
      <span class="label-text">Expires <span class="opacity-50">(optional)</span></span>
      <input type="date" name="expiresAt" class="input input-bordered w-full" />
    </label>

    <label class="form-control w-full">
      <span class="label-text">Note <span class="opacity-50">(optional)</span></span>
      <input name="note" class="input input-bordered w-full" placeholder="What is this for?" />
    </label>

    <div class="modal-action">
      <button type="button" class="btn btn-ghost" onclick={() => (showCreate = false)}>Cancel</button>
      <button type="submit" class="btn btn-primary">Create key</button>
    </div>
  </form>
</Modal>

<Modal open={!!revokeId} title="Revoke this key?">
  <p class="text-sm">
    Anything using it stops working immediately. The row is kept as the record that the key
    existed.
  </p>
  <form method="POST" action="?/revoke" use:enhance={() => { revokeId = ''; }}>
    <input type="hidden" name="id" value={revokeId} />
    <div class="modal-action">
      <button type="button" class="btn btn-ghost" onclick={() => (revokeId = '')}>Cancel</button>
      <button type="submit" class="btn btn-error">Revoke</button>
    </div>
  </form>
</Modal>

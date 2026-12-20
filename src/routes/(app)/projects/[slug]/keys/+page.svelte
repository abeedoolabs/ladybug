<script lang="ts">
  import { enhance } from '$app/forms';
  import { Icon } from '@abeedoo/radish-components';
  import KeyFields from '$lib/components/KeyFields.svelte';
  import ConfirmForm from '$lib/components/ConfirmForm.svelte';
  import { KEY_KINDS, ago, dateTime } from '$lib/portal';

  let { data, form } = $props();

  let createOpen = $state(false);
  let editingId = $state<string | null>(null);
  let saving = $state(false);
  let copied = $state(false);

  // Reopen the form that failed, with what was typed.
  $effect(() => {
    if (form?.create) createOpen = true;
    if (form?.edit) editingId = form.edit.id;
  });

  const kindLabel = Object.fromEntries(KEY_KINDS.map((k) => [k.key, k.label]));

  async function copy(text: string) {
    await navigator.clipboard.writeText(text);
    copied = true;
    setTimeout(() => (copied = false), 2000);
  }

  function submitting() {
    saving = true;
    return async ({ update, result }: any) => {
      await update({ reset: false });
      saving = false;
      if (result.type === 'success') {
        createOpen = false;
        editingId = null;
      }
    };
  }
</script>

<svelte:head><title>Client keys · {data.project.name} · ladybug</title></svelte:head>

{#if form?.issued}
  <div class="card bg-base-100 border-2 border-primary mb-6">
    <div class="card-body gap-3">
      <h2 class="font-semibold flex items-center gap-2">
        <Icon name="key" size={18} />
        {form.rotatedFrom !== undefined ? 'Key rotated' : 'Key created'}: {form.issued.name}
      </h2>
      <p class="text-sm">
        Copy it now. <strong>This is the only time it is shown</strong>; Ladybug keeps only its hash.
        {#if form.rotatedFrom !== undefined}
          The old key{#if form.rotatedFrom}{' '}(<span class="font-mono">…{form.rotatedFrom}</span>){/if} is now inactive.
        {/if}
      </p>
      <div class="join w-full">
        <input class="input join-item w-full font-mono text-sm" readonly value={form.issued.plaintext} onfocus={(e) => e.currentTarget.select()} />
        <button class="btn join-item" onclick={() => copy(form!.issued!.plaintext)}>
          <Icon name={copied ? 'check' : 'copy'} size={16} /> {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  </div>
{/if}

{#if form?.error && !form?.create && !form?.edit}
  <div role="alert" class="alert alert-error mb-4 text-sm">{form.error}</div>
{/if}

<div class="flex items-end justify-between gap-4 mb-4">
  <p class="text-sm opacity-70 max-w-2xl">
    A client key lets one app, page, agent or CLI file reports into this project. Keys are
    public by nature, so each can only create reports and read their status.
  </p>
  {#if data.can.write && !createOpen}
    <button class="btn btn-primary btn-sm shrink-0" onclick={() => (createOpen = true)}>
      <Icon name="plus" size={16} /> New key
    </button>
  {/if}
</div>

{#if createOpen}
  <form method="POST" action="?/create" class="card bg-base-100 border border-base-300 mb-6" use:enhance={submitting}>
    <div class="card-body gap-3">
      <h2 class="font-semibold">New client key</h2>
      {#if form?.error && form?.create}<div role="alert" class="alert alert-error text-sm">{form.error}</div>{/if}
      <KeyFields values={form?.create ?? {}} />
      <div class="flex justify-end gap-2">
        <button type="button" class="btn btn-ghost" onclick={() => (createOpen = false)}>Cancel</button>
        <button class="btn btn-primary" disabled={saving}>
          {#if saving}<span class="loading loading-spinner loading-sm"></span>{/if}Create key
        </button>
      </div>
    </div>
  </form>
{/if}

{#if data.keys.length === 0 && !createOpen}
  <div class="card bg-base-100 border border-base-300">
    <div class="card-body items-center text-center py-10">
      <Icon name="key" size={28} class="opacity-40" />
      <p class="text-sm opacity-70">No client keys yet.</p>
    </div>
  </div>
{:else}
  <div class="card bg-base-100 border border-base-300 divide-y divide-base-300">
    {#each data.keys as k (k.id)}
      <div class="p-4" class:opacity-60={!k.active}>
        {#if editingId === k.id}
          <form method="POST" action="?/update" use:enhance={submitting} class="flex flex-col gap-3">
            <input type="hidden" name="id" value={k.id} />
            {#if form?.error && form?.edit?.id === k.id}<div role="alert" class="alert alert-error text-sm">{form.error}</div>{/if}
            <KeyFields values={form?.edit?.id === k.id ? form.edit : k} />
            <div class="flex justify-end gap-2">
              <button type="button" class="btn btn-ghost btn-sm" onclick={() => (editingId = null)}>Cancel</button>
              <button class="btn btn-primary btn-sm" disabled={saving}>Save</button>
            </div>
          </form>
        {:else}
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-medium">{k.name}</span>
                <span class="badge badge-sm badge-outline">{kindLabel[k.kind] ?? k.kind}</span>
                {#if !k.active}<span class="badge badge-sm badge-ghost">inactive</span>{/if}
                {#if k.expiresAt && new Date(k.expiresAt) < new Date()}<span class="badge badge-sm badge-warning">expired</span>{/if}
              </div>
              <div class="text-xs opacity-70 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                {#if k.keyLastChars}
                  <span class="font-mono">…{k.keyLastChars}</span>
                {:else}
                  <span class="text-error">no secret: rotate to issue one</span>
                {/if}
                <span>{k.ratePerHour}/hour</span>
                <span title={dateTime(k.lastUsedAt)}>last used {k.lastUsedAt ? ago(k.lastUsedAt) : 'never'}</span>
                {#if k.expiresAt}<span>expires {new Date(k.expiresAt).toLocaleDateString()}</span>{/if}
              </div>
              {#if k.labels.length || k.titlePrefix || k.allowedOrigins.length}
                <div class="flex flex-wrap gap-1 mt-2">
                  {#if k.titlePrefix}<span class="badge badge-xs badge-neutral">{k.titlePrefix}</span>{/if}
                  {#each k.labels as l}<span class="badge badge-xs badge-outline">{l}</span>{/each}
                  {#each k.allowedOrigins as o}<span class="badge badge-xs badge-ghost font-mono">{o}</span>{/each}
                </div>
              {/if}
            </div>

            {#if data.can.write}
              <div class="flex flex-wrap gap-1">
                <button class="btn btn-xs btn-ghost" onclick={() => (editingId = k.id)}><Icon name="edit" size={12} /> Edit</button>
                {#if k.active}
                  <ConfirmForm
                    action="?/rotate"
                    fields={{ id: k.id }}
                    label="Rotate"
                    title="Rotate {k.name}?"
                    confirmLabel="Rotate key"
                  >
                    A new key with the same settings is created and shown once. The current key{#if k.keyLastChars}{' '}(<span class="font-mono">…{k.keyLastChars}</span>){/if}
                    stops working immediately, so update the client right away.
                  </ConfirmForm>
                  <ConfirmForm
                    action="?/setActive"
                    fields={{ id: k.id, active: 'false' }}
                    label="Deactivate"
                    title="Deactivate {k.name}?"
                    confirmLabel="Deactivate"
                    danger
                    buttonClass="btn btn-xs btn-ghost text-error"
                  >
                    Reports sent with this key will be refused. You can reactivate it later.
                  </ConfirmForm>
                {:else}
                  <form method="POST" action="?/setActive" use:enhance>
                    <input type="hidden" name="id" value={k.id} />
                    <input type="hidden" name="active" value="true" />
                    <button class="btn btn-xs btn-ghost">Reactivate</button>
                  </form>
                {/if}
              </div>
            {/if}
          </div>
        {/if}
      </div>
    {/each}
  </div>
{/if}

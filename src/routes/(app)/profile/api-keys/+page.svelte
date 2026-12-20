<script lang="ts">
  import { enhance } from '$app/forms';
  import { Icon } from '@abeedoo/radish-components';
  import ConfirmForm from '$lib/components/ConfirmForm.svelte';
  import { ago, dateTime } from '$lib/portal';

  let { data, form } = $props();

  let saving = $state(false);
  let copied = $state('');

  const multiOrg = $derived(data.orgs.length > 1);
  const orgName = (id: string | null) => data.orgs.find((o) => o.id === id)?.name ?? 'Organisation';
  const expired = (k: { expiresAt: string | null }) => Boolean(k.expiresAt && new Date(k.expiresAt) < new Date());

  const curlExample = $derived(
    `curl -H "Authorization: Bearer ${form?.issued?.token || '<your-key>'}" \\\n  ${data.baseUrl}/api/v1/deliveries?limit=5`
  );

  async function copy(text: string, which: string) {
    try {
      await navigator.clipboard.writeText(text);
      copied = which;
      setTimeout(() => (copied = ''), 2000);
    } catch {
      copied = 'failed';
    }
  }

  function submitting() {
    saving = true;
    return async ({ update }: any) => {
      await update({ reset: false });
      saving = false;
    };
  }
</script>

<svelte:head><title>API keys · ladybug</title></svelte:head>

<div class="max-w-3xl">
  <h1 class="text-2xl font-semibold">API keys</h1>
  <p class="text-sm opacity-60 mb-6">
    A key acts as you in Ladybug's REST API, for scripts and agents that read deliveries or
    manage projects. To let an app file reports, create a <strong>client key</strong> on a
    project instead.
  </p>

  {#if form?.error}
    <div role="alert" class="alert alert-error text-sm mb-6">{form.error}</div>
  {/if}

  {#if form?.issued}
    <div class="card bg-base-100 border-2 border-primary mb-6">
      <div class="card-body gap-3">
        <h2 class="font-semibold flex items-center gap-2">
          <Icon name="key" size={18} /> Key created: {form.issued.name}
        </h2>
        <p class="text-sm">
          Copy it now. <strong>This is the only time it is shown</strong>; Ladybug keeps only its
          hash. If you lose it, revoke it and make another.
          {#if multiOrg}
            {#if form.issued.tenantId}It works in <strong>{orgName(form.issued.tenantId)}</strong> only.
            {:else}It works in every organisation you belong to.{/if}
          {/if}
        </p>
        <div class="join w-full">
          <input class="input join-item w-full font-mono text-sm" readonly value={form.issued.token}
            aria-label="API key" onfocus={(e) => e.currentTarget.select()} />
          <button class="btn join-item" onclick={() => copy(form!.issued!.token, 'token')}>
            <Icon name={copied === 'token' ? 'check' : 'copy'} size={16} /> {copied === 'token' ? 'Copied' : 'Copy'}
          </button>
        </div>
        <div>
          <div class="text-xs font-semibold uppercase tracking-wide opacity-60 mb-1">Try it</div>
          <div class="flex gap-2">
            <pre class="flex-1 overflow-x-auto rounded border border-base-300 bg-base-200 p-2 font-mono text-xs">{curlExample}</pre>
            <button class="btn btn-sm btn-square" aria-label="Copy command" onclick={() => copy(curlExample, 'curl')}>
              <Icon name={copied === 'curl' ? 'check' : 'copy'} size={14} />
            </button>
          </div>
        </div>
        {#if copied === 'failed'}
          <p class="text-xs text-error">Could not reach the clipboard. Select the text and copy it by hand.</p>
        {/if}
      </div>
    </div>
  {/if}

  <form method="POST" action="?/create" use:enhance={submitting} class="card bg-base-100 border border-base-300 mb-6">
    <div class="card-body gap-3">
      <h2 class="font-semibold">New key</h2>
      <div class="grid gap-3 {multiOrg ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}">
        <label class="flex flex-col gap-1">
          <span class="text-sm font-medium">Name</span>
          <input name="name" class="input w-full" maxlength="60" placeholder="Claude on my laptop"
            value={form?.values?.name ?? ''} required />
        </label>
        {#if multiOrg}
          <label class="flex flex-col gap-1">
            <span class="text-sm font-medium">Works in</span>
            <select name="tenantId" class="select w-full">
              {#each data.orgs as o (o.id)}
                <option value={o.id} selected={(form?.values?.tenantId || data.activeOrg?.id) === o.id}>{o.name}</option>
              {/each}
              <option value="all" selected={form?.values?.tenantId === 'all'}>All my organisations</option>
            </select>
          </label>
        {:else if data.activeOrg}
          <input type="hidden" name="tenantId" value={data.activeOrg.id} />
        {/if}
        <label class="flex flex-col gap-1">
          <span class="text-sm font-medium">Expires</span>
          <select name="expires" class="select w-full">
            {#each [['', 'Never'], ['30', 'In 30 days'], ['90', 'In 90 days'], ['365', 'In a year']] as [v, label]}
              <option value={v} selected={(form?.values?.expires ?? '') === v}>{label}</option>
            {/each}
          </select>
        </label>
      </div>
      <div class="flex items-center justify-between gap-3">
        <p class="text-xs opacity-60">
          Name it after where it lives, so you know which to revoke later. A key can do what
          your role can do, and stops working if you leave the organisation.
        </p>
        <button class="btn btn-primary shrink-0" disabled={saving}>
          {#if saving}<span class="loading loading-spinner loading-sm"></span>{:else}<Icon name="plus" size={16} />{/if}
          Create key
        </button>
      </div>
    </div>
  </form>

  <h2 class="font-semibold mb-3">Your keys</h2>
  {#if data.keys.length === 0}
    <div class="card bg-base-100 border border-base-300">
      <div class="card-body items-center text-center py-10">
        <Icon name="key" size={28} class="opacity-40" />
        <p class="text-sm opacity-70">No API keys yet.</p>
      </div>
    </div>
  {:else}
    <ul class="card bg-base-100 border border-base-300 divide-y divide-base-300">
      {#each data.keys as k (k.id)}
        <li class="p-4 flex flex-wrap items-start justify-between gap-3" class:opacity-60={k.revoked || expired(k)}>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-medium" class:line-through={k.revoked}>{k.name}</span>
              {#if k.revoked}<span class="badge badge-sm badge-ghost">revoked</span>
              {:else if expired(k)}<span class="badge badge-sm badge-warning">expired</span>{/if}
            </div>
            <div class="text-xs opacity-70 mt-1 flex flex-wrap gap-x-4 gap-y-1">
              {#if k.lastEight}<span class="font-mono">…{k.lastEight}</span>{/if}
              {#if multiOrg}
                <span class="inline-flex items-center gap-1">
                  <Icon name={k.tenantId ? 'users' : 'globe'} size={12} />
                  {k.tenantId ? orgName(k.tenantId) : 'All organisations'}
                </span>
              {/if}
              <span title={dateTime(k.createdAt)}>created {ago(k.createdAt)}</span>
              <span title={dateTime(k.lastUsedAt)}>last used {k.lastUsedAt ? ago(k.lastUsedAt) : 'never'}</span>
              {#if k.expiresAt}<span>{expired(k) ? 'expired' : 'expires'} {new Date(k.expiresAt).toLocaleDateString()}</span>{/if}
            </div>
          </div>
          {#if !k.revoked}
            <ConfirmForm action="?/revoke" fields={{ id: k.id }} label="Revoke" title="Revoke {k.name}?"
              confirmLabel="Revoke" danger buttonClass="btn btn-xs btn-ghost text-error">
              Anything using this key{#if k.lastEight}{' '}(<span class="font-mono">…{k.lastEight}</span>){/if}
              is refused from now on. This cannot be undone.
            </ConfirmForm>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</div>

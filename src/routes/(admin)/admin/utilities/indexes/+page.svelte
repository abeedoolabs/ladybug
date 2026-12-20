<script lang="ts">
  import { enhance } from '$app/forms';
  import { Icon } from '@abeedoo/radish-components';

  let { data, form } = $props();

  let filter = $state('');
  let onlyDrift = $state(true);
  /** `${collection}::${name}` of the row whose drop confirmation is open. */
  let confirming = $state<string | null>(null);
  let typed = $state('');

  function keyText(key: Record<string, any>): string {
    return Object.entries(key)
      .map(([f, d]) => `${f}${d === -1 ? ' ↓' : ''}`)
      .join(', ');
  }

  const collections = $derived(
    (data.inventory?.collections ?? [])
      .map((c: any) => ({
        ...c,
        indexes: onlyDrift ? c.indexes.filter((i: any) => i.state !== 'declared') : c.indexes,
      }))
      .filter((c: any) => c.indexes.length > 0)
      .filter((c: any) => !filter || c.collection.toLowerCase().includes(filter.toLowerCase()))
  );

  function openConfirm(collection: string, name: string) {
    confirming = `${collection}::${name}`;
    typed = '';
  }
</script>

<div class="space-y-4">
  <!-- Header -->
  <div class="card bg-base-100 shadow-sm border border-base-300">
    <div class="card-body p-4">
      <div class="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h2 class="text-xl font-semibold">Database Indexes</h2>
          <p class="text-base-content/60 text-sm mt-1">
            MongoDB indexes compared against what the models declare. Deployments
            build new indexes automatically but never drop retired ones.
          </p>
        </div>
      </div>

      {#if data.error}
        <div class="alert alert-error mt-3 text-sm">
          <Icon name="alert-triangle" size={16} /> <span>{data.error}</span>
        </div>
      {/if}

      {#if form?.error}
        <div class="alert alert-error mt-3 text-sm">
          <Icon name="alert-triangle" size={16} /> <span>{form.error}</span>
        </div>
      {:else if form?.ok}
        <div class="alert alert-success mt-3 text-sm">
          <Icon name="check" size={16} /> <span>{form.message}</span>
        </div>
      {/if}

      {#if data.inventory}
        {@const s = data.inventory.summary}
        <div class="flex flex-wrap gap-6 mt-4 text-sm">
          <div>
            <div class="text-2xl font-semibold tabular-nums">{s.declared}</div>
            <div class="text-base-content/60">declared &amp; present</div>
          </div>
          <div>
            <div class="text-2xl font-semibold tabular-nums {s.undeclaredUnique ? 'text-error' : ''}">
              {s.undeclaredUnique}
            </div>
            <div class="text-base-content/60">undeclared unique</div>
          </div>
          <div>
            <div class="text-2xl font-semibold tabular-nums {s.undeclared - s.undeclaredUnique ? 'text-warning' : ''}">
              {s.undeclared - s.undeclaredUnique}
            </div>
            <div class="text-base-content/60">undeclared, non-unique</div>
          </div>
          <div>
            <div class="text-2xl font-semibold tabular-nums {s.missing ? 'text-warning' : ''}">{s.missing}</div>
            <div class="text-base-content/60">declared but absent</div>
          </div>
        </div>

        {#if s.undeclaredUnique > 0}
          <div class="alert alert-warning mt-3 text-sm">
            <Icon name="alert-triangle" size={16} />
            <span>
              An undeclared <strong>unique</strong> index still rejects writes the
              application considers legal, and regenerating will not remove it.
              These are the rows worth acting on.
            </span>
          </div>
        {/if}

        {#if s.unmatched.length}
          <p class="text-xs text-base-content/50 mt-3">
            {s.unmatched.length} live collection{s.unmatched.length === 1 ? '' : 's'} with no
            registered model: <code>{s.unmatched.join(', ')}</code>. Named rather
            than skipped — each is either an orphan or a model that failed to load.
          </p>
        {/if}
        <p class="text-xs text-base-content/40 mt-1">
          {s.modelsRegistered} models registered, {s.collections} collections examined.
          {#if data.entityCount && s.modelsRegistered < data.entityCount}
            <span class="text-warning font-medium">
              Only {s.modelsRegistered} of {data.entityCount} entities are registered — this
              inventory is incomplete, so treat every &ldquo;undeclared&rdquo; row below as unconfirmed.
            </span>
          {/if}
        </p>
      {/if}
    </div>
  </div>

  {#if data.inventory}
    <!-- Controls -->
    <div class="card bg-base-100 shadow-sm border border-base-300">
      <div class="card-body p-4 flex-row items-center gap-4 flex-wrap">
        <input
          class="input input-bordered input-sm flex-1 min-w-48"
          placeholder="Filter collections…"
          bind:value={filter}
        />
        <label class="label cursor-pointer gap-2">
          <input type="checkbox" class="checkbox checkbox-sm" bind:checked={onlyDrift} />
          <span class="label-text">Only show drift</span>
        </label>
      </div>
    </div>

    <!-- Index tables -->
    {#each collections as c (c.collection)}
      <div class="card bg-base-100 shadow-sm border border-base-300">
        <div class="card-body p-4">
          <div class="flex items-baseline justify-between gap-3 flex-wrap">
            <h3 class="font-semibold">
              <code>{c.collection}</code>
              {#if !c.modelName}
                <span class="badge badge-warning badge-sm ml-2">no model</span>
              {/if}
            </h3>
            <span class="text-xs text-base-content/50 tabular-nums">
              ~{c.estimatedDocs.toLocaleString()} documents
            </span>
          </div>

          <div class="overflow-x-auto mt-2">
            <table class="table table-sm">
              <thead>
                <tr>
                  <th>Index</th>
                  <th>Fields</th>
                  <th>Flags</th>
                  <th>State</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {#each c.indexes as i (i.name ?? i.signature)}
                  {@const rowId = `${c.collection}::${i.name}`}
                  <tr class={i.rejectsWrites ? 'bg-error/5' : ''}>
                    <td><code class="text-xs">{i.name ?? '—'}</code></td>
                    <td class="text-xs">{keyText(i.key)}</td>
                    <td class="whitespace-nowrap">
                      {#if i.unique}<span class="badge badge-sm badge-error">unique</span>{/if}
                      {#if i.partial}<span class="badge badge-sm badge-ghost">partial</span>{/if}
                      {#if i.sparse}<span class="badge badge-sm badge-ghost">sparse</span>{/if}
                    </td>
                    <td>
                      {#if i.state === 'declared'}
                        <span class="text-success text-xs">declared</span>
                      {:else if i.state === 'missing'}
                        <span class="text-warning text-xs">declared, absent</span>
                      {:else if i.rejectsWrites}
                        <span class="text-error text-xs font-medium">undeclared · rejects writes</span>
                      {:else}
                        <span class="text-base-content/50 text-xs">undeclared</span>
                      {/if}
                    </td>
                    <td class="text-right">
                      {#if i.state === 'missing'}
                        <form method="POST" action="?/create" use:enhance>
                          <input type="hidden" name="collection" value={c.collection} />
                          <input type="hidden" name="signature" value={i.signature} />
                          <button class="btn btn-xs btn-primary gap-1">
                            <Icon name="plus" size={12} /> Build
                          </button>
                        </form>
                      {:else if i.state === 'undeclared'}
                        <button class="btn btn-xs btn-ghost text-error gap-1" onclick={() => openConfirm(c.collection, i.name)}>
                          <Icon name="trash-2" size={12} /> Drop
                        </button>
                      {/if}
                    </td>
                  </tr>

                  {#if confirming === rowId}
                    <tr class="bg-base-200">
                      <td colspan="5">
                        <form method="POST" action="?/drop" use:enhance={() => async ({ update }: any) => { confirming = null; await update(); }} class="flex items-center gap-2 flex-wrap py-1">
                          <input type="hidden" name="collection" value={c.collection} />
                          <input type="hidden" name="name" value={i.name} />
                          <span class="text-sm">
                            Dropping <code class="text-xs">{i.name}</code> cannot be undone. Type the
                            index name to confirm:
                          </span>
                          <input
                            class="input input-bordered input-xs font-mono w-64"
                            name="confirm"
                            bind:value={typed}
                            placeholder={i.name}
                            autocomplete="off"
                          />
                          <button class="btn btn-xs btn-error" disabled={typed !== i.name}>Drop index</button>
                          <button type="button" class="btn btn-xs btn-ghost" onclick={() => (confirming = null)}>
                            Cancel
                          </button>
                        </form>
                      </td>
                    </tr>
                  {/if}
                {/each}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    {:else}
      <div class="card bg-base-100 shadow-sm border border-base-300">
        <div class="card-body p-8 text-center text-base-content/60">
          <Icon name="check" size={24} class="mx-auto mb-2 text-success" />
          {#if onlyDrift}
            No index drift — every live index is declared, and every declared
            index exists.
          {:else}
            No collections match “{filter}”.
          {/if}
        </div>
      </div>
    {/each}
  {/if}
</div>

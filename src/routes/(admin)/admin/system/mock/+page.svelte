<!--
  Generated once by `radish create admin`. Safe to edit — nothing overwrites it.
-->
<script lang="ts">
  import { enhance } from '$app/forms';

  let { data, form }: { data: any; form: any } = $props();
  let running = $state(false);
</script>

<div class="p-6 space-y-6">
  <div>
    <h1 class="text-2xl font-bold">Sample data</h1>
    <p class="text-sm opacity-70">
      Creates throwaway records through the normal service layer, so they are validated,
      owned by you{#if data.boundary} and scoped to your {data.boundary}{/if}.
    </p>
  </div>

  {#if form?.error}
    <div class="alert alert-error">{form.error}</div>
  {/if}

  {#if form?.result}
    <div class="alert alert-success">
      <div>
        <div class="font-medium">Created</div>
        <ul class="text-sm">
          {#each Object.entries(form.result.created) as [name, n]}
            <li>{name}: {n}</li>
          {/each}
        </ul>
        {#if form.result.errors?.length}
          <div class="mt-2 text-sm opacity-80">
            {form.result.errors.length} record(s) failed — first: {form.result.errors[0].message}
          </div>
        {/if}
      </div>
    </div>
  {/if}

  <form method="POST" use:enhance={() => { running = true; return async ({ update }) => { await update(); running = false; }; }} class="space-y-4">
    <label class="form-control w-40">
      <div class="label"><span class="label-text">Records per entity</span></div>
      <input type="number" name="count" value="5" min="1" max="200" class="input input-bordered" />
    </label>

    <fieldset class="space-y-1">
      <legend class="label-text mb-1">Entities <span class="opacity-60">(none selected = all)</span></legend>
      {#each data.entities as name}
        <label class="flex items-center gap-2">
          <input type="checkbox" name="entities" value={name} class="checkbox checkbox-sm" />
          <span>{name}</span>
        </label>
      {/each}
    </fieldset>

    <button class="btn btn-primary" disabled={running}>
      {running ? 'Generating…' : 'Generate sample data'}
    </button>
  </form>
</div>

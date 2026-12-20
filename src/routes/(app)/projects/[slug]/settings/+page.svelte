<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import { Icon } from '@abeedoo/radish-components';

  let { data, form } = $props();
  let saving = $state(false);
  const saved = $derived(form?.saved || page.url.searchParams.get('saved') === '1');
  const v = $derived(form ?? data.project);
</script>

<svelte:head><title>Settings · {data.project.name} · ladybug</title></svelte:head>

<form
  method="POST"
  class="card bg-base-100 border border-base-300 max-w-xl"
  use:enhance={() => {
    saving = true;
    return async ({ update }) => { await update({ reset: false }); saving = false; };
  }}
>
  <fieldset class="card-body gap-4" disabled={!data.can.write}>
    {#if form?.error}<div role="alert" class="alert alert-error text-sm">{form.error}</div>{/if}
    {#if saved && !form?.error}
      <div role="alert" class="alert alert-success text-sm"><Icon name="check-circle" size={16} /> Saved.</div>
    {/if}

    <fieldset class="fieldset">
      <legend class="fieldset-legend">Name</legend>
      <input name="name" class="input w-full" required value={v.name} />
    </fieldset>

    <fieldset class="fieldset">
      <legend class="fieldset-legend">Slug</legend>
      <input name="slug" class="input w-full font-mono" required value={v.slug} />
      <p class="label">Changing it changes this project's portal URLs.</p>
    </fieldset>

    <fieldset class="fieldset">
      <legend class="fieldset-legend">Description</legend>
      <textarea name="description" class="textarea w-full" rows="3">{v.description}</textarea>
    </fieldset>

    <label class="label cursor-pointer justify-start gap-3">
      <input type="checkbox" name="active" class="toggle toggle-sm" checked={v.active} />
      <span>Active <span class="opacity-60">· an inactive project refuses new reports</span></span>
    </label>

    {#if data.can.write}
      <div class="flex justify-end">
        <button class="btn btn-primary" disabled={saving}>
          {#if saving}<span class="loading loading-spinner loading-sm"></span>{/if}Save
        </button>
      </div>
    {:else}
      <p class="text-xs opacity-60">Your role is read-only.</p>
    {/if}
  </fieldset>
</form>

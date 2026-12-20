<script lang="ts">
  import { untrack } from 'svelte';
  import { enhance } from '$app/forms';

  let { form } = $props();

  // Seeded once from a failed submit; typing owns them after that.
  let name = $state(untrack(() => form?.name ?? ''));
  let slug = $state(untrack(() => form?.slug ?? ''));
  let slugTouched = $state(untrack(() => Boolean(form?.slug)));
  let saving = $state(false);

  const autoSlug = $derived(
    name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48)
  );
  const effectiveSlug = $derived(slugTouched ? slug : autoSlug);
</script>

<svelte:head><title>New project · ladybug</title></svelte:head>

<div class="text-sm breadcrumbs mb-2 opacity-70">
  <ul><li><a href="/projects">Projects</a></li><li>New</li></ul>
</div>
<h1 class="text-2xl font-semibold mb-6">New project</h1>

<form
  method="POST"
  class="card bg-base-100 border border-base-300 max-w-xl"
  use:enhance={() => {
    saving = true;
    return async ({ update }) => {
      await update({ reset: false });
      saving = false;
    };
  }}
>
  <div class="card-body gap-4">
    {#if form?.error}
      <div role="alert" class="alert alert-error text-sm">{form.error}</div>
    {/if}

    <fieldset class="fieldset">
      <legend class="fieldset-legend">Name</legend>
      <input name="name" class="input w-full" required bind:value={name} placeholder="Adventure Mesh" />
    </fieldset>

    <fieldset class="fieldset">
      <legend class="fieldset-legend">Slug</legend>
      <input
        name="slug"
        class="input w-full font-mono"
        value={effectiveSlug}
        oninput={(e) => { slugTouched = true; slug = e.currentTarget.value; }}
        placeholder="adventure-mesh"
      />
      <p class="label">Used in portal URLs. Lowercase letters, digits and dashes.</p>
    </fieldset>

    <fieldset class="fieldset">
      <legend class="fieldset-legend">Description <span class="opacity-60 font-normal">(optional)</span></legend>
      <textarea name="description" class="textarea w-full" rows="3">{form?.description ?? ''}</textarea>
    </fieldset>

    <div class="flex justify-end gap-2">
      <a href="/projects" class="btn btn-ghost">Cancel</a>
      <button class="btn btn-primary" disabled={saving}>
        {#if saving}<span class="loading loading-spinner loading-sm"></span>{/if}
        Create project
      </button>
    </div>
  </div>
</form>

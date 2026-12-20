<!-- The settings a client key carries; shared by the create and edit forms. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { KEY_KINDS } from '$lib/portal';

  let { values = {} }: { values?: Record<string, any> } = $props();

  let kind = $state(untrack(() => values.kind ?? 'app'));
  const list = (v: unknown) => (Array.isArray(v) ? v.join(', ') : (v ?? ''));
  const dateOnly = (v: unknown) => (typeof v === 'string' && v ? v.slice(0, 10) : '');
</script>

<div class="grid sm:grid-cols-2 gap-x-4 gap-y-2">
  <fieldset class="fieldset">
    <legend class="fieldset-legend">Name</legend>
    <input name="name" class="input w-full" required value={values.name ?? ''} placeholder="iOS TestFlight builds" />
  </fieldset>

  <fieldset class="fieldset">
    <legend class="fieldset-legend">Kind</legend>
    <select name="kind" class="select w-full" bind:value={kind}>
      {#each KEY_KINDS as k (k.key)}<option value={k.key}>{k.label}</option>{/each}
    </select>
  </fieldset>

  {#if kind === 'web'}
    <fieldset class="fieldset sm:col-span-2">
      <legend class="fieldset-legend">Allowed origins</legend>
      <input
        name="allowedOrigins"
        class="input w-full font-mono"
        required
        value={list(values.allowedOrigins)}
        placeholder="https://app.example.com, https://staging.example.com"
      />
      <p class="label whitespace-normal">Required for web keys: a key in a page can be copied, so only these origins may use it.</p>
    </fieldset>
  {/if}

  <fieldset class="fieldset">
    <legend class="fieldset-legend">Labels <span class="opacity-60 font-normal">(optional)</span></legend>
    <input name="labels" class="input w-full" value={list(values.labels)} placeholder="ios, testflight" />
  </fieldset>

  <fieldset class="fieldset">
    <legend class="fieldset-legend">Title prefix <span class="opacity-60 font-normal">(optional)</span></legend>
    <input name="titlePrefix" class="input w-full" value={values.titlePrefix ?? ''} placeholder="[iOS]" />
  </fieldset>

  <fieldset class="fieldset">
    <legend class="fieldset-legend">Rate per hour</legend>
    <input name="ratePerHour" type="number" min="1" class="input w-full" value={values.ratePerHour ?? 30} />
  </fieldset>

  <fieldset class="fieldset">
    <legend class="fieldset-legend">Expires <span class="opacity-60 font-normal">(optional)</span></legend>
    <input name="expiresAt" type="date" class="input w-full" value={dateOnly(values.expiresAt)} />
  </fieldset>
</div>

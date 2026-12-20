<!--
  A button that posts a form action only after a confirmation dialog. Hidden inputs go in
  `fields`; the dialog body in `children`.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { enhance } from '$app/forms';

  let {
    action,
    fields = {},
    label,
    title,
    confirmLabel = 'Confirm',
    danger = false,
    buttonClass = 'btn btn-xs btn-ghost',
    children
  }: {
    action: string;
    fields?: Record<string, string>;
    label: string;
    title: string;
    confirmLabel?: string;
    danger?: boolean;
    buttonClass?: string;
    children?: Snippet;
  } = $props();

  // Possibly gone by the time the action returns: the row it belongs to may have
  // re-rendered without it (a rotated key is no longer active, for one).
  let dialog = $state<HTMLDialogElement>();
  let busy = $state(false);
</script>

<button type="button" class={buttonClass} onclick={() => dialog?.showModal()}>{label}</button>

<dialog bind:this={dialog} class="modal">
  <div class="modal-box">
    <h3 class="font-semibold text-lg">{title}</h3>
    {#if children}<div class="py-3 text-sm">{@render children()}</div>{/if}
    <form
      method="POST"
      {action}
      class="modal-action"
      use:enhance={() => {
        busy = true;
        return async ({ update }) => {
          await update();
          busy = false;
          dialog?.close();
        };
      }}
    >
      {#each Object.entries(fields) as [name, value] (name)}
        <input type="hidden" {name} {value} />
      {/each}
      <button type="button" class="btn btn-ghost" onclick={() => dialog?.close()}>Cancel</button>
      <button class="btn {danger ? 'btn-error' : 'btn-primary'}" disabled={busy}>
        {#if busy}<span class="loading loading-spinner loading-sm"></span>{/if}
        {confirmLabel}
      </button>
    </form>
  </div>
  <form method="dialog" class="modal-backdrop"><button>close</button></form>
</dialog>

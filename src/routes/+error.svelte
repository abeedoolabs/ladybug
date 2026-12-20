<!--
  Generated ONCE by `radish create app`, then yours.
  Regeneration preserves this file — your edits are safe here.
-->
<script>
  import { page } from '$app/stores';
</script>

<div class="min-h-screen bg-base-200 flex items-center justify-center p-4">
  <div class="text-center max-w-md">
    <h1 class="text-8xl font-bold text-primary mb-4">{$page.status}</h1>
    <p class="text-xl text-base-content/70 mb-8">
      {#if $page.status === 404}
        This page doesn't exist.
      {:else if $page.status === 403}
        You don't have permission to view this page.
      {:else if $page.status === 500}
        Something went wrong on our end.
      {:else}
        {$page.error?.message || 'An error occurred'}
      {/if}
    </p>
    <div class="flex gap-3 justify-center">
      <a href="/" class="btn btn-primary">Home</a>
      <button class="btn btn-ghost" onclick={() => history.back()}>Go Back</button>
    </div>
  </div>
</div>

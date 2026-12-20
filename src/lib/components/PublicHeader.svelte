<!--
  The header of the public pages (/ and /install): the mark, Install, GitHub, and the way in.
-->
<script lang="ts">
  import { Icon } from '@abeedoo/radish-components';
  import LadybugMark from '$lib/components/LadybugMark.svelte';

  let { signedIn = false }: { signedIn?: boolean } = $props();
</script>

<header class="max-w-5xl w-full mx-auto flex items-center justify-between gap-2 px-6 h-16">
  <a href="/" class="flex items-center gap-2 font-semibold text-lg">
    <LadybugMark size={26} /> ladybug
  </a>
  <nav class="flex items-center gap-1">
    <a href="/install" class="btn btn-sm btn-ghost">Install</a>
    <a href="https://github.com/abeedoolabs/ladybug" class="btn btn-sm btn-ghost" rel="noopener noreferrer">
      <Icon name="code" size={14} /> GitHub
    </a>
    {#if signedIn}
      <a href="/overview" class="btn btn-sm btn-primary">Open portal</a>
    {:else}
      <a href="/login" class="btn btn-sm btn-ghost">Sign in</a>
    {/if}
  </nav>
</header>

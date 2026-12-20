<!--
  Install Ladybug on your own server. The text is the GitHub README's (see
  $lib/server/install-doc.ts): edit distribution/github/README.md, never this page.
-->
<script lang="ts">
  import { Icon } from '@abeedoo/radish-components';
  import PublicHeader from '$lib/components/PublicHeader.svelte';
  import SiteMeta from '$lib/components/SiteMeta.svelte';

  let { data } = $props();
</script>

<SiteMeta
  title="Install Ladybug on your own server"
  description="Run Ladybug yourself with Docker Compose: the public image, two secrets, and the report API."
/>

<div class="min-h-screen bg-base-100 flex flex-col">
  <PublicHeader signedIn={data.signedIn} />

  <main class="flex-1 max-w-3xl w-full mx-auto px-6 pt-10 pb-16">
    <h1 class="text-3xl font-bold tracking-tight">Run it yourself</h1>
    <p class="mt-3 opacity-75">
      Ladybug is MIT licensed. One compose file, two secrets, and it runs next to your
      tracker. The same guide is in the repository's README.
    </p>
    <div class="mt-5 flex flex-wrap gap-3">
      <a href={data.githubUrl} class="btn btn-primary" rel="noopener noreferrer">
        <Icon name="code" size={16} /> Source on GitHub <Icon name="external-link" size={14} />
      </a>
      <a
        href="https://raw.githubusercontent.com/abeedoolabs/ladybug/main/docker-compose.onprem.yml"
        class="btn btn-ghost"
        rel="noopener noreferrer"
      >
        <Icon name="download" size={16} /> docker-compose.yml
      </a>
    </div>

    <article class="install-guide mt-10">
      {@html data.html}
    </article>
  </main>
</div>

<style>
  /* The guide is rendered markdown; no typography plugin is installed, so it is styled here. */
  .install-guide :global(h2) {
    font-size: 1.5rem;
    font-weight: 700;
    margin: 2.5rem 0 0.75rem;
    padding-top: 1.5rem;
    border-top: 1px solid var(--color-base-300);
  }
  .install-guide :global(h2:first-child) {
    margin-top: 0;
  }
  .install-guide :global(h3) {
    font-size: 1.125rem;
    font-weight: 600;
    margin: 1.75rem 0 0.5rem;
  }
  .install-guide :global(p),
  .install-guide :global(ul),
  .install-guide :global(ol),
  .install-guide :global(table),
  .install-guide :global(pre) {
    margin: 0.75rem 0;
    line-height: 1.65;
  }
  .install-guide :global(ul) {
    list-style: disc;
    padding-left: 1.25rem;
  }
  .install-guide :global(ol) {
    list-style: decimal;
    padding-left: 1.25rem;
  }
  .install-guide :global(li) {
    margin: 0.35rem 0;
  }
  .install-guide :global(a) {
    color: var(--color-primary);
    text-decoration: underline;
  }
  .install-guide :global(hr) {
    display: none;
  }
  .install-guide :global(code) {
    font-size: 0.875em;
    background: var(--color-base-200);
    border-radius: 0.25rem;
    padding: 0.1rem 0.3rem;
  }
  .install-guide :global(pre) {
    background: var(--color-neutral);
    color: var(--color-neutral-content);
    border-radius: var(--radius-box, 0.5rem);
    padding: 1rem;
    overflow-x: auto;
    font-size: 0.85rem;
  }
  .install-guide :global(pre code) {
    background: none;
    padding: 0;
    font-size: inherit;
  }
  .install-guide :global(table) {
    width: 100%;
    font-size: 0.9rem;
    border-collapse: collapse;
    display: block;
    overflow-x: auto;
  }
  .install-guide :global(th),
  .install-guide :global(td) {
    text-align: left;
    vertical-align: top;
    padding: 0.4rem 0.75rem 0.4rem 0;
    border-bottom: 1px solid var(--color-base-300);
  }
</style>

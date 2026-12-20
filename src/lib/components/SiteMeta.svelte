<!--
  Title, description and link-preview tags for the public pages (/ and /install).

  Crawlers read these from the served HTML and never run the page, and og:image / og:url
  must be absolute or most of them drop the tag. page.url.origin is the origin being
  served (ORIGIN in production), so each install's previews point at itself.
  The card is static/og-card.png (source static/og-card.svg): link previews refuse SVG.
-->
<script lang="ts">
  import { page } from '$app/state';

  let { title, description }: { title: string; description: string } = $props();

  const origin = $derived(page.url.origin);
  const url = $derived(origin + page.url.pathname);
  const image = $derived(`${origin}/og-card.png`);
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href={url} />

  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Ladybug" />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={url} />
  <meta property="og:image" content={image} />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="Ladybug: bug reports from people and agents, filed in your own GitLab or GitHub." />

  <!-- Twitter/X reads its own namespace for the card type. -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={description} />
  <meta name="twitter:image" content={image} />
</svelte:head>

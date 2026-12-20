<!--
  Generated once by `radish create admin`. Safe to edit — nothing overwrites it.

  The viewer is a datalayer component, so it keeps improving via
  `radish create datalayer`.

  `fill` — the layout is a non-scrolling h-dvh column, so the viewer is handed a bounded
  box and fills it; the rail and the article scroll independently and the breadcrumb stays
  put. `stickyTop` is deliberately NOT passed: it applies only to the scrolling model,
  and leaving it off makes it obvious which of the two is in use.

  `showHeader` — the title row renders inside the panel, directly above the breadcrumb,
  which is what let the layout drop its own header.
-->
<script lang="ts">
  import DocsViewer from '@core/docs/DocsViewer.svelte';

  let { data }: { data: any } = $props();   // narrow to PageData when you customise this page
</script>

<DocsViewer {data} base="/docs" fill showHeader />

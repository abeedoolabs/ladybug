<!--
  Generated once by `radish create admin`. Safe to edit — nothing overwrites it.

  A full-height shell for the documentation, with deliberately minimal chrome: there is no
  page header, because the viewer renders its own title row inside the panel
  (`showHeader`). The title and the breadcrumb then share one band instead of stacking
  two, and the reclaimed height goes to the documents.

  The page itself does not scroll. This is an `h-dvh` flex column and the viewer runs in
  `fill` mode, where the nav rail and the article each own a scrollbar.

  `min-h-0` on every growing child is load-bearing: a flex item defaults to
  `min-height: auto` and refuses to shrink below its content, so one missing link in the
  chain and the panes size to their content and grow the page instead of scrolling inside
  it. `card-body` needs its own `flex-1 min-h-0` for the same reason — daisyUI makes it
  a flex column but it still sizes to content, so without it the card is bounded, the body
  is not, and the rail spills past the rounded corner.
-->
<script lang="ts">
  let { children } = $props();
</script>

<div class="h-dvh flex flex-col overflow-hidden bg-base-200">
  <div class="shrink-0 bg-base-100 border-b border-base-300">
    <div class="w-full max-w-[1800px] mx-auto px-4 md:px-8 py-3 flex items-center justify-between">
      <a href="/docs" class="text-lg font-semibold text-primary">Documentation</a>
      <a href="/admin" class="btn btn-ghost btn-sm gap-1">Back to Admin</a>
    </div>
  </div>

  <div class="flex-1 min-h-0 w-full max-w-[1800px] mx-auto px-4 md:px-8 py-4 flex flex-col">
    <div class="flex-1 min-h-0 card bg-base-100 shadow-sm border border-base-300 overflow-hidden">
      <div class="card-body p-5 md:p-6 flex-1 min-h-0">
        {@render children()}
      </div>
    </div>
  </div>
</div>

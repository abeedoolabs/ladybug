<!-- Previous / next paging that keeps the current query string. -->
<script lang="ts">
  import { page as pageState } from '$app/state';

  let { page, totalPages, total }: { page: number; totalPages: number; total: number } = $props();

  function href(n: number) {
    const params = new URLSearchParams(pageState.url.searchParams);
    params.set('page', String(n));
    return `?${params}`;
  }
</script>

{#if totalPages > 1}
  <div class="flex items-center justify-between mt-4 text-sm">
    <span class="opacity-60">{total} total · page {page} of {totalPages}</span>
    <div class="join">
      <a class="join-item btn btn-sm" class:btn-disabled={page <= 1} href={page > 1 ? href(page - 1) : undefined}>Previous</a>
      <a class="join-item btn btn-sm" class:btn-disabled={page >= totalPages} href={page < totalPages ? href(page + 1) : undefined}>Next</a>
    </div>
  </div>
{:else if total > 0}
  <div class="mt-4 text-sm opacity-60">{total} total</div>
{/if}

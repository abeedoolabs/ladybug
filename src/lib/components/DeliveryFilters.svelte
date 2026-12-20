<!-- GET form of delivery filters; the URL is the state, so filtered views can be linked. -->
<script lang="ts">
  import { Icon } from '@abeedoo/radish-components';
  import { KINDS, REPORTER_TYPES, SEVERITIES, STATUSES } from '$lib/portal';

  let {
    filters,
    projects = [],
    showProject = true
  }: {
    filters: Record<string, string>;
    projects?: { id: string; name: string }[];
    showProject?: boolean;
  } = $props();

  const hasFilters = $derived(Object.keys(filters).length > 0);

  function submit(e: Event) {
    (e.currentTarget as HTMLSelectElement).form?.requestSubmit();
  }
</script>

<form method="GET" class="flex flex-wrap items-end gap-2 mb-4" data-sveltekit-keepfocus>
  <label class="input input-sm w-56">
    <Icon name="search" size={14} />
    <input type="search" name="q" placeholder="Search titles" value={filters.q ?? ''} />
  </label>

  {#if showProject}
    <select name="projectId" class="select select-sm w-44" onchange={submit} aria-label="Project">
      <option value="">All projects</option>
      {#each projects as p (p.id)}
        <option value={p.id} selected={filters.projectId === p.id}>{p.name}</option>
      {/each}
    </select>
  {/if}

  <select name="status" class="select select-sm w-36" onchange={submit} aria-label="Status">
    <option value="">Any status</option>
    {#each STATUSES as s}<option value={s} selected={filters.status === s}>{s}</option>{/each}
  </select>
  <select name="kind" class="select select-sm w-32" onchange={submit} aria-label="Kind">
    <option value="">Any kind</option>
    {#each KINDS as k}<option value={k} selected={filters.kind === k}>{k}</option>{/each}
  </select>
  <select name="severity" class="select select-sm w-36" onchange={submit} aria-label="Severity">
    <option value="">Any severity</option>
    {#each SEVERITIES as s}<option value={s} selected={filters.severity === s}>{s}</option>{/each}
  </select>
  <select name="reporterType" class="select select-sm w-36" onchange={submit} aria-label="Reporter">
    <option value="">Any reporter</option>
    {#each REPORTER_TYPES as r}<option value={r} selected={filters.reporterType === r}>{r}</option>{/each}
  </select>
  <input type="text" name="area" placeholder="Area" class="input input-sm w-28" value={filters.area ?? ''} aria-label="Area" />

  <button class="btn btn-sm">Filter</button>
  {#if hasFilters}
    <a href="?" class="btn btn-sm btn-ghost">Clear</a>
  {/if}
</form>

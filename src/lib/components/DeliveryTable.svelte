<!--
  Delivery rows. Titles come from reporters (people AND agents) and are untrusted: they
  are rendered as plain text — never {@html} — and truncated.
-->
<script lang="ts">
  import { Icon } from '@abeedoo/radish-components';
  import { STATUS_BADGE, SEVERITY_BADGE, ago, dateTime } from '$lib/portal';

  let {
    items,
    projects = [],
    showProject = true,
    compact = false,
    empty = 'No deliveries yet.'
  }: {
    items: any[];
    projects?: { id: string; name: string; slug: string }[];
    showProject?: boolean;
    /** Drop the reporter and issue columns, for narrow cards. */
    compact?: boolean;
    empty?: string;
  } = $props();

  const projectName = $derived(new Map(projects.map((p) => [p.id, p.name])));
</script>

{#if items.length === 0}
  <div class="text-sm opacity-60 py-8 text-center">{empty}</div>
{:else}
  <div class="overflow-x-auto">
    <table class="table table-sm">
      <thead>
        <tr>
          <th class="w-28">Received</th>
          {#if showProject}<th>Project</th>{/if}
          <th>Report</th>
          {#if !compact}<th class="w-24">Reporter</th>{/if}
          <th class="w-24">Status</th>
          {#if !compact}<th class="w-24">Issue</th>{/if}
        </tr>
      </thead>
      <tbody>
        {#each items as d (d.id)}
          <tr class="hover:bg-base-200">
            <td class="whitespace-nowrap opacity-70" title={dateTime(d.receivedAt)}>{ago(d.receivedAt)}</td>
            {#if showProject}
              <td class="whitespace-nowrap">{projectName.get(String(d.projectId)) ?? '—'}</td>
            {/if}
            <td class="max-w-md">
              <a href="/deliveries/{d.id}" class="link link-hover font-medium block truncate">
                {d.title || '(untitled)'}
              </a>
              <div class="flex flex-wrap gap-1 mt-0.5">
                <span class="badge badge-xs badge-outline">{d.kind}</span>
                {#if d.severity}<span class="badge badge-xs {SEVERITY_BADGE[d.severity]}">{d.severity}</span>{/if}
                {#if d.area}<span class="badge badge-xs badge-ghost">{d.area}</span>{/if}
              </div>
            </td>
            {#if !compact}
            <td class="whitespace-nowrap">
              {#if d.reporterType === 'agent'}
                <span class="inline-flex items-center gap-1" title={d.reporterAgent || 'agent'}>
                  <Icon name="terminal" size={14} /> <span class="truncate max-w-[6rem]">{d.reporterAgent || 'agent'}</span>
                </span>
              {:else}
                <span class="inline-flex items-center gap-1"><Icon name="user" size={14} /> human</span>
              {/if}
            </td>
            {/if}
            <td><span class="badge badge-sm {STATUS_BADGE[d.status] ?? 'badge-ghost'}">{d.status}</span></td>
            {#if !compact}
            <td class="whitespace-nowrap">
              {#if d.issueUrl}
                <a href={d.issueUrl} target="_blank" rel="noopener noreferrer" class="link inline-flex items-center gap-1">
                  {d.issueRef || 'open'} <Icon name="external-link" size={12} />
                </a>
              {:else if d.postedTo?.length}
                <span class="inline-flex items-center gap-1 opacity-80" title="Posted in full to {d.postedTo.join(', ')}">
                  <Icon name="message-circle" size={12} /> {d.postedTo.length === 1 ? d.postedTo[0] : `${d.postedTo.length} channels`}
                </span>
              {:else}
                <span class="opacity-40">—</span>
              {/if}
            </td>
            {/if}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}

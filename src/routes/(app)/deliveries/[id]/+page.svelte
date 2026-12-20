<!--
  One delivery. Title, area, agent name and error text all originate with the reporter or
  the tracker: plain text interpolation only.
-->
<script lang="ts">
  import { Icon } from '@abeedoo/radish-components';
  import { SEVERITY_BADGE, STATUS_BADGE, ago, dateTime } from '$lib/portal';

  let { data } = $props();
  const d = $derived(data.delivery);
  const project = $derived(data.projects.find((p) => p.id === String(d.projectId)));
</script>

<svelte:head><title>{d.title || 'Delivery'} · ladybug</title></svelte:head>

<div class="text-sm breadcrumbs mb-2 opacity-70">
  <ul>
    <li><a href="/deliveries">Deliveries</a></li>
    {#if project}<li><a href="/projects/{project.slug}">{project.name}</a></li>{/if}
    <li class="font-mono">{d.id}</li>
  </ul>
</div>

<div class="flex flex-wrap items-start justify-between gap-4 mb-6">
  <div class="min-w-0">
    <h1 class="text-2xl font-semibold break-words">{d.title || '(untitled)'}</h1>
    <div class="flex flex-wrap items-center gap-2 mt-2">
      <span class="badge {STATUS_BADGE[d.status] ?? 'badge-ghost'}">{d.status}</span>
      <span class="badge badge-outline">{d.kind}</span>
      {#if d.severity}<span class="badge {SEVERITY_BADGE[d.severity]}">{d.severity}</span>{/if}
      {#if d.area}<span class="badge badge-ghost">{d.area}</span>{/if}
    </div>
  </div>
  {#if d.issueUrl}
    <a href={d.issueUrl} target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
      Open issue {d.issueRef} <Icon name="external-link" size={14} />
    </a>
  {/if}
</div>

{#if d.status === 'delivered' && d.error}
  <div role="alert" class="alert alert-warning mb-6 items-start">
    <Icon name="alert-triangle" size={18} />
    <div>
      <div class="font-semibold">Delivered, but some channels did not take it</div>
      <div class="text-sm whitespace-pre-wrap break-words">{d.error}</div>
    </div>
  </div>
{:else if d.status === 'failed' && d.error}
  <div role="alert" class="alert alert-error mb-6 items-start">
    <Icon name="alert-circle" size={18} />
    <div>
      <div class="font-semibold">Delivery failed after {d.attempts ?? 0} attempt{d.attempts === 1 ? '' : 's'}</div>
      <div class="text-sm whitespace-pre-wrap break-words">{d.error}</div>
    </div>
  </div>
{:else if d.status === 'pending'}
  <div role="alert" class="alert alert-warning mb-6">
    <Icon name="clock" size={18} />
    <span>
      The tracker was unreachable. The report is held encrypted and retried with backoff
      ({d.attempts ?? 0} attempt{d.attempts === 1 ? '' : 's'} so far); it is deleted on success or expiry.
    </span>
  </div>
{/if}

{#if data.duplicateOf}
  <div role="alert" class="alert mb-6">
    <Icon name="copy" size={18} />
    <span>
      Duplicate of <a class="link" href="/deliveries/{data.duplicateOf.id}">{data.duplicateOf.title || data.duplicateOf.id}</a>
      {#if data.duplicateOf.issueRef}({data.duplicateOf.issueRef}){/if}. No new issue was filed.
    </span>
  </div>
{/if}

<div class="card bg-base-100 border border-base-300">
  <div class="card-body p-4">
    <dl class="grid sm:grid-cols-[10rem_1fr] gap-x-6 gap-y-3 text-sm">
      <dt class="opacity-60">Received</dt>
      <dd>{dateTime(d.receivedAt)} <span class="opacity-60">({ago(d.receivedAt)})</span></dd>

      <dt class="opacity-60">Project</dt>
      <dd>{#if project}<a class="link" href="/projects/{project.slug}">{project.name}</a>{:else}—{/if}</dd>

      <dt class="opacity-60">Client key</dt>
      <dd>
        {#if data.clientKey && project}
          <a class="link" href="/projects/{project.slug}/keys">{data.clientKey.name}</a>
          <span class="opacity-60">· {data.clientKey.kind}{#if data.clientKey.keyLastChars} · <span class="font-mono">…{data.clientKey.keyLastChars}</span>{/if}</span>
        {:else}—{/if}
      </dd>

      <dt class="opacity-60">Reporter</dt>
      <dd class="flex items-center gap-1">
        {#if d.reporterType === 'agent'}
          <Icon name="terminal" size={14} /> Agent{#if d.reporterAgent}: <span class="font-mono">{d.reporterAgent}</span>{/if}
        {:else}
          <Icon name="user" size={14} /> Human
        {/if}
      </dd>

      <dt class="opacity-60">Issue</dt>
      <dd>
        {#if d.issueUrl}
          <a class="link break-all" href={d.issueUrl} target="_blank" rel="noopener noreferrer">{d.issueRef || d.issueUrl}</a>
        {:else}—{/if}
      </dd>

      <dt class="opacity-60">Posted in full to</dt>
      <dd>
        {#each d.postedTo ?? [] as name}<span class="badge badge-sm badge-outline mr-1">{name}</span>{:else}—{/each}
      </dd>

      <dt class="opacity-60">Attempts</dt>
      <dd class="tabular-nums">{d.attempts ?? 0}</dd>

      <dt class="opacity-60">Duplicate key</dt>
      <dd>{d.dedupeKeyHash ? 'set (stored hashed)' : 'none'}</dd>

      <dt class="opacity-60">Delivery id</dt>
      <dd class="font-mono">{d.id}</dd>
    </dl>
  </div>
</div>

{#if data.duplicates.length}
  <section class="mt-6">
    <h2 class="font-semibold mb-2">Folded into this report ({data.duplicates.length})</h2>
    <ul class="card bg-base-100 border border-base-300 divide-y divide-base-300">
      {#each data.duplicates as dup (dup.id)}
        <li class="px-4 py-2 text-sm flex justify-between gap-4">
          <a class="link link-hover truncate" href="/deliveries/{dup.id}">{dup.title || dup.id}</a>
          <span class="opacity-60 whitespace-nowrap">{ago(dup.receivedAt)}</span>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<p class="text-xs opacity-50 mt-6">
  Ladybug never stores the description, screenshot or diagnostics. They are in the issue, or in the channels that took the full report.
</p>

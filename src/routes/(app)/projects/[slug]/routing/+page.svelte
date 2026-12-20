<script lang="ts">
  import { enhance } from '$app/forms';
  import { Icon } from '@abeedoo/radish-components';
  import ConfirmForm from '$lib/components/ConfirmForm.svelte';
  import { KINDS, REPORTER_TYPES, SEVERITIES } from '$lib/portal';
  import { RULE_TEMPLATES, hasTemplate } from '$lib/routing-templates';

  let { data, form } = $props();

  // null = closed, '' = new rule, otherwise the id being edited.
  let editing = $state<string | null>(null);
  let saving = $state(false);

  $effect(() => {
    if (form?.rule) editing = form.rule.id ?? '';
  });

  const blank = {
    id: '', matchKind: '', matchArea: '', matchSeverity: '', matchReporterType: '',
    addLabels: [] as string[], assignee: '', titlePrefix: '', active: true
  };

  function valuesFor(id: string) {
    if (form?.rule && (form.rule.id ?? '') === id) return form.rule as any;
    return data.rules.find((r) => r.id === id) ?? blank;
  }

  function matchSummary(r: any) {
    const parts = [
      r.matchKind && `kind is ${r.matchKind}`,
      r.matchSeverity && `severity is ${r.matchSeverity}`,
      r.matchArea && `area is "${r.matchArea}"`,
      r.matchReporterType && `reporter is ${r.matchReporterType}`
    ].filter(Boolean);
    return parts.length ? parts.join(' and ') : 'every report';
  }

  const starters = $derived(RULE_TEMPLATES.filter((t) => !hasTemplate(data.rules, t)));

  function submitting() {
    saving = true;
    return async ({ update, result }: any) => {
      await update({ reset: false });
      saving = false;
      if (result.type === 'success') editing = null;
    };
  }
</script>

<svelte:head><title>Routing · {data.project.name} · ladybug</title></svelte:head>

{#snippet ruleForm(v: any)}
  <form method="POST" action="?/save" use:enhance={submitting} class="flex flex-col gap-3">
    <input type="hidden" name="id" value={v.id ?? ''} />
    {#if form?.error && form?.rule && (form.rule.id ?? '') === (v.id ?? '')}
      <div role="alert" class="alert alert-error text-sm">{form.error}</div>
    {/if}
    <div>
      <div class="text-xs font-semibold uppercase tracking-wide opacity-60 mb-1">When</div>
      <div class="grid sm:grid-cols-4 gap-2">
        <select name="matchKind" class="select select-sm w-full" aria-label="Kind">
          <option value="">any kind</option>
          {#each KINDS as k}<option value={k} selected={v.matchKind === k}>{k}</option>{/each}
        </select>
        <select name="matchSeverity" class="select select-sm w-full" aria-label="Severity">
          <option value="">any severity</option>
          {#each SEVERITIES as s}<option value={s} selected={v.matchSeverity === s}>{s}</option>{/each}
        </select>
        <input name="matchArea" class="input input-sm w-full" placeholder="any area" value={v.matchArea} aria-label="Area" />
        <select name="matchReporterType" class="select select-sm w-full" aria-label="Reporter">
          <option value="">any reporter</option>
          {#each REPORTER_TYPES as r}<option value={r} selected={v.matchReporterType === r}>{r}</option>{/each}
        </select>
      </div>
    </div>
    <div>
      <div class="text-xs font-semibold uppercase tracking-wide opacity-60 mb-1">Then</div>
      <div class="grid sm:grid-cols-3 gap-2">
        <input name="addLabels" class="input input-sm w-full" placeholder="add labels: a, b"
          value={Array.isArray(v.addLabels) ? v.addLabels.join(', ') : v.addLabels} aria-label="Add labels" />
        <input name="assignee" class="input input-sm w-full" placeholder="assignee username" value={v.assignee} aria-label="Assignee" />
        <input name="titlePrefix" class="input input-sm w-full" placeholder="title prefix, e.g. [P1]" value={v.titlePrefix} aria-label="Title prefix" />
      </div>
    </div>
    <div class="flex items-center justify-between gap-2">
      <label class="label cursor-pointer gap-2 text-sm">
        <input type="checkbox" name="active" class="toggle toggle-sm" checked={v.active ?? true} /> Active
      </label>
      <div class="flex gap-2">
        <button type="button" class="btn btn-ghost btn-sm" onclick={() => (editing = null)}>Cancel</button>
        <button class="btn btn-primary btn-sm" disabled={saving}>
          {#if saving}<span class="loading loading-spinner loading-xs"></span>{/if}Save rule
        </button>
      </div>
    </div>
  </form>
{/snippet}

<div class="flex items-end justify-between gap-4 mb-4">
  <p class="text-sm opacity-70 max-w-2xl">
    Every issue gets the backend's default labels, the client key's labels and a label for
    its kind (<span class="font-mono">bug</span>, <span class="font-mono">idea</span>,
    <span class="font-mono">feedback</span>, or <span class="font-mono">ui-feedback</span> for UI).
    Rules then run top to bottom: each matching rule adds its labels; the first match that sets
    an assignee or title prefix wins.
  </p>
  {#if data.can.write && editing === null}
    <button class="btn btn-primary btn-sm shrink-0" onclick={() => (editing = '')}>
      <Icon name="plus" size={16} /> New rule
    </button>
  {/if}
</div>

{#if form?.error && !form?.rule}
  <div role="alert" class="alert alert-error mb-4 text-sm">{form.error}</div>
{/if}

{#if editing === ''}
  <div class="card bg-base-100 border border-base-300 mb-4">
    <div class="card-body p-4">
      <h2 class="font-semibold">New rule</h2>
      {@render ruleForm(valuesFor(''))}
    </div>
  </div>
{/if}

{#if data.rules.length === 0 && editing !== ''}
  <div class="card bg-base-100 border border-base-300">
    <div class="card-body items-center text-center py-10">
      <Icon name="sliders" size={28} class="opacity-40" />
      <p class="text-sm opacity-70 max-w-sm">
        No routing rules. Issues get the backend's default labels, the client key's labels and
        title prefix, and a label for their kind.
      </p>
    </div>
  </div>
{:else if data.rules.length}
  <ol class="card bg-base-100 border border-base-300 divide-y divide-base-300">
    {#each data.rules as r, i (r.id)}
      <li class="p-4" class:opacity-60={!r.active}>
        {#if editing === r.id}
          {@render ruleForm(valuesFor(r.id))}
        {:else}
          <div class="flex items-start gap-3">
            <span class="badge badge-sm badge-ghost tabular-nums mt-0.5">{i + 1}</span>
            <div class="flex-1 min-w-0 text-sm">
              <div>
                <span class="opacity-60">When</span> <span class="font-medium">{matchSummary(r)}</span>
                {#if !r.active}<span class="badge badge-xs badge-ghost ml-1">inactive</span>{/if}
              </div>
              <div class="flex flex-wrap items-center gap-1 mt-1">
                <span class="opacity-60">then</span>
                {#each r.addLabels as l}<span class="badge badge-xs badge-outline">+{l}</span>{/each}
                {#if r.assignee}<span class="badge badge-xs badge-info badge-soft">@{r.assignee}</span>{/if}
                {#if r.titlePrefix}<span class="badge badge-xs badge-neutral">{r.titlePrefix}</span>{/if}
              </div>
            </div>
            {#if data.can.write}
              <div class="flex items-center gap-0.5 shrink-0">
                <form method="POST" action="?/move" use:enhance>
                  <input type="hidden" name="id" value={r.id} /><input type="hidden" name="dir" value="up" />
                  <button class="btn btn-xs btn-ghost btn-square" disabled={i === 0} aria-label="Move up"><Icon name="arrow-up" size={12} /></button>
                </form>
                <form method="POST" action="?/move" use:enhance>
                  <input type="hidden" name="id" value={r.id} /><input type="hidden" name="dir" value="down" />
                  <button class="btn btn-xs btn-ghost btn-square" disabled={i === data.rules.length - 1} aria-label="Move down"><Icon name="arrow-down" size={12} /></button>
                </form>
                <button class="btn btn-xs btn-ghost" onclick={() => (editing = r.id)}>Edit</button>
                <form method="POST" action="?/setActive" use:enhance>
                  <input type="hidden" name="id" value={r.id} /><input type="hidden" name="active" value={String(!r.active)} />
                  <button class="btn btn-xs btn-ghost">{r.active ? 'Disable' : 'Enable'}</button>
                </form>
                <ConfirmForm action="?/remove" fields={{ id: r.id }} label="Delete" title="Delete this rule?"
                  confirmLabel="Delete" danger buttonClass="btn btn-xs btn-ghost text-error">
                  When {matchSummary(r)}. This cannot be undone from the portal.
                </ConfirmForm>
              </div>
            {/if}
          </div>
        {/if}
      </li>
    {/each}
  </ol>
{/if}

{#if data.can.write && starters.length && editing === null}
  <div class="mt-6">
    <h2 class="text-xs font-semibold uppercase tracking-wide opacity-60 mb-2">Starter rules</h2>
    <ul class="grid sm:grid-cols-2 gap-2">
      {#each starters as t (t.id)}
        <li class="card bg-base-100 border border-base-300">
          <div class="card-body p-3 gap-1">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="font-medium text-sm">{t.label}</div>
                <div class="text-xs opacity-60">
                  When {matchSummary(t.rule)}, add
                  {#each t.rule.addLabels as l}<span class="font-mono"> +{l}</span>{/each}{#if t.rule.titlePrefix}
                    and prefix <span class="font-mono">{t.rule.titlePrefix}</span>{/if}.
                </div>
              </div>
              <form method="POST" action="?/addStarter" use:enhance class="shrink-0">
                <input type="hidden" name="template" value={t.id} />
                <button class="btn btn-xs"><Icon name="plus" size={12} /> Add</button>
              </form>
            </div>
            <p class="text-xs opacity-70">{t.why}</p>
          </div>
        </li>
      {/each}
    </ul>
  </div>
{/if}

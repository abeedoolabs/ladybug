<!--
  Where a project's reports go: its tracker, and its channels. The summary at the top says, in
  one sentence, what happens to the next report.
-->
<script lang="ts">
  import { page } from '$app/state';
  import { Icon } from '@abeedoo/radish-components';
  import TrackerSection from '$lib/components/destinations/TrackerSection.svelte';
  import ChannelsSection from '$lib/components/destinations/ChannelsSection.svelte';
  import { templateFor } from '$lib/backend-templates';

  let { data, form } = $props();

  const justCreated = $derived(page.url.searchParams.get('created') === '1');
  const tracker = $derived(data.tracker?.active ? data.tracker : null);
  const live = $derived(data.channels.filter((c) => c.active));
  const full = $derived(live.filter((c) => c.content === 'full'));
  const alerts = $derived(live.filter((c) => c.content === 'alert'));

  const names = (cs: { name: string }[]) =>
    cs.length <= 2 ? cs.map((c) => c.name).join(' and ') : `${cs.length} channels`;

  const summary = $derived.by(() => {
    if (!tracker && !full.length) return null;
    const parts: string[] = [];
    if (tracker) parts.push(`filed in ${templateFor(tracker.provider, tracker.baseUrl).label} (${tracker.trackerProject})`);
    if (full.length) parts.push(`posted in full to ${names(full)}`);
    let s = `Reports are ${parts.join(' and ')}.`;
    if (alerts.length) s += ` ${names(alerts)} ${alerts.length === 1 ? 'gets' : 'get'} an alert.`;
    return s;
  });
</script>

<svelte:head><title>Destinations · {data.project.name} · ladybug</title></svelte:head>

{#if justCreated && !data.tracker && !data.channels.length}
  <div role="alert" class="alert alert-success mb-4">
    <Icon name="check-circle" size={18} />
    <span>Project created. Choose where its reports go: a tracker, a channel, or both.</span>
  </div>
{/if}

{#if summary}
  <div class="rounded-box bg-base-200 px-4 py-3 mb-6 text-sm flex items-start gap-2">
    <Icon name="send" size={16} class="mt-0.5 shrink-0 opacity-70" />
    <span>{summary}</span>
  </div>
{:else}
  <div role="alert" class="alert alert-warning mb-6 text-sm">
    <Icon name="alert-triangle" size={18} />
    <span>
      Reports for this project have nowhere to go and will fail. Connect a tracker, or add a
      channel that posts each report in full.
    </span>
  </div>
{/if}

<div class="flex flex-col gap-10">
  <TrackerSection tracker={data.tracker} form={form?.tracker} admin={data.can.admin} hasFullChannel={full.length > 0} />
  <ChannelsSection channels={data.channels} form={form?.channels} admin={data.can.admin} hasTracker={Boolean(tracker)} />
</div>

{#if !data.can.admin}
  <p class="text-xs opacity-60 mt-6">Only organisation admins can change destinations or their credentials.</p>
{/if}

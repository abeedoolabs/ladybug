<script lang="ts">
  import { page } from '$app/state';
  import { Icon } from '@abeedoo/radish-components';

  let { data, children } = $props();

  const base = $derived(`/projects/${data.project.slug}`);
  const tabs = $derived([
    { href: base, label: 'Deliveries', icon: 'send', exact: true },
    { href: `${base}/keys`, label: 'Client keys', icon: 'key' },
    { href: `${base}/destinations`, label: 'Destinations', icon: 'send' },
    { href: `${base}/routing`, label: 'Routing', icon: 'sliders' },
    { href: `${base}/settings`, label: 'Settings', icon: 'settings' }
  ]);
  const current = $derived(page.url.pathname);
</script>

<div class="mb-5">
  <div class="flex flex-wrap items-center gap-2">
    <h1 class="text-2xl font-semibold">{data.project.name}</h1>
    {#if !data.project.active}<span class="badge badge-ghost">inactive</span>{/if}
  </div>
  {#if data.project.description}
    <p class="text-sm opacity-70 mt-1 max-w-3xl">{data.project.description}</p>
  {/if}
</div>

<div role="tablist" class="tabs tabs-border mb-6 overflow-x-auto flex-nowrap">
  {#each tabs as t (t.href)}
    {@const active = t.exact ? current === t.href : current.startsWith(t.href)}
    <a role="tab" href={t.href} class="tab gap-1.5 whitespace-nowrap shrink-0" class:tab-active={active} aria-selected={active}>
      <Icon name={t.icon} size={14} /> {t.label}
    </a>
  {/each}
</div>

{@render children()}

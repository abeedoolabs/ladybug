<script lang="ts">
  import { page } from '$app/stores';
  import { Icon } from '@abeedoo/radish-components';

  // The app's customisation surface. admin-config.ts is seeded once and never
  // overwritten, so everything below can be changed without editing generated code.
  //
  // This import is the point: the config file was generated from the start and nothing
  // read it, so customNavItems silently did nothing for anyone who filled it in.
  import { customNavItems, hiddenNavItems } from '$lib/admin-config.resolved';

  // The nav list itself lives in admin-nav.ts so the layout can title a page from the
  // same entry this renders. Two lists would be two answers to "what is this page
  // called", and the tab is where a mismatch is least visible.
  import { resolveNav } from '$lib/components/admin/admin-nav';

  let { appName = 'ladybug' }: { appName?: string } = $props();

  // One flat list, ordered by how often it is reached, with Settings last.
  //
  // There was a separate "System" group with Logs, Docs, Jobs and Health under a heading.
  // There is no line to draw: Jobs and Logs are visited as often as Users, and calling
  // them "system" implied a privilege tier that does not exist — every entry here is
  // behind the same ADMIN gate.
  //
  // Settings sits at the bottom because it is the least-visited and the most
  // consequential.
  //
  // Entries are only added when the page exists. App-specific destinations belong in
  // 'customNavItems', not here, where they would be links to nothing. That mistake has
  // been made once already — a Search entry shipped for a route the generator never
  // emitted, and 404'd in every app.
  const nav = resolveNav(customNavItems, hiddenNavItems);

  function isActive(href: string, exact = false) {
    const path = $page.url.pathname;
    if (exact) return path === href;
    return path === href || path.startsWith(href + '/');
  }
</script>

<!--
  A bounded card with a heading, a left accent bar on the active entry, and a description
  under each label. The System group is visually quieter but NOT dimmed to the point of
  looking disabled, which is how Logs/Jobs/Health read before.

  The hints are not decoration: an admin panel's nav is the only documentation most of it
  gets, and "Jobs" alone does not distinguish background schedules from a job queue you
  might be looking for.
-->
{#snippet navLink(item: any)}
  <a
    href={item.href}
    class="block px-3 py-2.5 rounded-lg transition-colors border-l-4 {isActive(item.href, item.exact)
      ? 'bg-base-200 border-primary text-base-content font-medium'
      : 'border-transparent text-base-content/70 hover:bg-base-200/60 hover:text-base-content'}"
  >
    <span class="flex items-center gap-3">
      <Icon name={item.icon} size={19} class="shrink-0" />
      <span class="min-w-0">
        <span class="block text-sm leading-tight">{item.label}</span>
        {#if item.hint ?? item.description}
          <span class="block text-xs opacity-70 leading-snug mt-0.5">{item.hint ?? item.description}</span>
        {/if}
      </span>
    </span>
  </a>
{/snippet}

<!--
  The sticky offset has to clear whatever chrome the app renders above the panel, and the
  generator cannot know its height: the default header is in-flow (so 0 is right), while an
  app supplying `adminChrome` usually has a fixed bar. So it reads a CSS variable —
  set `--admin-sticky-top: 4.5rem` on an ancestor if your top bar is fixed.
-->
<div class="card bg-base-100 shadow-sm border border-base-300 lg:sticky lg:top-[var(--admin-sticky-top,1.5rem)]">
  <div class="card-body p-4">
    <h2 class="font-semibold text-lg mb-2">Admin Tools</h2>

    <nav class="space-y-1">
      {#each nav as item}
        {@render navLink(item)}
      {/each}
    </nav>
  </div>
</div>

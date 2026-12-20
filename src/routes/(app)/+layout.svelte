<!--
  Generated ONCE by `radish create app`, then yours.
  Regeneration preserves this file — your edits are safe here.

  The portal shell: a sidebar (Overview, Deliveries, the org's projects, Members for
  org admins) that collapses into a drawer on narrow screens.
-->
<script lang="ts">
  import { page } from '$app/state';
  import { Icon } from '@abeedoo/radish-components';
  import LadybugMark from '$lib/components/LadybugMark.svelte';

  let { data, children } = $props();

  let drawerOpen = $state(false);

  const path = $derived(page.url.pathname);
  const isActive = (href: string, exact = false) =>
    exact ? path === href : path === href || path.startsWith(href + '/');

  $effect(() => {
    // Close the mobile drawer whenever the route changes.
    path;
    drawerOpen = false;
  });
</script>

<div class="drawer lg:drawer-open min-h-screen bg-base-200">
  <input id="portal-drawer" type="checkbox" class="drawer-toggle" bind:checked={drawerOpen} />

  <div class="drawer-content flex flex-col min-w-0">
    <!-- Mobile top bar -->
    <header class="lg:hidden navbar bg-base-100 border-b border-base-300 px-2 gap-2">
      <label for="portal-drawer" class="btn btn-ghost btn-square btn-sm" aria-label="Open navigation">
        <Icon name="menu" size={18} />
      </label>
      <a href="/overview" class="flex items-center gap-2 font-semibold">
        <LadybugMark size={22} /> ladybug
      </a>
    </header>

    <main class="flex-1 p-4 md:p-8 max-w-6xl w-full">
      {#if !data.activeOrg && data.orgs.length === 0}
        <div role="alert" class="alert alert-warning">
          <Icon name="alert-triangle" size={18} />
          <span>
            Your account is not in any organisation yet, so there is nothing to show. Ask an
            organisation admin to invite you, or a platform admin to add you to one.
          </span>
        </div>
      {/if}
      {@render children()}
    </main>
  </div>

  <div class="drawer-side z-30">
    <label for="portal-drawer" aria-label="Close navigation" class="drawer-overlay"></label>
    <aside class="w-64 min-h-full bg-base-100 border-r border-base-300 flex flex-col">
      <a href="/overview" class="flex items-center gap-2 px-5 h-16 font-semibold text-lg shrink-0">
        <LadybugMark size={26} />
        <span>ladybug</span>
      </a>

      {#if data.orgs.length > 1}
        <form method="POST" action="/org/switch" class="px-3 pb-3">
          <input type="hidden" name="redirectTo" value={path} />
          <label class="sr-only" for="org-switch">Organisation</label>
          <select
            id="org-switch"
            name="orgId"
            class="select select-sm w-full"
            onchange={(e) => (e.currentTarget.form as HTMLFormElement).requestSubmit()}
          >
            {#each data.orgs as org (org.id)}
              <option value={org.id} selected={org.id === data.activeOrg?.id}>{org.name}</option>
            {/each}
          </select>
          <noscript><button class="btn btn-xs mt-1">Switch</button></noscript>
        </form>
      {/if}

      <nav class="flex-1 overflow-y-auto px-3 pb-4">
        <ul class="menu menu-sm w-full p-0 gap-0.5">
          <li>
            <a href="/overview" class:menu-active={isActive('/overview')}>
              <Icon name="activity" size={16} /> Overview
            </a>
          </li>
          <li>
            <a href="/deliveries" class:menu-active={isActive('/deliveries')}>
              <Icon name="send" size={16} /> Deliveries
            </a>
          </li>
        </ul>

        <div class="flex items-center justify-between mt-6 mb-1 px-3">
          <a href="/projects" class="text-xs font-semibold uppercase tracking-wide opacity-60 hover:opacity-100">
            Projects
          </a>
          {#if data.can.write}
            <a href="/projects/new" class="btn btn-ghost btn-xs btn-square" aria-label="New project" title="New project">
              <Icon name="plus" size={14} />
            </a>
          {/if}
        </div>
        <ul class="menu menu-sm w-full p-0 gap-0.5">
          {#each data.projects as p (p.id)}
            <li>
              <a href="/projects/{p.slug}" class:menu-active={isActive(`/projects/${p.slug}`)} class:opacity-50={!p.active}>
                <Icon name="folder" size={16} />
                <span class="truncate">{p.name}</span>
              </a>
            </li>
          {:else}
            <li class="px-3 py-1 text-sm opacity-60">No projects yet</li>
          {/each}
        </ul>

        {#if data.can.admin}
          <ul class="menu menu-sm w-full p-0 gap-0.5 mt-6">
            <li>
              <a href="/settings/members" class:menu-active={isActive('/settings/members')}>
                <Icon name="users" size={16} /> Members
              </a>
            </li>
          </ul>
        {/if}
      </nav>

      <div class="border-t border-base-300 p-3">
        <div class="dropdown dropdown-top w-full">
          <div tabindex="0" role="button" class="btn btn-ghost btn-sm w-full justify-start h-auto py-2">
            <Icon name="user" size={16} />
            <span class="flex flex-col items-start min-w-0 text-left">
              <span class="truncate max-w-[10rem] font-medium">{data.user.name}</span>
              <span class="text-xs opacity-60 font-normal">
                {data.user.roleLabel}{#if data.activeOrg} · {data.activeOrg.name}{/if}
              </span>
            </span>
          </div>
          <ul tabindex="-1" class="dropdown-content menu menu-sm bg-base-100 border border-base-300 rounded-box w-56 shadow mb-1 z-40">
            {#if data.user.isPlatformAdmin}
              <li><a href="/admin"><Icon name="shield" size={14} /> Platform admin</a></li>
            {/if}
            <li><a href="/profile/api-keys" class:menu-active={isActive('/profile/api-keys')}><Icon name="key" size={14} /> API keys</a></li>
            <li><a href="/" ><Icon name="home" size={14} /> About Ladybug</a></li>
            <li><a href="/logout" data-sveltekit-reload><Icon name="log-out" size={14} /> Sign out</a></li>
          </ul>
        </div>
      </div>
    </aside>
  </div>
</div>

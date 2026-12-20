<!--
  Admin overview.

  Quick Actions on the left, Build Info pinned to the right — the two things an
  operator opens this page for.

  Build Info earns the right-hand column rather than a strip above the entity grid: "which
  commit is actually on this box" is the first question of every incident, and it was
  previously answerable only by SSH.

  Entity cards stay below, full width. They are this panel's distinctive content — a
  generated app's admin surface IS its data — and they grow with the blueprint, so they
  need the room a side column cannot give.
-->
<script lang="ts">
  import { Icon } from '@abeedoo/radish-components';
  import BuildInfo from '$lib/components/admin/BuildInfo.svelte';
  // App overrides for the cards below — hide an entity, or change its label or blurb,
  // without editing this generated page. Defined in src/lib/admin-config.ts, which is
  // yours; read through the resolved module so an older config without the export still
  // builds.
  import { entityCards as cardOverrides } from '$lib/admin-config.resolved';

  const byName = new Map((cardOverrides ?? []).map((c: any) => [c.name, c]));
  const isHidden = (name: string) => byName.get(name)?.hidden === true;
  // The fallback is passed in rather than written as `?? "..."` at the call site: that
  // puts `}}` immediately before Svelte's closing `}`, and Handlebars lexes the three
  // braces as a triple-stache close.
  const override = (name: string, key: 'label' | 'description', fallback: string) =>
    byName.get(name)?.[key] ?? fallback;

  let { data }: { data: any } = $props();   // narrow to PageData when you customise this page
</script>

<div class="space-y-6">
  <!--
    No title card here, deliberately.

    The layout already renders the section banner from `adminHeader` in admin-config.ts —
    "System Administration" as the page's `h1`, with "Manage and configure <app>" under
    it — on EVERY admin page. A card reading "<app> Dashboard / System overview and
    management tools for <app>" restated that, directly beneath it, and the sidebar item
    highlighted alongside already says "Overview / System overview". Three ways of saying
    the same thing, stacked, costing about a hundred pixels above the fold.

    It was also a second `h1` on a page that already had one.

    Other admin pages DO carry their own heading — an "Integrations" title, and so on — and
    those stay: they name the section you are in, which the banner does not. This page's
    heading named the application, which the banner already did.

    So the page opens on Quick Actions and Build Info, which the note above says are the
    two things an operator comes here for.
  -->

  <!--
    A fixed 24rem for Build Info rather than a third of the row. Its content has a known
    natural width — a short hash, an image ref, a `git describe` string — and as a
    fraction it was too narrow at every viewport the panel is actually used at: the
    version badge overflowed the card and "notehub:dff4d09" broke across two lines.
    Quick Actions takes whatever is left, which it can use and Build Info cannot.
  -->
  <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] items-start">
    <!-- Quick Actions + System Tools -->
    <div class="card bg-base-100 shadow-sm border border-base-300">
      <div class="card-body p-5">
        <h2 class="text-lg font-semibold mb-3">Quick Actions</h2>

        <div class="grid gap-3 sm:grid-cols-2">
          <a href="/admin/users" class="btn btn-outline justify-start gap-2 h-auto py-3">
            <Icon name="users" size={18} />
            <span class="flex-1 text-left">Manage Users</span>
            <span class="badge badge-ghost badge-sm">{data.counts['users'] ?? 0}</span>
          </a>
          <a href="/admin/roles" class="btn btn-outline justify-start gap-2 h-auto py-3">
            <Icon name="shield" size={18} />
            <span class="flex-1 text-left">Roles &amp; Permissions</span>
            <span class="badge badge-ghost badge-sm">{data.counts['roles'] ?? 0}</span>
          </a>
          <a href="/admin/settings" class="btn btn-outline justify-start gap-2 h-auto py-3">
            <Icon name="settings" size={18} />
            <span class="flex-1 text-left">Settings</span>
            <span class="badge badge-ghost badge-sm">{data.counts['settings'] ?? 0}</span>
          </a>
          <a href="/admin/integrations" class="btn btn-outline justify-start gap-2 h-auto py-3">
            <Icon name="link" size={18} />
            <span class="flex-1 text-left">Integrations</span>
          </a>
          <a href="/admin/content" class="btn btn-outline justify-start gap-2 h-auto py-3">
            <Icon name="database" size={18} />
            <span class="flex-1 text-left">Content</span>
          </a>
          <a href="/admin/system/mock" class="btn btn-outline justify-start gap-2 h-auto py-3">
            <Icon name="package" size={18} />
            <span class="flex-1 text-left">Sample Data</span>
          </a>
        </div>

        <div class="divider my-4"></div>

        <h2 class="text-lg font-semibold mb-1">System Tools</h2>
        <div class="flex flex-col">
          <a href="/admin/jobs"
             class="flex items-center gap-3 py-2.5 px-2 -mx-2 rounded-lg hover:bg-base-200 transition-colors">
            <Icon name="clock" size={18} class="opacity-70 shrink-0" />
            <span class="min-w-0">
              <span class="block text-sm font-medium leading-tight">Jobs</span>
              <span class="block text-xs opacity-60 leading-snug">Background jobs and schedules</span>
            </span>
          </a>
          <a href="/admin/logs"
             class="flex items-center gap-3 py-2.5 px-2 -mx-2 rounded-lg hover:bg-base-200 transition-colors">
            <Icon name="list" size={18} class="opacity-70 shrink-0" />
            <span class="min-w-0">
              <span class="block text-sm font-medium leading-tight">Logs</span>
              <span class="block text-xs opacity-60 leading-snug">System activity logs</span>
            </span>
          </a>
          <a href="/admin/health"
             class="flex items-center gap-3 py-2.5 px-2 -mx-2 rounded-lg hover:bg-base-200 transition-colors">
            <Icon name="activity" size={18} class="opacity-70 shrink-0" />
            <span class="min-w-0">
              <span class="block text-sm font-medium leading-tight">Health</span>
              <span class="block text-xs opacity-60 leading-snug">Service and database status</span>
            </span>
          </a>
          <a href="/docs"
             class="flex items-center gap-3 py-2.5 px-2 -mx-2 rounded-lg hover:bg-base-200 transition-colors">
            <Icon name="file-text" size={18} class="opacity-70 shrink-0" />
            <span class="min-w-0">
              <span class="block text-sm font-medium leading-tight">Documentation</span>
              <span class="block text-xs opacity-60 leading-snug">API and entity reference</span>
            </span>
          </a>
        </div>
      </div>
    </div>

    <!-- What is deployed right now. -->
    <BuildInfo info={data.buildInfo ?? {}} />
  </div>

  <div>
    <h2 class="text-lg font-semibold mb-3">Data Management</h2>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {#if !isHidden('Org')}
      <a href="/admin/data/orgs" class="card bg-base-100 shadow-sm hover:shadow-md transition-shadow">
        <div class="card-body p-5">
          <div class="flex items-center justify-between">
            <h3 class="card-title text-base">{override('Org', 'label', "Organisation")}</h3>
            <div class="badge badge-ghost">{data.counts['orgs'] ?? 0}</div>
          </div>
          <p class="text-sm text-base-content/60 mt-1">{override('Org', 'description', "A walled-off organisation. Everything below belongs to exactly one.")}</p>
          <div class="card-actions justify-end mt-2">
            <span class="text-xs text-primary font-medium">Manage &rarr;</span>
          </div>
        </div>
      </a>
      {/if}
      {#if !isHidden('Project')}
      <a href="/admin/data/projects" class="card bg-base-100 shadow-sm hover:shadow-md transition-shadow">
        <div class="card-body p-5">
          <div class="flex items-center justify-between">
            <h3 class="card-title text-base">{override('Project', 'label', "Project")}</h3>
            <div class="badge badge-ghost">{data.counts['projects'] ?? 0}</div>
          </div>
          <p class="text-sm text-base-content/60 mt-1">{override('Project', 'description', "A product or app reporting into one tracker project")}</p>
          <div class="card-actions justify-end mt-2">
            <span class="text-xs text-primary font-medium">Manage &rarr;</span>
          </div>
        </div>
      </a>
      {/if}
      {#if !isHidden('Backend')}
      <a href="/admin/data/backends" class="card bg-base-100 shadow-sm hover:shadow-md transition-shadow">
        <div class="card-body p-5">
          <div class="flex items-center justify-between">
            <h3 class="card-title text-base">{override('Backend', 'label', "Backend")}</h3>
            <div class="badge badge-ghost">{data.counts['backends'] ?? 0}</div>
          </div>
          <p class="text-sm text-base-content/60 mt-1">{override('Backend', 'description', "The issue tracker a project files into, with its credentials. Optional when a...")}</p>
          <div class="card-actions justify-end mt-2">
            <span class="text-xs text-primary font-medium">Manage &rarr;</span>
          </div>
        </div>
      </a>
      {/if}
      {#if !isHidden('Channel')}
      <a href="/admin/data/channels" class="card bg-base-100 shadow-sm hover:shadow-md transition-shadow">
        <div class="card-body p-5">
          <div class="flex items-center justify-between">
            <h3 class="card-title text-base">{override('Channel', 'label', "Channel")}</h3>
            <div class="badge badge-ghost">{data.counts['channels'] ?? 0}</div>
          </div>
          <p class="text-sm text-base-content/60 mt-1">{override('Channel', 'description', "A chat or webhook a project's reports go to: Slack, Discord, Telegram or a si...")}</p>
          <div class="card-actions justify-end mt-2">
            <span class="text-xs text-primary font-medium">Manage &rarr;</span>
          </div>
        </div>
      </a>
      {/if}
      {#if !isHidden('ClientKey')}
      <a href="/admin/data/client-keys" class="card bg-base-100 shadow-sm hover:shadow-md transition-shadow">
        <div class="card-body p-5">
          <div class="flex items-center justify-between">
            <h3 class="card-title text-base">{override('ClientKey', 'label', "Client key")}</h3>
            <div class="badge badge-ghost">{data.counts['client-keys'] ?? 0}</div>
          </div>
          <p class="text-sm text-base-content/60 mt-1">{override('ClientKey', 'description', "A public key a client (web, app, agent, CLI) uses to file reports into a proj...")}</p>
          <div class="card-actions justify-end mt-2">
            <span class="text-xs text-primary font-medium">Manage &rarr;</span>
          </div>
        </div>
      </a>
      {/if}
      {#if !isHidden('RoutingRule')}
      <a href="/admin/data/routing-rules" class="card bg-base-100 shadow-sm hover:shadow-md transition-shadow">
        <div class="card-body p-5">
          <div class="flex items-center justify-between">
            <h3 class="card-title text-base">{override('RoutingRule', 'label', "Routing rule")}</h3>
            <div class="badge badge-ghost">{data.counts['routing-rules'] ?? 0}</div>
          </div>
          <p class="text-sm text-base-content/60 mt-1">{override('RoutingRule', 'description', "Ordered rule that adds labels, an assignee or a title prefix to matching reports")}</p>
          <div class="card-actions justify-end mt-2">
            <span class="text-xs text-primary font-medium">Manage &rarr;</span>
          </div>
        </div>
      </a>
      {/if}
      {#if !isHidden('Delivery')}
      <a href="/admin/data/deliveries" class="card bg-base-100 shadow-sm hover:shadow-md transition-shadow">
        <div class="card-body p-5">
          <div class="flex items-center justify-between">
            <h3 class="card-title text-base">{override('Delivery', 'label', "Delivery")}</h3>
            <div class="badge badge-ghost">{data.counts['deliveries'] ?? 0}</div>
          </div>
          <p class="text-sm text-base-content/60 mt-1">{override('Delivery', 'description', "Metadata for one received report and what happened to it. Never holds descrip...")}</p>
          <div class="card-actions justify-end mt-2">
            <span class="text-xs text-primary font-medium">Manage &rarr;</span>
          </div>
        </div>
      </a>
      {/if}
      {#if !isHidden('PendingReport')}
      <a href="/admin/data/pending-reports" class="card bg-base-100 shadow-sm hover:shadow-md transition-shadow">
        <div class="card-body p-5">
          <div class="flex items-center justify-between">
            <h3 class="card-title text-base">{override('PendingReport', 'label', "Pending report")}</h3>
            <div class="badge badge-ghost">{data.counts['pending-reports'] ?? 0}</div>
          </div>
          <p class="text-sm text-base-content/60 mt-1">{override('PendingReport', 'description', "Encrypted report content held only while the tracker is unreachable; deleted ...")}</p>
          <div class="card-actions justify-end mt-2">
            <span class="text-xs text-primary font-medium">Manage &rarr;</span>
          </div>
        </div>
      </a>
      {/if}
    </div>
  </div>
</div>

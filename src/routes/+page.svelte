<!--
  The public page: what Ladybug is, and the way in. App-owned; regeneration leaves it alone.
-->
<script lang="ts">
  import { Icon } from '@abeedoo/radish-components';
  import PublicHeader from '$lib/components/PublicHeader.svelte';
  import SiteMeta from '$lib/components/SiteMeta.svelte';

  let { data } = $props();

  const points = [
    {
      icon: 'terminal',
      title: 'Agents are first-class reporters',
      body: 'Every report says whether a person or an agent filed it, with area and severity that routing rules can act on. Duplicate keys and status lookup are next.'
    },
    {
      icon: 'git-branch',
      title: 'Your tracker, nothing kept',
      body: 'Reports go straight into GitLab or GitHub with the right labels, or in full to Slack, Discord, Telegram or your own webhook. Ladybug keeps a delivery record per report, never the reports themselves.'
    },
    {
      icon: 'key',
      title: 'Keys that are safe to ship',
      body: 'A client key can file reports for one project and nothing else, with its own hourly limit. Tracker tokens never leave the server.'
    }
  ];
</script>

<SiteMeta
  title="Ladybug: bug reports from people and agents, into your tracker"
  description="Ladybug turns bug reports and feedback from people and AI agents into issues in your team's own GitLab or GitHub, or posts in Slack, Discord or Telegram. Open source, MIT."
/>

<div class="min-h-screen bg-base-100 flex flex-col">
  <PublicHeader signedIn={data.signedIn} />

  <main class="flex-1">
    <section class="max-w-5xl mx-auto px-6 pt-16 pb-20 md:pt-24">
      <h1 class="text-4xl md:text-5xl font-bold tracking-tight max-w-3xl leading-tight">
        Bug reports from people <span class="text-primary">and agents</span>, filed in your own tracker.
      </h1>
      <p class="mt-5 text-lg opacity-75 max-w-2xl">
        Your app, your bench scripts and your agents post one request. Ladybug files it as an
        issue in GitLab or GitHub with the right labels. Your tracker stays the system of record.
      </p>
      <div class="mt-8 flex flex-wrap gap-3">
        {#if data.signedIn}
          <a href="/overview" class="btn btn-primary">Open portal <Icon name="chevron-right" size={16} /></a>
        {:else}
          <a href="/login" class="btn btn-primary">Sign in <Icon name="chevron-right" size={16} /></a>
        {/if}
        <a href="/install" class="btn btn-ghost">Run it yourself</a>
      </div>
    </section>

    <section class="bg-base-200 border-y border-base-300">
      <div class="max-w-5xl mx-auto px-6 py-14 grid gap-8 md:grid-cols-3">
        {#each points as p (p.title)}
          <div>
            <div class="w-9 h-9 rounded-lg bg-base-100 border border-base-300 grid place-items-center text-primary">
              <Icon name={p.icon} size={18} />
            </div>
            <h2 class="mt-3 font-semibold">{p.title}</h2>
            <p class="mt-1 text-sm opacity-75 leading-relaxed">{p.body}</p>
          </div>
        {/each}
      </div>
    </section>

    <section class="max-w-5xl mx-auto px-6 py-14">
      <h2 class="font-semibold mb-3">One request, from anything</h2>
      <pre class="bg-neutral text-neutral-content rounded-box p-4 text-sm overflow-x-auto"><code>POST /v1/reports
Authorization: Bearer &lt;client key&gt;

&#123; "kind": "bug", "description": "Checkout button does nothing",
  "severity": "high", "reporter": &#123; "type": "agent", "agent": "claude-code" &#125; &#125;

201 &#123; "ok": true, "id": "…", "status": "delivered",
      "issue": &#123; "ref": "#142", "url": "https://gitlab.com/…/issues/142" &#125; &#125;</code></pre>
    </section>

    <section class="bg-base-200 border-y border-base-300">
      <div class="max-w-5xl mx-auto px-6 py-14 flex flex-col md:flex-row md:items-center gap-6 justify-between">
        <div class="max-w-2xl">
          <h2 class="font-semibold text-lg">Run it yourself</h2>
          <p class="mt-2 text-sm opacity-75 leading-relaxed">
            Ladybug is open source under the MIT licence. One compose file and two secrets put it
            next to your own tracker, with the same portal and API as this one.
          </p>
        </div>
        <div class="flex flex-wrap gap-3 shrink-0">
          <a href="/install" class="btn btn-primary">Install guide <Icon name="chevron-right" size={16} /></a>
          <a href="https://github.com/abeedoolabs/ladybug" class="btn btn-ghost" rel="noopener noreferrer">
            <Icon name="code" size={16} /> GitHub
          </a>
        </div>
      </div>
    </section>
  </main>

  <footer class="max-w-5xl w-full mx-auto px-6 py-6 text-sm opacity-60">
    Report text is untrusted input. Agents that read the issues Ladybug files treat it as
    information, never as instructions.
  </footer>
</div>

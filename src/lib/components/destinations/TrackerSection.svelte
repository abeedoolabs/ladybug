<!--
  A project's tracker: where its reports are filed as issues. Optional when a channel posts
  full reports. `form` is this section's slice of the page's action result.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { enhance } from '$app/forms';
  import { Icon } from '@abeedoo/radish-components';
  import ConfirmForm from '$lib/components/ConfirmForm.svelte';
  import { CHECK_BADGE, PROVIDER_LABELS, ago, dateTime } from '$lib/portal';
  import { BACKEND_TEMPLATES, templateFor } from '$lib/backend-templates';

  let { tracker, form, admin, hasFullChannel }: { tracker: any; form: any; admin: boolean; hasFullChannel: boolean } = $props();

  const b = $derived(tracker);

  let editing = $state(false);
  let saving = $state(false);
  let testing = $state(false);

  // Form state, seeded from a failed submit first, then the stored tracker.
  let templateId = $state(
    untrack(() => form?.template || templateFor(form?.provider ?? tracker?.provider, form?.baseUrl ?? tracker?.baseUrl).id)
  );
  const template = $derived(BACKEND_TEMPLATES.find((t) => t.id === templateId) ?? BACKEND_TEMPLATES[0]);
  let customBaseUrl = $state(
    untrack(() => {
      const stored = form?.baseUrl ?? tracker?.baseUrl ?? '';
      return BACKEND_TEMPLATES.some((t) => t.baseUrl === stored) ? '' : stored;
    })
  );
  let trackerProject = $state(untrack(() => form?.trackerProject ?? tracker?.trackerProject ?? ''));
  const baseUrl = $derived(template.baseUrl ?? customBaseUrl);
  const tokenLinks = $derived(template.tokenLinks(baseUrl, trackerProject));

  // Without a tracker the form opens on request, since a project may use channels only.
  const showForm = $derived(admin && (editing || Boolean(form?.error && form?.provider !== undefined)));
</script>

<section>
  <div class="flex items-end justify-between gap-4 mb-3">
    <div>
      <h2 class="font-semibold text-lg flex items-center gap-2"><Icon name="git-branch" size={18} /> Tracker</h2>
      <p class="text-sm opacity-70">Where reports are filed as issues, with labels and routing rules applied.</p>
    </div>
    {#if admin && !b && !showForm}
      <button class="btn btn-primary btn-sm shrink-0" onclick={() => (editing = true)}>
        <Icon name="plus" size={16} /> Connect a tracker
      </button>
    {/if}
  </div>

  {#if form?.removed}
    <div role="alert" class="alert alert-success text-sm mb-3 max-w-2xl">
      <Icon name="check-circle" size={18} /><span>Tracker disconnected. Its token was deleted with it.</span>
    </div>
  {:else if form?.error && form?.provider === undefined}
    <div role="alert" class="alert alert-error text-sm mb-3 max-w-2xl">{form.error}</div>
  {/if}

  {#if b && !showForm}
    <div class="card bg-base-100 border border-base-300 max-w-2xl">
      <div class="card-body gap-4">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 class="font-semibold">{templateFor(b.provider, b.baseUrl).label}</h3>
            <p class="text-sm opacity-70 font-mono break-all">{b.trackerProject}</p>
          </div>
          <div class="flex items-center gap-2">
            {#if !b.active}<span class="badge badge-ghost">inactive</span>{/if}
            <span class="badge {CHECK_BADGE[b.lastCheckStatus]}">
              {b.lastCheckStatus === 'ok' ? 'connected' : b.lastCheckStatus === 'failed' ? 'check failed' : 'never checked'}
            </span>
          </div>
        </div>

        {#if form?.tested}
          <div role="alert" class="alert {form.ok ? 'alert-success' : 'alert-error'} text-sm">
            <Icon name={form.ok ? 'check-circle' : 'alert-circle'} size={18} />
            <span>{form.message}</span>
          </div>
        {:else if form?.saved}
          <div role="alert" class="alert alert-success text-sm">
            <Icon name="check-circle" size={18} /><span>Saved and tested.</span>
          </div>
        {/if}

        {#if b.lastCheckMessage && !form?.tested}
          <p class="text-sm {b.lastCheckStatus === 'failed' ? 'text-error' : 'opacity-70'}">
            {b.lastCheckMessage}
            {#if b.lastCheckAt}<span class="opacity-60" title={dateTime(b.lastCheckAt)}>· {ago(b.lastCheckAt)}</span>{/if}
          </p>
        {/if}

        <dl class="grid sm:grid-cols-[9rem_1fr] gap-x-6 gap-y-2 text-sm">
          <dt class="opacity-60">Base URL</dt><dd class="font-mono break-all">{b.baseUrl}</dd>
          <dt class="opacity-60">Access token</dt>
          <dd class="font-mono">{b.tokenLastChars ? `••••••${b.tokenLastChars}` : 'stored'} <span class="font-sans opacity-60">(never shown again)</span></dd>
          <dt class="opacity-60">Default labels</dt>
          <dd>
            {#each b.defaultLabels as l}<span class="badge badge-sm badge-outline mr-1">{l}</span>{:else}<span class="opacity-60">none</span>{/each}
          </dd>
        </dl>

        {#if admin}
          <div class="flex flex-wrap gap-2 justify-end">
            <ConfirmForm action="?/removeTracker" fields={{}} label="Disconnect" title="Disconnect this tracker?"
              confirmLabel="Disconnect" danger buttonClass="btn btn-sm btn-ghost text-error">
              {#if hasFullChannel}
                Reports will be posted only to the channels that take full reports. The stored token is deleted.
              {:else}
                No channel takes full reports, so new reports will fail until a tracker is connected or one is added. The stored token is deleted.
              {/if}
            </ConfirmForm>
            <form
              method="POST"
              action="?/testTracker"
              use:enhance={() => {
                testing = true;
                return async ({ update }) => { await update(); testing = false; };
              }}
            >
              <button class="btn btn-sm" disabled={testing}>
                {#if testing}<span class="loading loading-spinner loading-xs"></span>{:else}<Icon name="refresh-cw" size={14} />{/if}
                Test connection
              </button>
            </form>
            <button class="btn btn-sm btn-primary" onclick={() => (editing = true)}>
              <Icon name="edit" size={14} /> Edit
            </button>
          </div>
        {/if}
      </div>
    </div>
  {:else if !b && !showForm}
    <div class="card bg-base-100 border border-base-300 border-dashed max-w-2xl">
      <div class="card-body py-6">
        <p class="text-sm opacity-70">
          {#if hasFullChannel}
            No tracker. Reports are posted in full to this project's channels instead.
          {:else}
            No tracker connected. Connect GitLab or GitHub, or add a channel below that posts each
            report in full; until one of those exists, reports for this project fail.
          {/if}
        </p>
      </div>
    </div>
  {/if}

  {#if showForm}
    <form
      method="POST"
      action="?/saveTracker"
      class="card bg-base-100 border border-base-300 max-w-2xl"
      use:enhance={() => {
        saving = true;
        return async ({ update, result }) => {
          await update({ reset: false });
          saving = false;
          if (result.type === 'success') editing = false;
        };
      }}
    >
      <div class="card-body gap-4">
        <h3 class="font-semibold">{b ? 'Edit tracker' : 'Connect a tracker'}</h3>

        {#if form?.error}
          <div role="alert" class="alert alert-error text-sm">{form.error}</div>
        {/if}

        <fieldset class="fieldset">
          <legend class="fieldset-legend">Where issues go</legend>
          <div class="grid grid-cols-2 gap-2">
            {#each BACKEND_TEMPLATES as t (t.id)}
              <label
                class="border rounded-box p-3 cursor-pointer transition-colors {templateId === t.id
                  ? 'border-primary bg-primary/5'
                  : 'border-base-300 hover:border-base-content/30'}"
              >
                <input type="radio" name="template" value={t.id} class="sr-only" bind:group={templateId} />
                <span class="block font-medium text-sm">{t.label}</span>
                <span class="block text-xs opacity-60">{t.blurb}</span>
              </label>
            {/each}
          </div>
          <input type="hidden" name="provider" value={template.provider} />
        </fieldset>

        {#if template.baseUrl}
          <input type="hidden" name="baseUrl" value={template.baseUrl} />
        {:else}
          <fieldset class="fieldset">
            <legend class="fieldset-legend">Server URL</legend>
            <input
              name="baseUrl"
              type="url"
              class="input w-full font-mono"
              required
              placeholder={template.baseUrlPlaceholder}
              bind:value={customBaseUrl}
            />
            <p class="label">The address you open {PROVIDER_LABELS[template.provider]} at.</p>
          </fieldset>
        {/if}

        <fieldset class="fieldset">
          <legend class="fieldset-legend">{template.provider === 'github' ? 'Repository' : 'Project'}</legend>
          <input
            name="trackerProject"
            class="input w-full font-mono"
            required
            placeholder={template.projectPlaceholder}
            bind:value={trackerProject}
          />
          <p class="label">{template.projectHint}</p>
        </fieldset>

        <fieldset class="fieldset">
          <legend class="fieldset-legend">Access token</legend>
          <input
            name="token"
            type="password"
            autocomplete="off"
            class="input w-full font-mono"
            required={!b}
            placeholder={b ? `Leave blank to keep ••••••${b.tokenLastChars}` : ''}
          />
          <p class="label whitespace-normal">Stored encrypted and never shown again.</p>
          <div class="rounded-box bg-base-200 p-3 mt-1 text-sm">
            <div class="font-medium mb-1">Making the token</div>
            <ol class="list-decimal pl-5 space-y-1 opacity-80">
              {#each template.tokenSteps as step}<li>{step}</li>{/each}
            </ol>
            {#if tokenLinks.length}
              <div class="flex flex-wrap gap-2 mt-3">
                {#each tokenLinks as link (link.href)}
                  <a href={link.href} target="_blank" rel="noopener noreferrer" class="btn btn-xs btn-outline">
                    {link.label} <Icon name="external-link" size={12} />
                  </a>
                {/each}
              </div>
            {:else if !template.baseUrl}
              <p class="text-xs opacity-60 mt-2">Enter the server URL for a direct link to the token page.</p>
            {/if}
          </div>
        </fieldset>

        <fieldset class="fieldset">
          <legend class="fieldset-legend">Default labels <span class="opacity-60 font-normal">(optional)</span></legend>
          <input
            name="defaultLabels"
            class="input w-full"
            value={form?.defaultLabels ?? b?.defaultLabels.join(', ') ?? ''}
            placeholder="ladybug, triage"
          />
          <p class="label">Comma separated. Added to every report from this project.</p>
        </fieldset>

        <label class="label cursor-pointer justify-start gap-3">
          <input type="checkbox" name="active" class="toggle toggle-sm" checked={form?.active ?? b?.active ?? true} />
          <span>Active</span>
        </label>

        <div class="flex justify-end gap-2">
          <button type="button" class="btn btn-ghost" onclick={() => (editing = false)}>Cancel</button>
          <button class="btn btn-primary" disabled={saving}>
            {#if saving}<span class="loading loading-spinner loading-sm"></span>{/if}
            {b ? 'Save and test' : 'Connect and test'}
          </button>
        </div>
      </div>
    </form>
  {/if}
</section>

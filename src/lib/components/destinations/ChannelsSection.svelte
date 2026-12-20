<!--
  A project's channels: Slack, Discord, Telegram and webhooks. Each posts the full report or a
  one-line alert with the issue link. `form` is this section's slice of the action result.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { enhance } from '$app/forms';
  import { Icon } from '@abeedoo/radish-components';
  import ConfirmForm from '$lib/components/ConfirmForm.svelte';
  import { CHECK_BADGE, ago, dateTime } from '$lib/portal';
  import { CHANNEL_KIND_INFO, kindInfo } from '$lib/channel-kinds';

  let { channels, form, admin, hasTracker }: { channels: any[]; form: any; admin: boolean; hasTracker: boolean } = $props();

  // null = closed, '' = new channel, otherwise the id being edited.
  let editing = $state<string | null>(untrack(() => (form?.channel ? form.channel.id || '' : null)));
  let saving = $state(false);
  let testing = $state('');
  let copied = $state(false);

  let newKind = $state<string>(untrack(() => form?.channel?.kind ?? 'slack'));
  // What the open form posts; it decides which toggles make sense.
  let content = $state<string>(untrack(() => form?.channel?.content ?? (hasTracker ? 'alert' : 'full')));

  function valuesFor(id: string) {
    if (form?.channel && (form.channel.id || '') === id) return form.channel as any;
    return (
      channels.find((c) => c.id === id) ?? {
        id: '', name: '', kind: newKind, content: hasTracker ? 'alert' : 'full', chatId: '',
        onDelivered: true, onFailed: true, active: true, urlLastChars: '', secretLastChars: ''
      }
    );
  }

  function open(id: string) {
    editing = id;
    content = valuesFor(id).content;
  }

  function submitting() {
    saving = true;
    return async ({ update, result }: any) => {
      await update({ reset: false });
      saving = false;
      if (result.type === 'success') editing = null;
    };
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
      setTimeout(() => (copied = false), 2000);
    } catch {
      /* the field is selectable */
    }
  }

  const sends = (c: any) =>
    c.content === 'full'
      ? ['each report in full', c.onFailed && 'failures'].filter(Boolean).join(' and ')
      : [c.onDelivered && 'filed reports', c.onFailed && 'failures'].filter(Boolean).join(' and ');
</script>

{#snippet channelForm(v: any, kindKey: string)}
  {@const k = kindInfo(kindKey)}
  <form method="POST" action="?/saveChannel" use:enhance={submitting} class="flex flex-col gap-3">
    <input type="hidden" name="id" value={v.id ?? ''} />
    <input type="hidden" name="kind" value={k.key} />
    {#if form?.error && form?.channel && (form.channel.id || '') === (v.id ?? '')}
      <div role="alert" class="alert alert-error text-sm">{form.error}</div>
    {/if}

    <div class="rounded-box bg-base-200 p-3 text-sm">
      <div class="font-medium mb-1">Setting up {k.label}</div>
      <ol class="list-decimal pl-5 space-y-1 opacity-80">
        {#each k.steps as step}<li>{step}</li>{/each}
      </ol>
      {#if k.docs}
        <a href={k.docs.href} target="_blank" rel="noopener noreferrer" class="btn btn-xs btn-outline mt-2">
          {k.docs.label} <Icon name="external-link" size={12} />
        </a>
      {/if}
    </div>

    <label class="flex flex-col gap-1">
      <span class="text-sm font-medium">Name</span>
      <input name="name" class="input w-full" required maxlength="80" value={v.name} placeholder={k.key === 'webhook' ? 'n8n triage flow' : '#bugs'} />
    </label>

    {#if k.url}
      <label class="flex flex-col gap-1">
        <span class="text-sm font-medium">{k.key === 'webhook' ? 'Webhook URL' : `${k.label} webhook URL`}</span>
        <input
          name="url"
          type="url"
          autocomplete="off"
          class="input w-full font-mono text-sm"
          required={!v.id}
          placeholder={v.id && v.urlLastChars ? `Leave blank to keep …${v.urlLastChars}` : k.urlPlaceholder}
        />
        <span class="text-xs opacity-60">Stored encrypted and never shown again: anyone with this URL can post to it.</span>
      </label>
    {/if}

    {#if k.botToken}
      <label class="flex flex-col gap-1">
        <span class="text-sm font-medium">Bot token</span>
        <input
          name="secret"
          type="password"
          autocomplete="off"
          class="input w-full font-mono text-sm"
          required={!v.id}
          placeholder={v.id && v.secretLastChars ? `Leave blank to keep …${v.secretLastChars}` : '123456789:AA…'}
        />
        <span class="text-xs opacity-60">Stored encrypted and never shown again.</span>
      </label>
    {/if}

    {#if k.chatId}
      <label class="flex flex-col gap-1">
        <span class="text-sm font-medium">Chat ID</span>
        <input name="chatId" class="input w-full font-mono text-sm" required value={v.chatId} placeholder="-1001234567890 or @channelname" />
      </label>
    {/if}

    <fieldset class="flex flex-col gap-2">
      <legend class="text-sm font-medium mb-1">What to post</legend>
      <div class="grid sm:grid-cols-2 gap-2">
        <label class="border rounded-box p-3 cursor-pointer {content === 'full' ? 'border-primary bg-primary/5' : 'border-base-300'}">
          <input type="radio" name="content" value="full" class="sr-only" bind:group={content} />
          <span class="block font-medium text-sm">Each report in full</span>
          <span class="block text-xs opacity-60">
            Description, context and labels. {k.files}
            {hasTracker ? 'Posted after the issue is filed, with its link.' : 'With no tracker, this channel is where reports live.'}
          </span>
        </label>
        <label class="border rounded-box p-3 cursor-pointer {content === 'alert' ? 'border-primary bg-primary/5' : 'border-base-300'}">
          <input type="radio" name="content" value="alert" class="sr-only" bind:group={content} />
          <span class="block font-medium text-sm">An alert with the issue link</span>
          <span class="block text-xs opacity-60">Title, kind, severity and reporter. Never the description, screenshot or attachments.</span>
        </label>
      </div>
    </fieldset>

    <div class="flex flex-wrap gap-x-6 gap-y-2 text-sm">
      {#if content === 'alert'}
        <label class="label cursor-pointer gap-2">
          <input type="checkbox" name="onDelivered" class="checkbox checkbox-sm" checked={v.onDelivered} /> When a report is filed
        </label>
      {/if}
      <label class="label cursor-pointer gap-2">
        <input type="checkbox" name="onFailed" class="checkbox checkbox-sm" checked={v.onFailed} />
        {content === 'full' ? 'Also say when filing fails' : 'When filing fails'}
      </label>
      <label class="label cursor-pointer gap-2">
        <input type="checkbox" name="active" class="toggle toggle-sm" checked={v.active} /> Active
      </label>
    </div>

    <div class="flex justify-end gap-2">
      <button type="button" class="btn btn-ghost btn-sm" onclick={() => (editing = null)}>Cancel</button>
      <button class="btn btn-primary btn-sm" disabled={saving}>
        {#if saving}<span class="loading loading-spinner loading-xs"></span>{/if}
        {v.id ? 'Save' : 'Add channel'}
      </button>
    </div>
  </form>
{/snippet}

<section>
  <div class="flex items-end justify-between gap-4 mb-3">
    <div>
      <h2 class="font-semibold text-lg flex items-center gap-2"><Icon name="message-circle" size={18} /> Channels</h2>
      <p class="text-sm opacity-70 max-w-2xl">
        Slack, Discord, Telegram or your own webhook. Each posts every report in full, or an alert
        with the issue link.
      </p>
    </div>
    {#if admin && editing === null}
      <button class="btn btn-primary btn-sm shrink-0" onclick={() => open('')}>
        <Icon name="plus" size={16} /> Add channel
      </button>
    {/if}
  </div>

  {#if form?.revealed}
    <div class="card bg-base-100 border-2 border-primary mb-4">
      <div class="card-body gap-3 p-4">
        <h3 class="font-semibold flex items-center gap-2">
          <Icon name="key" size={16} /> Signing secret for {form.revealed.name}{form.revealed.rotated ? ' (new)' : ''}
        </h3>
        <p class="text-sm">
          Put this in the receiver to check the <span class="font-mono">Ladybug-Signature</span> header.
          <strong>It is shown only now.</strong>
          {#if form.revealed.rotated}The old secret stopped working when this one was made.{/if}
        </p>
        <div class="join w-full">
          <input class="input join-item w-full font-mono text-sm" readonly value={form.revealed.secret}
            aria-label="Signing secret" onfocus={(e) => e.currentTarget.select()} />
          <button class="btn join-item" onclick={() => copy(form.revealed.secret)}>
            <Icon name={copied ? 'check' : 'copy'} size={16} /> {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
    </div>
  {/if}

  {#if form?.error && !form?.channel}
    <div role="alert" class="alert alert-error mb-4 text-sm">{form.error}</div>
  {/if}

  {#if editing === ''}
    <div class="card bg-base-100 border border-base-300 mb-4">
      <div class="card-body p-4 gap-4">
        <h3 class="font-semibold">New channel</h3>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {#each CHANNEL_KIND_INFO as k (k.key)}
            <button
              type="button"
              class="text-left border rounded-box p-3 transition-colors {newKind === k.key
                ? 'border-primary bg-primary/5'
                : 'border-base-300 hover:border-base-content/30'}"
              onclick={() => (newKind = k.key)}
              aria-pressed={newKind === k.key}
            >
              <span class="block font-medium text-sm">{k.label}</span>
              <span class="block text-xs opacity-60">{k.blurb}</span>
            </button>
          {/each}
        </div>
        {#key newKind}
          {@render channelForm(valuesFor(''), newKind)}
        {/key}
      </div>
    </div>
  {/if}

  {#if channels.length === 0 && editing !== ''}
    <div class="card bg-base-100 border border-base-300 border-dashed">
      <div class="card-body py-6">
        <p class="text-sm opacity-70 max-w-xl">No channels.</p>
      </div>
    </div>
  {:else if channels.length}
    <ul class="card bg-base-100 border border-base-300 divide-y divide-base-300">
      {#each channels as c (c.id)}
        <li class="p-4" class:opacity-60={!c.active}>
          {#if editing === c.id}
            {@render channelForm(valuesFor(c.id), c.kind)}
          {:else}
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-medium">{c.name}</span>
                  <span class="badge badge-sm badge-ghost">{kindInfo(c.kind).label}</span>
                  <span class="badge badge-sm {c.content === 'full' ? 'badge-primary badge-outline' : 'badge-ghost'}">
                    {c.content === 'full' ? 'full reports' : 'alerts'}
                  </span>
                  {#if !c.active}<span class="badge badge-sm badge-ghost">inactive</span>{/if}
                  <span class="badge badge-sm {CHECK_BADGE[c.lastStatus]}">
                    {c.lastStatus === 'ok' ? 'last send ok' : c.lastStatus === 'failed' ? 'last send failed' : 'never sent'}
                  </span>
                </div>
                <div class="text-xs opacity-70 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  <span>{sends(c)}</span>
                  {#if c.kind === 'telegram'}<span class="font-mono">chat {c.chatId}</span>{/if}
                  {#if c.urlLastChars}<span class="font-mono">URL …{c.urlLastChars}</span>{/if}
                  {#if c.lastAt}<span title={dateTime(c.lastAt)}>sent {ago(c.lastAt)}</span>{/if}
                </div>
                {#if form?.tested === c.id}
                  <p class="text-sm mt-2 {form.ok ? 'text-success' : 'text-error'}">{form.message}</p>
                {:else if c.lastStatus === 'failed' && c.lastMessage}
                  <p class="text-sm mt-2 text-error">{c.lastMessage}</p>
                {/if}
              </div>
              {#if admin}
                <div class="flex items-center gap-1 shrink-0">
                  <form
                    method="POST"
                    action="?/testChannel"
                    use:enhance={() => {
                      testing = c.id;
                      return async ({ update }) => { await update(); testing = ''; };
                    }}
                  >
                    <input type="hidden" name="id" value={c.id} />
                    <button class="btn btn-xs" disabled={testing === c.id}>
                      {#if testing === c.id}<span class="loading loading-spinner loading-xs"></span>{:else}<Icon name="send" size={12} />{/if}
                      Send test
                    </button>
                  </form>
                  <button class="btn btn-xs btn-ghost" onclick={() => open(c.id)}>Edit</button>
                  {#if c.kind === 'webhook'}
                    <ConfirmForm action="?/rotateSecret" fields={{ id: c.id }} label="New secret" title="Replace the signing secret?"
                      confirmLabel="Replace" buttonClass="btn btn-xs btn-ghost">
                      The receiver must be updated with the new secret, or it will reject Ladybug's requests.
                    </ConfirmForm>
                  {/if}
                  <ConfirmForm action="?/removeChannel" fields={{ id: c.id }} label="Delete" title="Delete {c.name}?"
                    confirmLabel="Delete" danger buttonClass="btn btn-xs btn-ghost text-error">
                    Nothing more is sent to this channel.
                  </ConfirmForm>
                </div>
              {/if}
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

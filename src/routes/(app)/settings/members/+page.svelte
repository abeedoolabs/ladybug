<script lang="ts">
  import { enhance } from '$app/forms';
  import { Icon } from '@abeedoo/radish-components';
  import ConfirmForm from '$lib/components/ConfirmForm.svelte';
  import { ago } from '$lib/portal';

  let { data, form } = $props();
  let sending = $state(false);
  let copied = $state(false);

  const roleLabel = (roles: string[]) => {
    const known = roles.find((r) => ['ADMIN', 'ORG_ADMIN', 'MEMBER', 'VIEWER'].includes(r));
    return known === 'ADMIN' ? 'Platform admin' : (data.roleOptions.find((o) => o.key === known)?.label ?? roles.join(', '));
  };
  const orgRoleOf = (roles: string[]) => data.roleOptions.find((o) => roles.includes(o.key))?.key ?? '';

  async function copy(text: string) {
    await navigator.clipboard.writeText(text);
    copied = true;
    setTimeout(() => (copied = false), 2000);
  }
</script>

<svelte:head><title>Members · ladybug</title></svelte:head>

<h1 class="text-2xl font-semibold">Members</h1>
<p class="text-sm opacity-60 mb-6">People in {data.activeOrg?.name ?? 'this organisation'}.</p>

<div class="grid lg:grid-cols-3 gap-6 items-start">
  <section class="lg:col-span-2 flex flex-col gap-6">
    {#if form?.error && !form?.inviteEmail}
      <div role="alert" class="alert alert-error text-sm">{form.error}</div>
    {/if}

    <div class="card bg-base-100 border border-base-300 overflow-x-auto">
      <table class="table">
        <thead><tr><th>Person</th><th class="w-44">Role</th><th class="w-28">Last sign-in</th><th class="w-20"></th></tr></thead>
        <tbody>
          {#each data.members as m (m.id)}
            {@const locked = m.id === data.me || m.roles.includes('ADMIN')}
            <tr>
              <td>
                <div class="font-medium">{m.name || m.email}{#if m.id === data.me} <span class="badge badge-xs badge-ghost">you</span>{/if}</div>
                {#if m.name}<div class="text-xs opacity-60">{m.email}</div>{/if}
              </td>
              <td>
                {#if locked}
                  <span class="text-sm">{roleLabel(m.roles)}</span>
                {:else}
                  <form method="POST" action="?/setRole" use:enhance>
                    <input type="hidden" name="userId" value={m.id} />
                    <select
                      name="role"
                      class="select select-xs w-36"
                      aria-label="Role for {m.email}"
                      onchange={(e) => e.currentTarget.form?.requestSubmit()}
                    >
                      {#if !orgRoleOf(m.roles)}<option value="" selected disabled>No role</option>{/if}
                      {#each data.roleOptions as o (o.key)}
                        <option value={o.key} selected={orgRoleOf(m.roles) === o.key}>{o.label}</option>
                      {/each}
                    </select>
                  </form>
                {/if}
              </td>
              <td class="text-sm opacity-70">{m.lastLoginAt ? ago(m.lastLoginAt) : 'never'}</td>
              <td class="text-right">
                {#if !locked}
                  <ConfirmForm action="?/remove" fields={{ userId: m.id }} label="Remove" title="Remove {m.name || m.email}?"
                    confirmLabel="Remove" danger buttonClass="btn btn-xs btn-ghost text-error">
                    They lose access to this organisation's projects and deliveries. Their account
                    is kept.
                  </ConfirmForm>
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    {#if data.invites.length}
      <div>
        <h2 class="font-semibold mb-2">Pending invitations</h2>
        <ul class="card bg-base-100 border border-base-300 divide-y divide-base-300">
          {#each data.invites as i (i.id)}
            <li class="px-4 py-2.5 flex items-center justify-between gap-3 text-sm">
              <div class="min-w-0">
                <span class="font-medium">{i.email}</span>
                <span class="opacity-60"> · {roleLabel(i.roles)} · expires {new Date(i.expiresAt).toLocaleDateString()}</span>
              </div>
              <form method="POST" action="?/revokeInvite" use:enhance>
                <input type="hidden" name="id" value={i.id} />
                <button class="btn btn-xs btn-ghost">Revoke</button>
              </form>
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  </section>

  <section class="card bg-base-100 border border-base-300">
    <form
      method="POST"
      action="?/invite"
      class="card-body gap-3"
      use:enhance={() => {
        sending = true;
        return async ({ update }) => { await update(); sending = false; };
      }}
    >
      <h2 class="font-semibold">Invite someone</h2>

      {#if form?.invited}
        <div role="alert" class="alert {form.invited.outcome === 'sent' ? 'alert-success' : 'alert-warning'} text-sm flex-col items-start">
          <span>{form.invited.message}</span>
          <div class="join w-full">
            <input class="input input-xs join-item w-full font-mono" readonly value={form.invited.link} />
            <button type="button" class="btn btn-xs join-item" onclick={() => copy(form!.invited!.link)}>
              <Icon name={copied ? 'check' : 'copy'} size={12} />
            </button>
          </div>
        </div>
      {/if}
      {#if form?.error && form?.inviteEmail !== undefined}
        <div role="alert" class="alert alert-error text-sm">{form.error}</div>
      {/if}

      <fieldset class="fieldset">
        <legend class="fieldset-legend">Email</legend>
        <input name="email" type="email" class="input w-full" required value={form?.inviteEmail ?? ''} />
      </fieldset>
      <fieldset class="fieldset">
        <legend class="fieldset-legend">Role</legend>
        <select name="role" class="select w-full">
          {#each data.roleOptions as o (o.key)}
            <option value={o.key} selected={(form?.inviteRole ?? 'MEMBER') === o.key}>{o.label}</option>
          {/each}
        </select>
        <p class="label whitespace-normal">
          Org admins also manage backends, tokens and members. Viewers are read-only.
        </p>
      </fieldset>
      <button class="btn btn-primary" disabled={sending}>
        {#if sending}<span class="loading loading-spinner loading-sm"></span>{/if}Send invitation
      </button>
    </form>
  </section>
</div>

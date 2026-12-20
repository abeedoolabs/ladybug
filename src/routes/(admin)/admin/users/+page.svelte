<script lang="ts">
  import { invalidateAll, goto } from '$app/navigation';
  import { enhance } from '$app/forms';
  import { Icon, Modal, DataTable, PageHeader, FormField, toast } from '@abeedoo/radish-components';
  import { esc } from '$lib/components/admin/escape-html';

  let { data, form } = $props();

  let users = $derived(data.users || []);
  let roles = $derived(data.roles || []);
  let pendingInvitations = $derived(data.pendingInvitations || []);

  // Organisations an invitee can be placed in. Loaded by the page, not typed:
  // the server has always accepted tenantIds on an invitation and assigned them on
  // accept, and the form simply never posted the field — so the capability existed and
  // was unreachable.
  let tenants = $derived(data.tenants || []);
  let tenantOptions = $derived(
    tenants.map((t: any) => ({ value: t.id, label: t.name ?? t.id }))
  );

  // Pending invitations rendered as rows in the SAME table, not a panel beside it.
  //
  // An invited colleague is a person this page is about. Listing them separately — or
  // not at all — makes someone the admin has already acted on look absent, so they get
  // invited twice or chased. Marked rather than
  // disguised: __pending drives an "Invited" badge and swaps Edit for Revoke, because a
  // row that cannot be edited must not offer Edit.
  let rows = $derived([
    ...pendingInvitations.map((i: any) => ({
      id: i.id,
      email: i.email,
      displayName: null,
      roles: i.roles ?? [],
      isActive: false,
      __pending: true,
      __expiresAt: i.expiresAt
    })),
    ...users
  ]);
  let showInviteModal = $state(false);
  // Kept after the modal closes: when no mailer is configured this link is the only way
  // the invitee ever hears about it, so it must not vanish with the dialog.
  // Three outcomes, not a boolean: `logged` is its own answer. With no transport active
  // the mailer resolves after printing to stdout, so "sent" and "nothing left the process"
  // are indistinguishable from the promise alone — and `failed` deserves red and the
  // reason, where `logged` deserves amber and the link.
  let lastInvite = $state<{
    link: string;
    outcome: 'sent' | 'logged' | 'failed';
    message: string;
  } | null>(null);

  function handleInvite() {
    return async ({ result }: any) => {
      if (result.type === 'success' && result.data?.success) {
        lastInvite = {
          link: result.data.link ?? result.data.inviteLink,
          // The fallback is for the split-preservation case: this page and its
          // +page.server.ts are preserved independently, so a hand-edited server file
          // still returning only `emailed` must not leave this reading `undefined` and
          // rendering the no-outcome branch.
          outcome: result.data.outcome ?? (result.data.emailed ? 'sent' : 'logged'),
          message: result.data.message
        };
        showInviteModal = false;
        toast.success(result.data.message);
        await invalidateAll();
      } else if (result.type === 'failure') {
        toast.error(result.data?.error || 'Could not send the invitation.');
      }
    };
  }

  function handleRevoke() {
    return async ({ result }: any) => {
      if (result.type === 'success') {
        toast.success('Invitation revoked.');
        await invalidateAll();
      } else if (result.type === 'failure') {
        toast.error(result.data?.error || 'Could not revoke.');
      }
    };
  }
  let filters = $state({ search: data.filters?.search || '', role: data.filters?.role || '' });

  // Modal state
  let showModal = $state(false);
  let editingUser: any = $state(null);

  function handleRoleFilter() {
    const params = new URLSearchParams();
    if (filters.search) params.append('search', filters.search);
    if (filters.role) params.append('role', filters.role);
    goto(`?${params.toString()}`, { replaceState: true, invalidateAll: true });
  }

  function openCreateModal() { editingUser = null; showModal = true; }
  function openEditModal(user: any) { editingUser = { ...user }; showModal = true; }
  function closeModal() { showModal = false; editingUser = null; }

  function handleFormSubmit() {
    return async ({ result }: any) => {
      if (result.type === 'success') {
        toast.success(editingUser ? 'User updated' : 'User created');
        closeModal();
        await invalidateAll();
      } else if (result.type === 'failure') {
        toast.error(result.data?.error || 'Operation failed');
      }
    };
  }

  function handleStatusToggle() {
    return async ({ result }: any) => {
      if (result.type === 'success') {
        toast.success('User status updated');
        await invalidateAll();
      } else if (result.type === 'failure') {
        toast.error(result.data?.error || 'Failed to update status');
      }
    };
  }

  const roleOptions = $derived(
    roles.map((r: any) => ({ value: r.key || r.name, label: r.label || r.key || r.name }))
  );

  const columns = [
    {
      key: 'displayName',
      label: 'User',
      sortable: true,
      // esc() each record value SEPARATELY rather than the result: the pending fallback is
      // markup this file wrote, and escaping the whole expression would print its tags.
      // esc(undefined) is '', which is falsy, so the || chain still selects the same way.
      renderHtml: (u: any) => {
        const name = esc(u.name) || esc(u.displayName) || (u.__pending ? '<span class="italic opacity-60">Not yet accepted</span>' : '\u2014');
        return `<div><div class="font-semibold">${name}</div><div class="text-sm text-base-content/60">${esc(u.email)}</div></div>`;
      }
    },
    {
      key: 'roles',
      label: 'Roles',
      renderHtml: (u: any) =>
        (u.roles || []).map((r: string) => `<span class="badge badge-sm badge-outline">${esc(r)}</span>`).join(' ')
    },
    {
      key: 'isActive',
      label: 'Status',
      renderHtml: (u: any) => {
        if (u.__pending) {
          const when = u.__expiresAt ? new Date(u.__expiresAt).toLocaleDateString() : '';
          return `<span class="badge badge-warning badge-sm">Invited</span>` +
            (when ? `<div class="text-xs opacity-60 mt-1">expires ${when}</div>` : '');
        }
        return u.isActive !== false
          ? '<span class="badge badge-success badge-sm">Active</span>'
          : '<span class="badge badge-ghost badge-sm">Inactive</span>';
      }
    }
  ];

  // Per-row, via DataTable's `hidden` guard. A pending invitation has no account behind
  // it, so Edit would open a form that can save nothing; and a real user cannot be
  // revoked. Offering the wrong verb is worse than offering none.
  const actions = [
    { label: 'Edit', icon: 'edit', variant: 'ghost', onClick: openEditModal, hidden: (u: any) => !!u.__pending },
    { label: 'Revoke', icon: 'x', variant: 'ghost', onClick: (u: any) => revoke(u.id), hidden: (u: any) => !u.__pending }
  ];

  let revokeForm: HTMLFormElement;
  let revokeId = $state('');
  function revoke(id: string) {
    revokeId = id;
    revokeForm?.requestSubmit();
  }
</script>

<PageHeader
  title="User Management"
  subtitle="Manage user accounts, roles, and access"
  breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Users' }]}
>
  {#snippet actions()}
    <button class="btn btn-sm gap-1" onclick={() => (showInviteModal = true)}>
      <Icon name="mail" size={16} /> Invite User
    </button>
    <button class="btn btn-primary btn-sm" onclick={openCreateModal}>
      <Icon name="plus" size={16} /> Add User
    </button>
  {/snippet}
</PageHeader>

<!-- Role filter -->
<div class="flex items-center gap-4 mb-4">
  <select
    bind:value={filters.role}
    onchange={handleRoleFilter}
    class="select select-bordered select-sm"
  >
    <option value="">All Roles</option>
    {#each roles as role}
      <option value={role.key || role.name}>{role.label || role.key || role.name}</option>
    {/each}
  </select>
</div>

<!--
  The invite link, kept visible after the dialog closes.

  The generated mailer is a ConsoleMailer that prints to stdout until an app installs a
  real provider, so in most apps nothing is actually delivered. Showing the link
  unconditionally means the admin always has a way to pass it on, and the wording never
  claims mail was sent when it was not.
-->
{#if lastInvite}
  <!-- Captured so the click handler has a non-null value: `lastInvite` is $state and
       reassignable, so narrowing from the {#if} does not survive into a closure. -->
  {@const invite = lastInvite}
  <div class="alert mb-4 {invite.outcome === 'sent' ? 'alert-success' : invite.outcome === 'failed' ? 'alert-error' : 'alert-warning'}">
    <Icon
      name={invite.outcome === 'sent' ? 'check-circle' : invite.outcome === 'failed' ? 'alert-triangle' : 'alert-circle'}
      size={18}
    />
    <div class="min-w-0 flex-1">
      <p class="text-sm">{invite.message}</p>
      <div class="flex items-center gap-2 mt-2">
        <code class="text-xs bg-base-100 rounded px-2 py-1 truncate flex-1">{invite.link}</code>
        <button class="btn btn-xs" onclick={() => { navigator.clipboard?.writeText(invite.link); toast.success('Link copied'); }}>
          Copy
        </button>
      </div>
    </div>
    <button class="btn btn-ghost btn-xs" onclick={() => (lastInvite = null)}>Dismiss</button>
  </div>
{/if}


<DataTable
  items={rows}
  {columns}
  {actions}
  searchable
  searchValue={filters.search}
  onSearch={(term: string) => {
    filters.search = term;
    const params = new URLSearchParams();
    if (term) params.append('search', term);
    if (filters.role) params.append('role', filters.role);
    goto(`?${params.toString()}`, { replaceState: true, invalidateAll: true });
  }}
  totalCount={users.length}
  emptyMessage="No users match your current filters."
/>

<!-- Create / Edit Modal -->
<Modal bind:open={showModal} title={editingUser ? 'Edit User' : 'Create User'} onclose={closeModal}>
  <form
    method="POST"
    action={editingUser ? '?/updateUser' : '?/createUser'}
    use:enhance={handleFormSubmit}
    class="space-y-4"
  >
    {#if editingUser}
      <input type="hidden" name="userId" value={editingUser.id} />
    {/if}

    <div class="form-control w-full">
      <label class="label" for="user-name">
        <span class="label-text">Name</span>
      </label>
      <input
        id="user-name"
        name={editingUser ? 'displayName' : 'name'}
        type="text"
        class="input input-bordered w-full"
        value={editingUser ? (editingUser.displayName || editingUser.name || '') : ''}
      />
    </div>

    <div class="form-control w-full">
      <label class="label" for="user-email">
        <span class="label-text">Email <span class="text-error">*</span></span>
      </label>
      <input
        id="user-email"
        name="email"
        type="email"
        class="input input-bordered w-full"
        value={editingUser ? editingUser.email : ''}
        required
        disabled={!!editingUser}
      />
    </div>

    {#if !editingUser}
      <div class="form-control w-full">
        <label class="label" for="user-password">
          <span class="label-text">Password <span class="text-error">*</span></span>
        </label>
        <input
          id="user-password"
          name="password"
          type="password"
          class="input input-bordered w-full"
          required
        />
      </div>

      <!--
        The same picker the invite form has, and for the same reason the invite form has
        it: membership is read off User.orgIds, and an account with
        none is refused by every partitioned entity.

        `createUser` shipped without it while `inviteUser` had it, so the two ways of
        adding a person to a tenanted app disagreed — invite worked, create produced an
        account that could read nothing, and the datalayer run had been warning about it.
        Reported by oneTomy.

        Inside `{#if !editingUser}` deliberately: `updateUser` does not take tenantIds, so
        showing this on the edit form would offer a control that silently discards its
        value.
      -->
      <div class="form-control w-full">
        <span class="label-text">Organisations <span class="text-error">*</span></span>
        <div class="flex flex-wrap gap-x-4 gap-y-1 mt-2">
          {#each tenantOptions as opt}
            <label class="label cursor-pointer justify-start gap-2 py-1">
              <input type="checkbox" name="tenantIds" value={opt.value} class="checkbox checkbox-sm" />
              <span class="label-text">{opt.label}</span>
            </label>
          {/each}
        </div>
        {#if tenantOptions.length === 0}
          <span class="label-text-alt text-warning mt-1">
            No organisations exist yet, so an account created now would
            be able to read nothing. Create one first, or send an invitation instead.
          </span>
        {:else}
          <span class="label-text-alt opacity-60 mt-1">
            Every partitioned read resolves against this.
          </span>
        {/if}
      </div>
    {/if}

    {#if editingUser}
      <!--
        Checkboxes, not a select, because a user holds a SET of roles.

        The single select this replaces rendered `roles[0]` and posted one value, which the
        action wrote back as the whole array — so opening a user who held two roles showed
        the first, and pressing Update deleted the second. The table on this very page
        renders every role as its own badge, so the panel displayed two and silently saved
        one. Same shape as the Roles editor emptying a role it could not represent: a form
        that cannot show a value must not be able to destroy it.

        Unchecking everything is now expressible, so the action refuses to take ADMIN off
        the account making the request — see updateUser in +page.server.ts.
      -->
      <div class="form-control w-full">
        <span class="label-text">Roles</span>
        <div class="flex flex-wrap gap-x-4 gap-y-1 mt-2">
          {#each roleOptions as opt}
            <label class="label cursor-pointer justify-start gap-2 py-1">
              <input
                type="checkbox"
                name="roles"
                value={opt.value}
                class="checkbox checkbox-sm"
                checked={(editingUser.roles || []).includes(opt.value)}
              />
              <span class="label-text">{opt.label}</span>
            </label>
          {/each}
        </div>
      </div>

      <div class="form-control">
        <label class="label cursor-pointer justify-start gap-3">
          <input
            name="isActive"
            type="checkbox"
            class="checkbox"
            checked={editingUser.isActive !== false}
          />
          <span class="label-text">Active</span>
        </label>
      </div>
    {/if}

    <div class="modal-action">
      <button type="button" class="btn btn-ghost" onclick={closeModal}>Cancel</button>
      <button type="submit" class="btn btn-primary">
        {editingUser ? 'Update' : 'Create'}
      </button>
    </div>
  </form>
</Modal>

<!-- Invite user -->
<Modal bind:open={showInviteModal} title="Invite User">
  <form method="POST" action="?/inviteUser" use:enhance={handleInvite} class="space-y-4">
    <FormField name="email" label="Email" type="email" required placeholder="colleague@example.com"
               helpText="The account is bound to this address — the invitee cannot change it." />
    <!--
      Several roles, like the edit form above. `createInvitation` has always taken `roles`
      as an array; the single select meant an invitee was the one principal in this panel
      that could not start with more than one.

      Nothing is checked by default, and the action reads that as USER rather than as "no
      roles". The old select had no placeholder, so it silently posted whichever role
      sorted first — an invitation's roles were decided by alphabetical order.
    -->
    <div class="form-control w-full">
      <span class="label-text">Roles</span>
      <div class="flex flex-wrap gap-x-4 gap-y-1 mt-2">
        {#each roleOptions as opt}
          <label class="label cursor-pointer justify-start gap-2 py-1">
            <input type="checkbox" name="roles" value={opt.value} class="checkbox checkbox-sm" />
            <span class="label-text">{opt.label}</span>
          </label>
        {/each}
      </div>
      <span class="label-text-alt opacity-60 mt-1">
        Granted when they accept, and chosen here rather than by the invitee. Leave all
        unchecked for a standard USER account.
      </span>
    </div>

    <!--
      Organisations the invitee joins. Emitted only because this blueprint
      declares a tenancy boundary — on a single-tenant app the field would be noise, and
      the generator knows which this is.

      User.orgIds is a list, so several may be
      chosen.
    -->
    <div class="form-control w-full">
      <span class="label-text">Organisations</span>
      <div class="flex flex-wrap gap-x-4 gap-y-1 mt-2">
        {#each tenantOptions as opt}
          <label class="label cursor-pointer justify-start gap-2 py-1">
            <input type="checkbox" name="tenantIds" value={opt.value} class="checkbox checkbox-sm" />
            <span class="label-text">{opt.label}</span>
          </label>
        {/each}
      </div>
      {#if tenantOptions.length === 0}
        <span class="label-text-alt opacity-60 mt-1">
          No organisations exist yet. The invitation can still be sent;
          membership can be set afterwards.
        </span>
      {:else if data.tenantsTruncated}
        <!-- `truncated` means this page is not the whole set. Said plainly, because a
             picker that quietly lists the first 200 of more looks complete. -->
        <span class="label-text-alt text-warning mt-1">
          Showing the first {tenantOptions.length} organisations only —
          there are more than a picker can usefully hold.
        </span>
      {:else}
        <span class="label-text-alt opacity-60 mt-1">
          Assigned when they accept. Every partitioned read resolves against this.
        </span>
      {/if}
    </div>
    <div class="modal-action">
      <button type="button" class="btn btn-ghost" onclick={() => (showInviteModal = false)}>Cancel</button>
      <button type="submit" class="btn btn-primary">Send invitation</button>
    </div>
  </form>
</Modal>

<!-- Submitted by the row action above; kept out of the table so the markup stays simple. -->
<form bind:this={revokeForm} method="POST" action="?/revokeInvitation" use:enhance={handleRevoke} class="hidden">
  <input type="hidden" name="id" value={revokeId} />
</form>

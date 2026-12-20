<script lang="ts">
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import { Icon, ConfirmDialog, PageHeader, Card, toast } from '@abeedoo/radish-components';

  let { data, form } = $props();

  let roles = $derived(data.roles || []);
  let permissions = $derived(data.permissions || []);
  let registryKeys = $derived(new Set(permissions.map((p: any) => p.key)));

  /**
   * The checkbox list for editing a role: the registry, PLUS whatever this role already
   * holds that the registry does not list.
   *
   * Without the second half this form silently destroyed data. It rendered only
   * `PermissionRegistry.getAll()`, so a permission the registry does not know had no
   * checkbox; `updateRole` posts `formData.getAll('permissions')`, and `update()` replaces
   * the array with what was posted. Measured on a role seeded from its own blueprint: four
   * permissions in, zero out, and the page reported "Role updated". The card below even
   * rendered the four it was about to drop, as read-only badges.
   *
   * A role's permissions arrive from the roles blueprint through `seedRoles()`, which
   * writes through the model precisely because `RoleService` refuses keys the registry
   * does not list — so "held but not registered" is a normal state, not a corruption.
   *
   * The fix belongs here rather than in the action. Merging unposted keys back on the
   * server would also make them impossible to remove; a form that can represent
   * everything it loaded keeps unchecking meaningful.
   */
  function pickerFor(role: any) {
    const held: string[] = role?.permissions ?? [];
    const extras = held
      .filter((key) => !registryKeys.has(key))
      .map((key) => ({
        key,
        description: 'Held by this role, and not in the permission registry.',
        unregistered: true
      }));
    // Extras first: the list scrolls, and a permission buried below the fold is the
    // problem this is fixing.
    //
    // `unregistered: false` on the registry entries rather than leaving it off: spreading
    // two differently shaped arrays makes TypeScript infer a union, and
    // `{#if permission.unregistered}` then fails to compile on the registry branch — two
    // svelte-check errors, one per template site, which is how this was caught. Making the
    // array homogeneous at the source fixes both sites at once, and in a picker whose job
    // is to show whether a permission is registered, saying so explicitly reads better
    // than an absent optional.
    return [...extras, ...permissions.map((p: any) => ({ ...p, unregistered: false }))];
  }
  // How the stored roles differ from blueprints/*.roles.json (null if it could not be read)
  let blueprint = $derived(data.blueprint);
  let outOfSync = $derived((blueprint?.rows || []).filter((r: any) => r.needsSync));
  let showBlueprintDetail = $state(false);
  let syncing = $state(false);
  let isCreating = $state(false);
  let editingRole = $state<any>(null);
  let deletingRole = $state<any>(null);
  let showDeleteConfirm = $state(false);

  // New role form state
  let newRoleLabel = $state('');
  let newRoleKey = $state('');
  let newRoleDescription = $state('');
  let newRolePermissions = $state<string[]>([]);

  // Derived role lists
  let systemRoles = $derived(roles.filter((r: any) => r.isSystem));
  let customRoles = $derived(roles.filter((r: any) => !r.isSystem));

  // Auto-derive key from label
  $effect(() => {
    if (isCreating) {
      newRoleKey = newRoleLabel.toLowerCase().replace(/\s+/g, '_');
    }
  });

  function togglePermission(list: string[], key: string) {
    const index = list.indexOf(key);
    if (index > -1) {
      list.splice(index, 1);
    } else {
      list.push(key);
    }
  }

  function startEdit(role: any) {
    editingRole = { ...role, permissions: [...(role.permissions || [])] };
  }

  function cancelEdit() {
    editingRole = null;
  }

  function resetNewRole() {
    newRoleLabel = '';
    newRoleKey = '';
    newRoleDescription = '';
    newRolePermissions = [];
    isCreating = false;
  }

  function confirmDelete(role: any) {
    deletingRole = role;
    showDeleteConfirm = true;
  }

  function handleFormSubmit() {
    return async ({ result, update }: any) => {
      if (result.type === 'success') {
        toast.success(result.data?.message || 'Operation completed');
        await invalidateAll();
        resetNewRole();
        editingRole = null;
        deletingRole = null;
        showDeleteConfirm = false;
      } else if (result.type === 'failure') {
        toast.error(result.data?.error || 'Operation failed');
      }
      await update();
    };
  }

  // For delete, we submit the hidden form programmatically
  let deleteForm: HTMLFormElement;
  function handleDeleteConfirm() {
    deleteForm?.requestSubmit();
  }
</script>

<div class="max-w-7xl mx-auto space-y-6">
  <PageHeader
    title="Roles & Permissions"
    subtitle="Manage system and custom roles"
    breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Roles' }]}
  >
    {#snippet actions()}
      <button class="btn btn-primary btn-sm" onclick={() => isCreating = !isCreating}>
        <Icon name="plus" size={16} /> Create Role
      </button>
    {/snippet}
  </PageHeader>

  <!-- Blueprint sync -->
  {#if blueprint}
    <Card>
      <div class="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 class="font-semibold">Roles blueprint</h2>
          {#if outOfSync.length}
            <p class="text-sm text-base-content/70 mt-1">
              {outOfSync.length} role{outOfSync.length === 1 ? '' : 's'} differ from the blueprint:
              <span class="font-mono">{outOfSync.map((r: any) => r.key).join(', ')}</span>
            </p>
          {:else}
            <p class="text-sm text-base-content/70 mt-1">All {blueprint.rows.length} blueprint roles match the database.</p>
          {/if}
        </div>
        <div class="flex gap-2">
          <button type="button" class="btn btn-ghost btn-sm" onclick={() => showBlueprintDetail = !showBlueprintDetail}>
            {showBlueprintDetail ? 'Hide' : 'Show'} details
          </button>
          <form method="POST" action="?/syncRoles" use:enhance={() => { syncing = true; const done = handleFormSubmit(); return async (args: any) => { await done(args); syncing = false; }; }}>
            <button type="submit" class="btn btn-primary btn-sm" disabled={syncing || outOfSync.length === 0}>
              <Icon name="refresh-cw" size={16} /> {syncing ? 'Syncing…' : 'Sync from blueprint'}
            </button>
          </form>
        </div>
      </div>

      {#if showBlueprintDetail}
        <div class="overflow-x-auto mt-4">
          <table class="table table-sm">
            <thead>
              <tr><th>Role</th><th>Status</th><th>Missing (added by sync)</th><th>Extra (removed by sync)</th></tr>
            </thead>
            <tbody>
              {#each blueprint.rows as r}
                <tr>
                  <td><span class="font-medium">{r.label}</span> <span class="font-mono text-xs text-base-content/50">{r.key}</span></td>
                  <td>
                    {#if !r.inDb}<span class="badge badge-warning badge-sm">not in database</span>
                    {:else if r.needsSync}<span class="badge badge-warning badge-sm">differs</span>
                    {:else}<span class="badge badge-success badge-sm">matches</span>{/if}
                    {#if r.systemMismatch}<div class="text-xs text-base-content/60 mt-1">system flag differs</div>{/if}
                    {#if r.textMismatch}<div class="text-xs text-base-content/60 mt-1">label or description differs</div>{/if}
                  </td>
                  <td class="font-mono text-xs text-success">{r.missing.join(', ') || '—'}</td>
                  <td class="font-mono text-xs text-error">{r.extra.join(', ') || '—'}</td>
                </tr>
              {/each}
            </tbody>
          </table>
          {#if blueprint.orphaned.length}
            <p class="text-xs text-base-content/60 mt-2">
              Not in the blueprint, left untouched by a sync:
              <span class="font-mono">{blueprint.orphaned.map((o: any) => o.key).join(', ')}</span>
            </p>
          {/if}
        </div>
      {/if}
    </Card>
  {/if}

  <!-- Create Role form -->
  {#if isCreating}
    <Card title="Create New Role">
        <form method="POST" action="?/createRole" use:enhance={handleFormSubmit}>
          <div class="space-y-4">
            <div class="form-control">
              <label class="label" for="new-label"><span class="label-text">Label</span></label>
              <input id="new-label" name="label" type="text" bind:value={newRoleLabel} class="input input-bordered" placeholder="e.g., Moderator" required />
            </div>
            <div class="form-control">
              <label class="label" for="new-key"><span class="label-text">Key</span></label>
              <input id="new-key" name="key" type="text" bind:value={newRoleKey} class="input input-bordered" placeholder="e.g., moderator" required />
            </div>
            <div class="form-control">
              <label class="label" for="new-description"><span class="label-text">Description</span></label>
              <textarea id="new-description" name="description" bind:value={newRoleDescription} class="textarea textarea-bordered" rows="2" placeholder="Describe what this role is for"></textarea>
            </div>
            <div class="form-control">
              <label class="label"><span class="label-text">Permissions</span></label>
              <div class="border rounded-lg p-4 max-h-60 overflow-y-auto space-y-2">
                {#each permissions as permission}
                  <label class="flex items-center gap-2 cursor-pointer hover:bg-base-200 p-2 rounded">
                    <input type="checkbox" name="permissions" value={permission.key} checked={newRolePermissions.includes(permission.key)} onchange={() => togglePermission(newRolePermissions, permission.key)} class="checkbox checkbox-sm" />
                    <div class="flex-1">
                      <div class="font-medium font-mono text-sm">{permission.key}</div>
                      {#if permission.description}
                        <div class="text-sm text-base-content/60">{permission.description}</div>
                      {/if}
                    </div>
                  </label>
                {/each}
              </div>
            </div>
            <div class="flex gap-2">
              <button type="submit" class="btn btn-primary">Create</button>
              <button type="button" class="btn btn-ghost" onclick={resetNewRole}>Cancel</button>
            </div>
          </div>
        </form>
    </Card>
  {/if}

  <!-- System Roles -->
  <section>
    <h2 class="text-lg font-semibold mb-3">System Roles</h2>
    <div class="space-y-3 rounded-lg bg-primary/5 p-4">
      {#each systemRoles as role}
        <div class="card bg-base-100 shadow-sm border">
          <div class="card-body">
            {#if editingRole?.id === role.id}
              <form method="POST" action="?/updateRole" use:enhance={handleFormSubmit}>
                <input type="hidden" name="roleId" value={role.id} />
                <div class="space-y-4">
                  <div class="form-control">
                    <label class="label" for={'edit-label-' + role.id}><span class="label-text">Label</span></label>
                    <input id={'edit-label-' + role.id} name="label" type="text" bind:value={editingRole.label} class="input input-bordered" disabled />
                  </div>
                  <div class="form-control">
                    <label class="label"><span class="label-text">Permissions</span></label>
                    <div class="border rounded-lg p-4 max-h-60 overflow-y-auto space-y-2">
                      {#each pickerFor(editingRole) as permission}
                        <label class="flex items-center gap-2 cursor-pointer hover:bg-base-200 p-2 rounded">
                          <input type="checkbox" name="permissions" value={permission.key} checked={editingRole.permissions?.includes(permission.key)} onchange={() => togglePermission(editingRole.permissions, permission.key)} class="checkbox checkbox-sm" />
                          <div class="flex-1">
                            <div class="font-medium font-mono text-sm">
                              {permission.key}
                              {#if permission.unregistered}<span class="badge badge-warning badge-sm ml-2">not registered</span>{/if}
                            </div>
                            {#if permission.description}<div class="text-sm text-base-content/60">{permission.description}</div>{/if}
                          </div>
                        </label>
                      {/each}
                    </div>
                  </div>
                  <div class="flex gap-2">
                    <button type="submit" class="btn btn-primary btn-sm">Save</button>
                    <button type="button" class="btn btn-ghost btn-sm" onclick={cancelEdit}>Cancel</button>
                  </div>
                </div>
              </form>
            {:else}
              <div class="flex justify-between items-start">
                <div class="flex-1">
                  <div class="flex items-center gap-2">
                    <h3 class="font-semibold text-lg">{role.label}</h3>
                    <span class="font-mono text-sm text-base-content/50">{role.key}</span>
                    <span class="badge badge-primary badge-sm">System</span>
                  </div>
                  {#if role.description}<p class="text-base-content/70 mt-1">{role.description}</p>{/if}
                  <div class="flex flex-wrap gap-1 mt-3">
                    {#each role.permissions || [] as perm}
                      <span class="badge badge-outline badge-sm">{perm}</span>
                    {:else}
                      <span class="text-sm text-base-content/50">No permissions assigned</span>
                    {/each}
                  </div>
                </div>
                <button class="btn btn-ghost btn-sm" onclick={() => startEdit(role)} disabled>Edit</button>
              </div>
            {/if}
          </div>
        </div>
      {:else}
        <p class="text-sm text-base-content/50">No system roles found.</p>
      {/each}
    </div>
  </section>

  <!-- Custom Roles -->
  <section>
    <h2 class="text-lg font-semibold mb-3">Custom Roles</h2>
    <div class="space-y-3">
      {#each customRoles as role}
        <div class="card bg-base-100 shadow-sm border">
          <div class="card-body">
            {#if editingRole?.id === role.id}
              <form method="POST" action="?/updateRole" use:enhance={handleFormSubmit}>
                <input type="hidden" name="roleId" value={role.id} />
                <div class="space-y-4">
                  <div class="form-control">
                    <label class="label" for={'edit-label-' + role.id}><span class="label-text">Label</span></label>
                    <input id={'edit-label-' + role.id} name="label" type="text" bind:value={editingRole.label} class="input input-bordered" required />
                  </div>
                  <div class="form-control">
                    <label class="label" for={'edit-desc-' + role.id}><span class="label-text">Description</span></label>
                    <textarea id={'edit-desc-' + role.id} name="description" bind:value={editingRole.description} class="textarea textarea-bordered" rows="2"></textarea>
                  </div>
                  <div class="form-control">
                    <label class="label"><span class="label-text">Permissions</span></label>
                    <div class="border rounded-lg p-4 max-h-60 overflow-y-auto space-y-2">
                      {#each pickerFor(editingRole) as permission}
                        <label class="flex items-center gap-2 cursor-pointer hover:bg-base-200 p-2 rounded">
                          <input type="checkbox" name="permissions" value={permission.key} checked={editingRole.permissions?.includes(permission.key)} onchange={() => togglePermission(editingRole.permissions, permission.key)} class="checkbox checkbox-sm" />
                          <div class="flex-1">
                            <div class="font-medium font-mono text-sm">
                              {permission.key}
                              {#if permission.unregistered}<span class="badge badge-warning badge-sm ml-2">not registered</span>{/if}
                            </div>
                            {#if permission.description}<div class="text-sm text-base-content/60">{permission.description}</div>{/if}
                          </div>
                        </label>
                      {/each}
                    </div>
                  </div>
                  <div class="flex gap-2">
                    <button type="submit" class="btn btn-primary btn-sm">Save</button>
                    <button type="button" class="btn btn-ghost btn-sm" onclick={cancelEdit}>Cancel</button>
                  </div>
                </div>
              </form>
            {:else}
              <div class="flex justify-between items-start">
                <div class="flex-1">
                  <div class="flex items-center gap-2">
                    <h3 class="font-semibold text-lg">{role.label}</h3>
                    <span class="font-mono text-sm text-base-content/50">{role.key}</span>
                    <span class="badge badge-ghost badge-sm">Custom</span>
                  </div>
                  {#if role.description}<p class="text-base-content/70 mt-1">{role.description}</p>{/if}
                  <div class="flex flex-wrap gap-1 mt-3">
                    {#each role.permissions || [] as perm}
                      <span class="badge badge-outline badge-sm">{perm}</span>
                    {:else}
                      <span class="text-sm text-base-content/50">No permissions assigned</span>
                    {/each}
                  </div>
                </div>
                <div class="flex gap-2">
                  <button class="btn btn-ghost btn-sm" onclick={() => startEdit(role)}>
                    <Icon name="edit" size={14} /> Edit
                  </button>
                  <button class="btn btn-ghost btn-sm text-error" onclick={() => confirmDelete(role)}>
                    <Icon name="trash" size={14} /> Delete
                  </button>
                </div>
              </div>
            {/if}
          </div>
        </div>
      {:else}
        <div class="alert">No custom roles defined yet.</div>
      {/each}
    </div>
  </section>
</div>

<!-- Delete Confirmation -->
<ConfirmDialog
  bind:open={showDeleteConfirm}
  title="Delete Role"
  message="Are you sure you want to delete the role '{deletingRole?.label || deletingRole?.key}'? This action cannot be undone."
  confirmLabel="Delete"
  confirmVariant="error"
  onConfirm={handleDeleteConfirm}
  onCancel={() => { showDeleteConfirm = false; deletingRole = null; }}
/>

<!-- Hidden delete form -->
<form bind:this={deleteForm} method="POST" action="?/deleteRole" use:enhance={handleFormSubmit} class="hidden">
  <input type="hidden" name="roleId" value={deletingRole?.id || ''} />
</form>

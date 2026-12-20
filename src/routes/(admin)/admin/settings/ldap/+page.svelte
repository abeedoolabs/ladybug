<!--
  LDAP / Active Directory — the control plane for a builtin.

  The datalayer has shipped a complete LDAP backend for a long time: the adapter at
  `@core/auth/adapters/ldap`, an `LDAPConfigSchema`, `AuthService.loginLDAP`, and a
  `/api/v1/auth/test-ldap` endpoint. What it never had was a way to configure any of it.
  The config lives in the system `ldap` Setting, so the only way to turn LDAP on was to
  hand-write a JSON blob into the key/value settings table — a schema with twenty fields,
  typed into a single-line text input, with no validation and no way to test the result.
  The test endpoint existed with nothing able to call it.

  Hence a dedicated page rather than another row in the table. The generic editor is still
  right for `app.feature.flag`; it is the wrong shape for structured configuration that
  decides which directory may verify a password.

  SECURITY: this config decides which directory authenticates users and which roles that
  directory may assign, so it is server-side trusted input. It is written only through this
  ADMIN-gated action and read only from the Setting — never from a request body. See the
  note on LDAPConfigSchema in the generated contracts.
-->
<script lang="ts">
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import { PageHeader, FormField, Icon, toast } from '@abeedoo/radish-components';

  let { data, form }: { data: any; form: any } = $props();

  const cfg = $derived(data.config ?? {});
  let testing = $state(false);

  function onSave() {
    return async ({ result }: any) => {
      if (result.type === 'success') {
        toast.success('LDAP configuration saved');
        await invalidateAll();
      } else if (result.type === 'failure') {
        toast.error(result.data?.error || 'Could not save');
      }
    };
  }

  // The test runs server-side against the SAVED config, not the form values. Testing
  // unsaved input would report on a configuration that nothing else uses.
  function onTest() {
    testing = true;
    return async ({ result }: any) => {
      testing = false;
      if (result.type === 'success' && result.data?.ok) {
        toast.success(result.data.message || 'Connection succeeded');
      } else {
        toast.error(result.data?.message || result.data?.error || 'Connection failed');
      }
      await invalidateAll();
    };
  }
</script>

<PageHeader
  title="LDAP / Active Directory"
  subtitle="Directory authentication and role mapping"
  breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Settings', href: '/admin/settings' }, { label: 'LDAP' }]}
>
  {#snippet actions()}
    <form method="POST" action="?/test" use:enhance={onTest} class="inline">
      <button type="submit" class="btn btn-sm gap-1" disabled={testing || !cfg.url}>
        {#if testing}<span class="loading loading-spinner loading-xs"></span>{:else}<Icon name="activity" size={16} />{/if}
        Test connection
      </button>
    </form>
  {/snippet}
</PageHeader>

<form method="POST" action="?/save" use:enhance={onSave} class="space-y-6">
  <div class="card bg-base-100 border border-base-300">
    <div class="card-body p-5 gap-4">
      <div class="flex items-start justify-between gap-4">
        <div>
          <h2 class="font-semibold">Enable LDAP authentication</h2>
          <p class="text-sm opacity-70">
            The login route refuses the directory branch unless this is on, regardless of
            the rest of this page.
          </p>
        </div>
        <input type="checkbox" name="enabled" class="toggle toggle-primary" checked={cfg.enabled ?? false} />
      </div>
    </div>
  </div>

  <div class="card bg-base-100 border border-base-300">
    <div class="card-body p-5 gap-4">
      <h2 class="font-semibold">Connection</h2>
      <FormField name="url" label="Server URL" required value={cfg.url ?? ''}
                 placeholder="ldap://ldap.company.com:389"
                 helpText="Use ldaps:// or enable TLS below for anything outside a trusted network." />
      <div class="grid gap-4 sm:grid-cols-2">
        <FormField name="bindDN" label="Service account DN" value={cfg.bindDN ?? ''}
                   placeholder="cn=svc-app,ou=service,dc=company,dc=com"
                   helpText="Optional — only needed if the directory disallows anonymous search." />
        <FormField name="bindPassword" label="Service account password" type="password"
                   value={cfg.bindPassword ? '********' : ''}
                   helpText="Leave as-is to keep the stored password." />
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="label cursor-pointer justify-start gap-3">
          <input type="checkbox" name="useTLS" class="checkbox checkbox-sm" checked={cfg.useTLS ?? false} />
          <span class="label-text">Use TLS/SSL</span>
        </label>
        <label class="label cursor-pointer justify-start gap-3">
          <input type="checkbox" name="rejectUnauthorized" class="checkbox checkbox-sm"
                 checked={cfg.rejectUnauthorized ?? true} />
          <span class="label-text">Verify TLS certificates</span>
        </label>
      </div>
      <p class="text-xs opacity-60 -mt-2">
        Turning off certificate verification makes the connection trivially
        interceptable. Only do it against a server you control, on a network you trust.
      </p>
    </div>
  </div>

  <div class="card bg-base-100 border border-base-300">
    <div class="card-body p-5 gap-4">
      <h2 class="font-semibold">User search</h2>
      <FormField name="baseDN" label="Base DN" required value={cfg.baseDN ?? ''}
                 placeholder="ou=users,dc=company,dc=com" />
      <FormField name="userFilter" label="User filter" value={cfg.userFilter ?? '(uid={username})'}
                 helpText="{'{username}'} is replaced with the submitted login." />
      <div class="grid gap-4 sm:grid-cols-2">
        <FormField name="emailAttribute" label="Email attribute" value={cfg.emailAttribute ?? 'mail'} />
        <FormField name="displayNameAttribute" label="Display name attribute"
                   value={cfg.displayNameAttribute ?? 'cn'} />
      </div>
    </div>
  </div>

  <div class="card bg-base-100 border border-base-300">
    <div class="card-body p-5 gap-4">
      <h2 class="font-semibold">Accounts and roles</h2>
      <label class="label cursor-pointer justify-start gap-3">
        <input type="checkbox" name="createLocalUser" class="checkbox checkbox-sm"
               checked={cfg.createLocalUser ?? false} />
        <span class="label-text">Create a local user on first successful login</span>
      </label>
      <FormField name="defaultRoles" label="Default roles for new users"
                 value={(cfg.defaultRoles ?? ['USER']).join(', ')}
                 helpText="Comma separated. These are granted to auto-created accounts only." />
      <FormField name="roleAttribute" label="Group attribute" value={cfg.roleAttribute ?? 'memberOf'} />
      <FormField name="roleMapping" label="Group to role mapping" type="textarea" rows={4}
                 value={JSON.stringify(cfg.roleMapping ?? {}, null, 2)}
                 helpText={'JSON object, e.g. {"cn=admins,ou=groups,dc=company,dc=com": ["ADMIN"]}'} />
    </div>
  </div>

  {#if form?.error}
    <div class="alert alert-error">
      <Icon name="alert-circle" size={18} />
      <span>{form.error}</span>
    </div>
  {/if}

  <div class="flex justify-end gap-2">
    <a href="/admin/settings" class="btn btn-ghost">Cancel</a>
    <button type="submit" class="btn btn-primary">Save configuration</button>
  </div>
</form>

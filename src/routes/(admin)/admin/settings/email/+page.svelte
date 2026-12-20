<!--
  Email / SMTP — the control plane for the generated mailer.

  Configuration, a test send, and a short setup guide. The guide is not filler — the
  most common failure is a From address the provider will not accept, which produces a
  send error that names nothing useful.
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
        toast.success('Email configuration saved');
        await invalidateAll();
      } else if (result.type === 'failure') {
        toast.error(result.data?.error || 'Could not save');
      }
    };
  }

  function onTest() {
    testing = true;
    return async ({ result }: any) => {
      testing = false;
      if (result.type === 'success' && result.data?.ok) toast.success(result.data.message);
      else toast.error(result.data?.message || 'Send failed');
    };
  }
</script>

<PageHeader
  title="Email / Notifications"
  subtitle="SMTP for password resets, invitations and notifications"
  breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Settings', href: '/admin/settings' }, { label: 'Email' }]}
/>

{#if !cfg.host && data.envHost}
  <div class="alert alert-info mb-4">
    <Icon name="info" size={18} />
    <span class="text-sm">
      No setting saved, but <code>SMTP_HOST={data.envHost}</code> is set in the environment
      and is being used. Saving here overrides it.
    </span>
  </div>
{/if}

<form method="POST" action="?/save" use:enhance={onSave} class="space-y-6">
  <div class="card bg-base-100 border border-base-300">
    <div class="card-body p-5 gap-4">
      <div class="flex items-start justify-between gap-4">
        <div>
          <h2 class="font-semibold">Send mail through SMTP</h2>
          <p class="text-sm opacity-70">
            Off means the generated mailer prints to the server log instead of delivering.
          </p>
        </div>
        <input type="checkbox" name="enabled" class="toggle toggle-primary" checked={cfg.enabled ?? false} />
      </div>
    </div>
  </div>

  <div class="card bg-base-100 border border-base-300">
    <div class="card-body p-5 gap-4">
      <h2 class="font-semibold">Server</h2>
      <div class="grid gap-4 sm:grid-cols-3">
        <div class="sm:col-span-2">
          <FormField name="host" label="SMTP host" required value={cfg.host ?? ''} placeholder="smtp.example.com" />
        </div>
        <FormField name="port" label="Port" type="number" value={String(cfg.port ?? 587)}
                   helpText="587 STARTTLS, 465 TLS, 1025 maildev" />
      </div>
      <label class="label cursor-pointer justify-start gap-3">
        <input type="checkbox" name="secure" class="checkbox checkbox-sm" checked={cfg.secure ?? false} />
        <span class="label-text">Implicit TLS (port 465)</span>
      </label>
      <div class="grid gap-4 sm:grid-cols-2">
        <FormField name="user" label="Username" value={cfg.user ?? ''}
                   helpText="Leave empty for a local relay such as maildev, which takes no login." />
        <FormField name="password" label="Password" type="password"
                   value={cfg.password ? '********' : ''}
                   helpText="Leave as-is to keep the stored password." />
      </div>
    </div>
  </div>

  <div class="card bg-base-100 border border-base-300">
    <div class="card-body p-5 gap-4">
      <h2 class="font-semibold">Sender</h2>
      <div class="grid gap-4 sm:grid-cols-2">
        <FormField name="fromEmail" label="From address" value={cfg.fromEmail ?? ''}
                   placeholder="noreply@example.com"
                   helpText="Must be an address your provider allows you to send as." />
        <FormField name="fromName" label="From name" value={cfg.fromName ?? ''} placeholder="Acme Admin" />
      </div>
    </div>
  </div>

  {#if form?.error}
    <div class="alert alert-error"><Icon name="alert-circle" size={18} /><span>{form.error}</span></div>
  {/if}

  <div class="flex justify-end gap-2">
    <a href="/admin/settings" class="btn btn-ghost">Cancel</a>
    <button type="submit" class="btn btn-primary">Save configuration</button>
  </div>
</form>

<div class="card bg-base-100 border border-base-300 mt-6">
  <div class="card-body p-5">
    <h2 class="font-semibold">Send a test</h2>
    <p class="text-sm opacity-70 mb-3">Uses the saved configuration, not what is typed above.</p>
    <form method="POST" action="?/test" use:enhance={onTest} class="flex gap-2">
      <input name="to" type="email" required placeholder="you@example.com" class="input input-bordered flex-1" />
      <button type="submit" class="btn gap-1" disabled={testing}>
        {#if testing}<span class="loading loading-spinner loading-xs"></span>{/if}
        Send test
      </button>
    </form>
  </div>
</div>

<div class="card bg-base-100 border border-base-300 mt-6">
  <div class="card-body p-5">
    <h2 class="font-semibold">Setup</h2>
    <ol class="list-decimal list-inside text-sm opacity-80 space-y-1 mt-2">
      <li>Install the transport: <code>npm install nodemailer</code> — it is an optional dependency.</li>
      <li>Enter host, port and credentials from your provider.</li>
      <li>Set a From address the provider authorises; a mismatch is the usual cause of a rejected send.</li>
      <li>Enable, save, then send a test.</li>
    </ol>
    <p class="text-xs opacity-60 mt-3">
      Locally, <code>maildev</code> needs no account: host <code>localhost</code>, port
      <code>1025</code>, no username, and every message appears in its web UI.
    </p>
  </div>
</div>

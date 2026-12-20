<!--
  Invitation acceptance. Generated once by `radish create admin` — safe to edit.

  The address is shown read-only and comes from the server. It is not an input: the
  account is bound to the invited address, so letting someone type one here would imply
  a choice that does not exist.
-->
<script lang="ts">
  import { enhance } from '$app/forms';
  import { Icon } from '@abeedoo/radish-components';

  let { data, form }: { data: any; form: any } = $props();
  let submitting = $state(false);

  const reasons: Record<string, string> = {
    NOT_FOUND: 'This invitation link is not valid.',
    ALREADY_ACCEPTED: 'This invitation has already been used.',
    REVOKED: 'This invitation was withdrawn.',
    EXPIRED: 'This invitation has expired.',
    INVALID: 'This invitation link is not valid.'
  };

  function onSubmit() {
    submitting = true;
    return async ({ update }: any) => {
      submitting = false;
      await update();
    };
  }
</script>

<div class="min-h-screen flex items-center justify-center bg-base-200 p-4">
  <div class="card bg-base-100 shadow-lg w-full max-w-md">
    <div class="card-body p-8">
      {#if !data.valid}
        <div class="text-center">
          <Icon name="alert-circle" size={40} class="mx-auto text-warning mb-3" />
          <h1 class="text-xl font-bold">Invitation unavailable</h1>
          <p class="text-sm opacity-70 mt-2">{reasons[data.reason] ?? reasons.INVALID}</p>
          <a href="/login" class="btn btn-primary btn-sm mt-6">Go to sign in</a>
        </div>
      {:else}
        <h1 class="text-2xl font-bold">Accept your invitation</h1>
        <p class="text-sm opacity-70 mt-1">Choose a password to finish setting up your account.</p>

        <div class="mt-4 rounded-lg bg-base-200 px-3 py-2">
          <div class="text-xs opacity-60">Account</div>
          <div class="font-medium break-all">{data.email}</div>
        </div>

        <form method="POST" use:enhance={onSubmit} class="space-y-4 mt-5">
          <label class="form-control w-full">
            <span class="label-text">Your name <span class="opacity-50">(optional)</span></span>
            <input name="displayName" type="text" class="input input-bordered w-full" autocomplete="name" />
          </label>

          <label class="form-control w-full">
            <span class="label-text">Password</span>
            <input name="password" type="password" required minlength={8}
                   class="input input-bordered w-full" autocomplete="new-password" />
            <span class="label-text-alt opacity-60 mt-1">At least 8 characters.</span>
          </label>

          <label class="form-control w-full">
            <span class="label-text">Confirm password</span>
            <input name="confirm" type="password" required minlength={8}
                   class="input input-bordered w-full" autocomplete="new-password" />
          </label>

          {#if form?.error}
            <div class="alert alert-error py-2">
              <Icon name="alert-circle" size={16} />
              <span class="text-sm">{form.error}</span>
            </div>
          {/if}

          <button type="submit" class="btn btn-primary w-full" disabled={submitting}>
            {#if submitting}<span class="loading loading-spinner loading-sm"></span>{/if}
            Create account
          </button>
        </form>

        <p class="text-xs opacity-60 text-center mt-4">
          Already set up? <a href="/login" class="link">Sign in</a>
        </p>
      {/if}
    </div>
  </div>
</div>

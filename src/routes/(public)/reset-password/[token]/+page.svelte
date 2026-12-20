<!--
  Choose a new password. Generated once by `radish create admin` — safe to edit.

  An invalid token gets the form withheld rather than a form that fails on submit. The
  link is checked on load without being consumed, so there is no reason to let someone
  type a password twice before telling them the link is dead.
-->
<script lang="ts">
  import { enhance } from '$app/forms';
  import { Icon } from '@abeedoo/radish-components';

  let { data, form }: { data: any; form: any } = $props();
  let submitting = $state(false);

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
          <h1 class="text-xl font-bold">Link unavailable</h1>
          <p class="text-sm opacity-70 mt-2">
            This reset link has expired, been used, or is not valid. Reset links last one
            hour and work once.
          </p>
          <a href="/forgot-password" class="btn btn-primary btn-sm mt-6">Request a new link</a>
        </div>
      {:else}
        <h1 class="text-2xl font-bold">Choose a new password</h1>
        <p class="text-sm opacity-70 mt-1">You will sign in with it straight after.</p>

        <form method="POST" use:enhance={onSubmit} class="space-y-4 mt-5">
          <label class="form-control w-full">
            <span class="label-text">New password</span>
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
            Set new password
          </button>
        </form>

        <p class="text-xs opacity-60 text-center mt-4">
          <a href="/login" class="link">Back to sign in</a>
        </p>
      {/if}
    </div>
  </div>
</div>

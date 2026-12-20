<!--
  Request a password reset. Generated once by `radish create admin` — safe to edit.

  The confirmation deliberately says "if an account exists". The server cannot tell this
  page whether one does — see +page.server.ts — and softening the wording to "check your
  inbox" would promise something nobody here knows to be true.
-->
<script lang="ts">
  import { enhance } from '$app/forms';
  import { Icon } from '@abeedoo/radish-components';

  let { form }: { form: any } = $props();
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
      {#if form?.sent}
        <div class="text-center">
          <Icon name="mail" size={40} class="mx-auto text-primary mb-3" />
          <h1 class="text-xl font-bold">Check your email</h1>
          <p class="text-sm opacity-70 mt-2">
            If an account exists for that address, a reset link is on its way. The link
            expires in one hour.
          </p>
          <p class="text-xs opacity-60 mt-4">
            If your organisation manages your password, you will get a note saying so
            instead — reset it where you normally would.
          </p>
          <a href="/login" class="btn btn-primary btn-sm mt-6">Back to sign in</a>
        </div>
      {:else}
        <h1 class="text-2xl font-bold">Reset your password</h1>
        <p class="text-sm opacity-70 mt-1">
          Enter the address you sign in with and we will send you a link.
        </p>

        <form method="POST" use:enhance={onSubmit} class="space-y-4 mt-5">
          <label class="form-control w-full">
            <span class="label-text">Email</span>
            <input name="email" type="email" required
                   placeholder="you@example.com"
                   class="input input-bordered w-full" autocomplete="email" />
          </label>

          {#if form?.error}
            <div class="alert alert-error py-2">
              <Icon name="alert-circle" size={16} />
              <span class="text-sm">{form.error}</span>
            </div>
          {/if}

          <button type="submit" class="btn btn-primary w-full" disabled={submitting}>
            {#if submitting}<span class="loading loading-spinner loading-sm"></span>{/if}
            Send reset link
          </button>
        </form>

        <p class="text-xs opacity-60 text-center mt-4">
          Remembered it? <a href="/login" class="link">Sign in</a>
        </p>
      {/if}
    </div>
  </div>
</div>

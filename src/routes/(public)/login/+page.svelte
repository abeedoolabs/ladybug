<script lang="ts">
  import { enhance } from '$app/forms';
  import { Icon, Alert } from '@abeedoo/radish-components';

  let { form, data } = $props();
  let loading = $state(false);
  let showPassword = $state(false);

  function handleSubmit() {
    loading = true;
    return async ({ update }: any) => {
      loading = false;
      await update();
    };
  }
</script>

<div class="min-h-screen flex items-center justify-center bg-base-200 p-4">
  <div class="card bg-base-100 shadow-xl w-full max-w-md">
    <div class="card-body">
      <div class="text-center mb-6">
        <h1 class="text-2xl font-bold">ladybug</h1>
        <p class="text-base-content/60 mt-1">Sign in to your account</p>
      </div>

      {#if form?.error}
        <Alert variant="error">{form.error}</Alert>
      {:else if data?.notice === 'invited'}
        <Alert variant="success">Your account is ready. Sign in to continue.</Alert>
      {:else if data?.notice === 'reset'}
        <Alert variant="success">Your password has been changed. Sign in with it.</Alert>
      {/if}

      <form method="POST" use:enhance={handleSubmit} class="space-y-4">
        <div class="form-control">
          <label class="label" for="email">
            <span class="label-text">Email</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            placeholder="you@example.com"
            class="input input-bordered w-full"
            value={form?.email || ''}
            required
            autocomplete="email"
          />
        </div>

        <div class="form-control">
          <label class="label" for="password">
            <span class="label-text">Password</span>
          </label>
          <div class="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              class="input input-bordered w-full pr-10"
              required
              autocomplete="current-password"
            />
            <button
              type="button"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-base-content"
              onclick={() => showPassword = !showPassword}
            >
              <Icon name={showPassword ? 'eye' : 'lock'} size={18} />
            </button>
          </div>
        </div>

        <button type="submit" class="btn btn-primary w-full" disabled={loading}>
          {#if loading}
            <span class="loading loading-spinner loading-sm"></span>
          {/if}
          Sign In
        </button>

        <!--
          The only way into the reset flow. /forgot-password and /reset-password/[token]
          are generated and always present, but nothing links to them except this, and
          this file is app-owned — so an app generated before the flow existed keeps a
          working reset nobody can find until someone adds this link by hand.
        -->
        <div class="text-center">
          <a href="/forgot-password" class="link link-hover text-sm opacity-70">
            Forgot your password?
          </a>
        </div>
      </form>

      <!--
        No link to /setup here, and the reason is not cosmetic.

        That text could only ever be true BEFORE the first administrator exists — and at
        that point hooks.server.ts redirects every route to /setup, so nobody can reach
        this page to read it. Afterwards /setup redirects straight back here. So the one
        invitation the login page offered was a round trip to itself, on every install, for
        the whole life of the scaffold.

        A generated app has no self-registration: accounts arrive by invitation. If yours
        does have a sign-up route, say so here — this file is yours and is never
        overwritten.
      -->
      <div class="text-center mt-4 text-sm text-base-content/50">
        No account yet? Ask an administrator for an invitation.
      </div>
    </div>
  </div>
</div>

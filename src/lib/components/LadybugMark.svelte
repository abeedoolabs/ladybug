<!-- The app mark: a ladybug seen from above, drawn inline so no asset has to exist. -->
<script lang="ts">
  let { size = 24, class: className = '' }: { size?: number; class?: string } = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  class={className}
  aria-hidden="true"
  focusable="false"
>
  <circle cx="12" cy="5.2" r="3.2" fill="currentColor" class="text-neutral" />
  <ellipse cx="12" cy="13.6" rx="8" ry="8.4" class="fill-primary" />
  <path d="M12 5.4 V22" stroke="currentColor" stroke-width="1.2" class="text-neutral" />
  <circle cx="8.4" cy="11" r="1.5" fill="currentColor" class="text-neutral" />
  <circle cx="15.6" cy="11" r="1.5" fill="currentColor" class="text-neutral" />
  <circle cx="7.6" cy="16.4" r="1.3" fill="currentColor" class="text-neutral" />
  <circle cx="16.4" cy="16.4" r="1.3" fill="currentColor" class="text-neutral" />
</svg>

<script lang="ts">
  import { Icon } from '@abeedoo/radish-components';

  let { info }: { info: Record<string, any> } = $props();

  /**
   * Timestamps are rendered in UTC, deliberately.
   *
   * `toLocaleString()` with no timezone resolves against the host's: the server renders
   * the container's UTC and the browser re-renders the viewer's local time, which is a
   * hydration mismatch on a panel whose entire job is to be trusted. Pinning the zone
   * makes both sides agree, and for build provenance UTC is the more useful answer anyway
   * — two people in different offices comparing deploys want the same number.
   */
  function when(v: unknown): string {
    if (!v) return '';
    const d = new Date(String(v));
    if (Number.isNaN(d.getTime())) return String(v);   // not a date; show what we were given
    return d.toLocaleString('en-US', {
      dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC'
    }) + ' UTC';
  }

  type Kind = 'badge' | 'env' | 'mono' | 'date' | 'text';

  // Only rows with a value. A panel of "unknown" teaches people to ignore it.
  const rows = $derived(
    ([
      ['Version',     info.appVersion,     'badge'],
      ['Commit',      info.commit,         'mono'],
      ['Image tag',   info.imageTag,       'mono'],
      ['Message',     info.commitMessage,  'text'],
      ['Commit date', info.commitDate,     'date'],
      ['Built at',    info.builtAt,        'date'],
      ['Environment', info.environment,    'env'],
      ['Radish CLI',  info.radishVersion,  'mono'],
      ['Generated',   info.generatedAt,    'date'],
      ['Node',        info.nodeVersion,    'mono']
    ] as [string, unknown, Kind][]).filter(([, v]) => v)
  );
</script>

<div class="card bg-base-100 border border-base-300">
  <div class="card-body p-5">
    <h2 class="card-title text-base gap-2">
      <Icon name="info" size={18} />
      Build Info
    </h2>

    {#if rows.length === 0}
      <p class="text-sm opacity-60">No build metadata available.</p>
    {:else}
      <!--
        A table with row dividers rather than a bare list: the values are mostly short
        mono strings of similar shape (a hash, a tag, an image ref) and without a rule
        between them the eye slides across rows and reads the wrong one.
      -->
      <dl class="mt-1 text-sm divide-y divide-base-200">
        {#each rows as [label, value, kind]}
          <div class="flex gap-3 items-baseline py-2">
            <dt class="opacity-60 w-24 shrink-0">{label}</dt>
            <dd class="flex-1 min-w-0 text-right sm:text-left">
              {#if kind === 'badge'}
                <!--
                  whitespace-nowrap: without it a long tag wraps INSIDE the badge and
                  breaks mid-word, which is what "developm/ent" was.

                  max-w-full + truncate so it cannot do the opposite either. A tag is
                  unbounded — `git describe` on a release candidate runs past 24
                  characters — and a nowrap badge with nowhere to go escapes the card
                  rather than clipping. The title attribute keeps the full string
                  readable on hover, so truncating costs nothing.
                -->
                <span
                  class="badge badge-sm badge-primary font-mono whitespace-nowrap max-w-full truncate"
                  title={String(value)}>{value}</span>
              {:else if kind === 'env'}
                <span
                  class="badge badge-sm whitespace-nowrap {value === 'production'
                    ? 'badge-warning'
                    : 'badge-ghost'}">{value}</span>
              {:else if kind === 'date'}
                <!-- Dates wrap on spaces, never mid-token: break-all turned an ISO
                     timestamp into three ragged lines. -->
                <span class="text-xs opacity-80">{when(value)}</span>
              {:else if kind === 'text'}
                <span class="text-xs leading-snug">{value}</span>
              {:else}
                <!-- title as well: break-all keeps a long image ref inside the card, but
                     a mid-token break is hard to read back, and hover gives it whole. -->
                <span class="font-mono text-xs break-all" title={String(value)}>{value}</span>
              {/if}
            </dd>
          </div>
        {/each}
      </dl>
    {/if}
  </div>
</div>

<script lang="ts">
  import { Icon } from '@abeedoo/radish-components';
  import type { AdminPanelSection } from '$lib/admin-config.types';

  let { sections = [], empty = '' }: { sections?: AdminPanelSection[]; empty?: string } = $props();

  const shown = $derived(sections.filter((s: any) => s.cards?.length));
</script>

{#if shown.length === 0 && empty}
  <div class="text-sm opacity-60 py-8">{empty}</div>
{/if}

{#each shown as section}
  <section class="mt-8 first:mt-0">
    <div class="flex items-baseline gap-3 mb-3">
      <h2 class="text-lg font-semibold">{section.title}</h2>
      <span class="text-xs opacity-60">
        {section.cards.filter((c: any) => !c.disabled).length} active
      </span>
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      {#each section.cards as card (card.id)}
        <div id={card.id}
             class="card bg-base-100 border border-base-300 p-5 {card.disabled ? 'opacity-60' : ''}">
          <div class="flex items-start gap-3">
            {#if card.icon}
              <div class="rounded-lg bg-base-200 p-2 shrink-0">
                <Icon name={card.icon} size={20} />
              </div>
            {/if}
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2 flex-wrap">
                <h3 class="font-semibold">{card.title}</h3>
                {#if card.status}
                  <!--
                    `statusTone` when the card carries one, so a live badge can say
                    "Configured, off" in warning rather than in the success green a static
                    status always got. A card with no tone keeps the old behaviour.
                  -->
                  <span class="badge badge-sm {card.statusTone ? `badge-${card.statusTone}` : card.disabled ? 'badge-ghost' : 'badge-success'}">
                    {card.status}
                  </span>
                {/if}
              </div>
              <p class="text-sm opacity-70 mt-1">{card.description}</p>

              {#if card.href && !card.disabled}
                <a href={card.href} class="btn btn-primary btn-sm mt-4 gap-1">
                  {card.action ?? 'Configure'}
                  <Icon name="chevron-right" size={14} />
                </a>
              {:else if card.action}
                <button class="btn btn-sm mt-4" disabled>{card.action}</button>
              {/if}
            </div>
          </div>
        </div>
      {/each}
    </div>
  </section>
{/each}

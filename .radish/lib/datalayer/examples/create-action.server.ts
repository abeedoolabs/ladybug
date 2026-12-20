/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

/**
 * A form action that creates a record.
 *
 * Note the guard INSIDE the action. A guard in `+layout.server.ts` does not protect it:
 * SvelteKit runs the action before any load, so a layout guard never executes first. This
 * is the easiest hole to ship in a SvelteKit app.
 */
import { fail } from '@sveltejs/kit';
import { requireUser } from '@core/auth/route-guards';
import { ProjectService } from '../services';

export const actions = {
  default: async ({ locals, request }: any) => {
    const auth = requireUser(locals);          // guards THIS action, not the page

    const form = await request.formData();
    const values = Object.fromEntries(form) as Record<string, any>;

    try {
      // Validation lives in the service's Zod contract. Do not re-implement it here —
      // two validators disagree eventually, and the one you can see is the one you trust.
      const created = await new ProjectService(auth).create(values);
      return { success: true, id: created.id };
    } catch (err: any) {
      // Return the submitted values with the error, so a failed submit does not wipe the
      // form. Surface the service's message rather than a generic one: it names the field.
      return fail(400, { ...values, error: err?.message ?? 'Could not save.' });
    }
  }
};

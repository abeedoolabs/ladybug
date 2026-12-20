// Generated ONCE by `radish create app`, then yours.
// Regeneration preserves this file — your edits are safe here.
// See https://kit.svelte.dev/docs/types#app
import type { LocalsAuth } from '@generated/datalayer/services';
import type { SetupStep } from '$lib/setup-steps.types';

declare global {
	namespace App {
		interface Error {
			message: string;
			errorId?: string;
		}
		interface Locals {
			auth: LocalsAuth;
			/**
			 * Outstanding install onboarding steps that do NOT hold the app closed — the
			 * optional ones, and the ones a release added after this install was set up.
			 * Set by hooks.server.ts as a function so nothing pays for it unasked; the
			 * admin panel renders the result. Optional because an app generated before
			 * this existed has no such key, and absent means nothing to report.
			 */
			getPendingSetupSteps?: () => Promise<SetupStep[]>;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};

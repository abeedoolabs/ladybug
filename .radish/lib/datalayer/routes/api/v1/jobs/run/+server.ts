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

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
/**
 * Run a registered job handler now, by key, over HTTP.
 *
 *   POST /api/v1/jobs/run
 *   { "handler": "reports:nightly", "metadata": { "dryRun": true } }
 *   -> 202 { executionId, handler, jobId, alreadyRunning,
 *             config: { inheritedFrom, otherCandidates?, overrides?, metadata } }
 *
 * Poll GET /api/v1/jobExecutions/{executionId} for status, log and result.
 *
 * ── Config comes from the scheduled job unless you say otherwise ─────────
 *
 * By default the run inherits the metadata of the real ScheduledJob for that handler, so
 * an ad-hoc run does what a scheduled run would do. Anything in `metadata` merges over
 * the top, for the common case of "the usual config but dryRun".
 *
 *   {}                                  -> the scheduled job's config, verbatim
 *   { metadata: { dryRun: true } }      -> the scheduled job's config + dryRun
 *   { metadata: {...}, inherit: false } -> only what you supplied
 *
 * This defaulted to `{}`, which ran the handler on its own fallbacks. In the app this was
 * developed against, that meant a sync running with a 24-hour lookback instead of the
 * configured 192, and with NO store filter — so a run meant for one store would have
 * swept all six. The defaults are reasonable in isolation and wrong against a configured
 * job, which is exactly the kind of difference an operator does not notice until after.
 *
 * The response echoes the config actually used and which job it came from.
 *
 * ── Why this exists ─────────────────────────────────────────────────────
 *
 * Form actions authenticate by session cookie; the generated REST API authenticates by
 * bearer token. Without this endpoint, anything wired only to a form action can be run
 * by a person in a browser and by nothing else — so an environment can have its data
 * patched by script but not its jobs triggered, and automation stalls on whoever still
 * has a session.
 *
 * This is the general fix rather than dataset-specific endpoints. `scheduledJobs`
 * already has full generated CRUD and `jobExecutions` already stores status, log
 * and result; the only thing missing was a door from outside. One endpoint
 * covers seed, sync, reports, exports — anything with a registered handler.
 *
 * ── Handlers versus records ─────────────────────────────────────────────
 *
 * A handler is code, keyed, and takes parameters through ctx.metadata. A
 * ScheduledJob is a stored row with a cron. You do not need the second to invoke
 * the first — but the scheduler's triggerJob() works off a record, because that
 * is where concurrency state, timeout and the execution history hang.
 *
 * So an ad-hoc run reuses a hidden, disabled ScheduledJob per handler, created
 * on first use. That buys every existing guarantee — the already-running check,
 * the execution record, the log capture, the timeout — instead of a second
 * execution path that reimplements them slightly differently. It is disabled, so
 * the scheduler never picks it up on its own.
 */
export const POST: RequestHandler = async ({ request, locals }) => {
	const principal = locals.auth?.principal;
	if (!principal) throw error(401, 'Not authenticated');
	// Running a job is a different privilege from reading the job list, and the
	// generated entity guard cannot express that. Admin or an API key with an
	// explicit scope; nothing else.
	// `globalRoles`, not `roles`: a job runs for the process, not inside one tenant, so an
	// admin of a single organisation must not be able to trigger one. Falls back to `roles`,
	// which IS global unless the app opted into tenant-keyed roles — see isPlatformAdmin().
	const roles: string[] = (principal as any).globalRoles ?? (principal as any).roles ?? [];
	const scopes: string[] = (principal as any).scopes ?? [];
	const allowed = roles.includes('ADMIN') || scopes.includes('jobs:run');
	if (!allowed) throw error(403, 'Requires ADMIN or the jobs:run scope');
	let body: any;
	try {
		body = await request.json();
} catch {
		throw error(400, 'Body must be JSON');
}
	const handler = String(body?.handler ?? '').trim();
	if (!handler) throw error(400, 'handler is required, e.g. "reports:nightly"');
	if (!/^[a-z0-9-]+:[a-z0-9-]+$/.test(handler)) {
		throw error(400, `Invalid handler "${handler}" — expected module:action`);
}
	const overrides = body?.metadata ?? {};
	if (typeof overrides !== 'object' || Array.isArray(overrides)) {
		throw error(400, 'metadata must be an object');
}
	const inherit = body?.inherit !== false;
	const { getJobHandler, listJobHandlers } = await import('@generated/datalayer/services');
	// Deliberately does NOT import the app's handler index.
	//
	// A literal dynamic import is resolved by Vite at BUILD time, so a missing file is a
	// hard ENOENT rather than something try/catch can swallow — it broke the build of
	// every new app in v0.26.0. Handlers register themselves at startup (the scheduler
	// loads them, or the app does); if none is registered this returns 404 below, which
	// is the right answer anyway.
	if (!(await getJobHandler(handler))) {
		// Two unrelated failures used to share one message, and the more common one was
		// the one the message did not describe.
		//
		// An EMPTY registry means nothing ever registered. Usually the app never imports
		// its handler module at startup — or it keeps its own copy of job-registry.ts and
		// its handlers call that module's registerJobHandler, populating a different Map.
		// Two modules, two Maps, one process: every lookup here misses, so the endpoint
		// 404s for every handler the app has, always. Reported from an app in exactly that
		// state, where it reads as a broken endpoint rather than an unwired one. The
		// registry APIs are identical, so the fix is to share one module, not to copy one.
		//
		// A POPULATED registry missing this one key is an ordinary wrong key, and the
		// registered keys are worth printing because they are what the caller got wrong.
		const registered = await listJobHandlers();
		if (registered.length === 0) {
			throw error(
				404,
				`No handlers are registered. Import your handler module at startup, e.g. ` +
					`\`import '$lib/server/jobs/handlers';\` in hooks.server.ts. If the app has its own ` +
					`src/lib/server/jobs/job-registry.ts, its handlers are registering there instead of ` +
					`here — replace that file's body with ` +
					`\`export * from '@generated/datalayer/jobs/job-registry';\` so both share one registry.`
			);
}
		throw error(
			404,
			`No registered handler "${handler}". Registered: ${registered.slice().sort().join(', ')}`
		);
}
	const { ScheduledJobService } = await import('@generated/datalayer/services');
	const { createServiceAuthFromLocals } = await import('@core/auth/service-auth');
	const svc = new ScheduledJobService(createServiceAuthFromLocals(locals.auth!));
	// One hidden record per handler, reused. Named so it is obvious in the admin
	// list that nobody scheduled it.
	const name = `ad-hoc: ${handler}`;
	const found = await svc.list({ handler, limit: 50 });
	let job = (found.items ?? []).find((j: any) => j.name === name);
	/**
	 * The scheduled job to inherit config from — anything for this handler that is not
	 * our own hidden record.
	 *
	 * There can be more than one: a handler reconfigured rather than edited leaves the
	 * old row behind. Prefer an enabled one, then the most recently run, because that is
	 * the row whose behaviour an operator means by "run it now". Which one was used is
	 * returned, so an ambiguous case is visible rather than silently resolved.
	 */
	const candidates = (found.items ?? [])
		.filter((j: any) => j.name !== name)
		.sort((a: any, b: any) => {
			if (!!a.enabled !== !!b.enabled) return a.enabled ? -1 : 1;
			return String(b.lastRunAt ?? '').localeCompare(String(a.lastRunAt ?? ''));
});
	const source = inherit ? candidates[0] : null;
	// Shallow merge: supplied keys win, everything else comes from the schedule.
	// Deliberately not deep — job metadata is flat, and a deep merge would make
	// "clear this setting" impossible to express.
	const metadata = { ...((source as any)?.metadata ?? {}), ...overrides };
	if (!job) {
		job = await svc.create({
			name,
    description:
				'Created automatically to run this handler on demand via POST /api/v1/jobs/run. ' +
				'Disabled: the scheduler will never pick it up.',
    handler,
			// The enum only allows cron | interval; there is no 'manual'. Paired
			// with enabled:false and no schedules, so nothing ever fires it — this
			// record exists to hang concurrency state and execution history on.
			scheduleType: 'cron',
    schedules: [],
    enabled: false,
    metadata
});
} else {
		// Metadata lives on the record because that is where triggerJob reads it,
		// so each call overwrites it with this call's parameters. update() returns
		// null if the row vanished between the list and the write; keep the one we
		// already have rather than dropping into a null deref.
		job = (await svc.update(job.id, { metadata })) ?? job;
}
	const { getScheduler } = await import('@generated/datalayer/services');
	const scheduler = getScheduler();
	try {
		const executionId = await scheduler.triggerJob(
			job!.id,
    principal.type === 'user' ? principal.id : undefined
		);
		return json(
			{
				executionId,
    handler,
    jobId: job!.id,
    alreadyRunning: false,
				// Echoed so the caller can see what actually ran rather than assume.
				// `inheritedFrom: null` means nothing was inherited — either inherit:false,
				// or no scheduled job exists for this handler.
				config: {
					inheritedFrom: source
						? { id: (source as any).id, name: (source as any).name, enabled: !!(source as any).enabled }
						: null,
					// The rows that were PASSED OVER, when there was more than one. The sort
					// above resolves an ambiguous handler silently and plausibly; this is how
					// the caller finds out it was ambiguous at all. Omitted when there is
					// nothing to disclose, so its presence is the signal.
					otherCandidates: candidates.length > 1
						? candidates.slice(1).map((j: any) => ({ id: j.id, name: j.name, enabled: !!j.enabled }))
						: undefined,
    overrides: Object.keys(overrides).length ? overrides : undefined,
    metadata
}
},
			{ status: 202 }
		);
} catch (err: any) {
		// The scheduler refuses an overlapping run by message. Surfaced as 409
		// rather than 500: two concurrent syncs of one dataset would interleave
		// upserts, and "already running" is an answer rather than a failure.
		if (/already running/i.test(String(err?.message))) {
			throw error(409, `Already running: ${handler}`);
}
		throw error(500, String(err?.message ?? err));
}
};
/** GET /api/v1/jobs/run — what can be run, so a caller need not guess keys. */
export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.auth?.principal) throw error(401, 'Not authenticated');
	const { listJobHandlers, getJobHandlerConfig } = await import('@generated/datalayer/services');
	const keys = await listJobHandlers();
	const handlers = await Promise.all(
		keys.sort().map(async (key) => {
			const cfg = await getJobHandlerConfig(key);
			return {
				handler: key,
    name: cfg?.name ?? key,
    module: cfg?.module ?? null,
    options: (cfg?.configOptions ?? []).map((o: any) => ({
					key: o.key,
    type: o.type,
    required: !!o.required,
    defaultValue: o.defaultValue
}))
};
})
	);
	return json({ handlers });
};
---
sidebar_label: 'Scheduled Jobs'
sidebar_position: 10
---

# Scheduled Jobs

The job system gives every Radish app a data model for background tasks. Three builtin entities — `ScheduledJob`, `JobExecution`, and `JobSnapshot` — are always generated with full CRUD services and API routes, the same way the idempotency, rate limiting and observability entities and modules are. There is no `features.jobs` flag to turn on. (Generated is not the same as wired: the rate limiting and idempotency *middleware* is composed in a module nothing imports — see [Rate Limiting](./routes.md#rate-limiting). The job scheduler itself runs.)

Radish generates the **data layer** (entities, services, routes, admin pages). The **scheduler and executor** — the code that polls for due jobs, invokes handlers, and records outcomes — is app code you write yourself. This separation is intentional: scheduling strategies vary (polling loop, BullMQ, cloud scheduler, cron + HTTP trigger), but the data model is the same regardless.

## What Radish Generates

Everything except the work itself.

**Data**
- **ScheduledJob** — what runs and when: handler identifier, schedule type and
  expressions, timezone, timeout, enabled state, and the `lockedUntil`/`lockedBy` claim
  fields. Full CRUD service and API routes.
- **JobExecution** — each run and its outcome: start, completion, duration, status,
  output or error.
- **JobSnapshot** — declared metrics from a run. See [Job Snapshots](./job-snapshots.md).

**Runner**
- **`jobs/job-scheduler.ts`** — the tick loop, execution records, timeout enforcement,
  log capture, concurrency and partial-failure handling.
- **`jobs/job-registry.ts`** — `registerJobHandler()` and the `JobHandler` / `JobContext`
  / `JobResult` types.
- **`jobs/schedule-parser.ts`** — cron and interval parsing with timezone handling.
- **`jobs/snapshot-buffer.ts`** — buffers metric points for flush-on-success.
- **`POST /api/v1/jobs/run`** — run a handler now, by key.

**UI**
- Job list with enable/disable, detail pages with execution history, create/edit forms.

## What You Build

**Handlers, and nothing else.** Register them in a module of your own, then import that
module once at startup — the registry is a singleton, so anything registered before the
first tick is picked up.

```typescript
// src/hooks.server.ts
import './lib/server/jobs/handlers';   // calls registerJobHandler() for each
```

Radish does **not** import your handler module for you. A literal dynamic import is
resolved by Vite at build time, so generated code pointing at a file you might not have
would break the build rather than degrade quietly.

```typescript
// src/lib/server/jobs/handlers/index.ts — your code
import { registerJobHandler } from '@generated/datalayer/services';

registerJobHandler('reports:nightly', async (ctx) => {
  ctx.log('starting');
  const n = await rebuildReports();
  return { success: true, message: `rebuilt ${n}` };
});
```

### If your app has its own `job-registry.ts`

Apps that predate the generated jobs system carry their own copy of `job-registry.ts`,
`job-scheduler.ts` and `schedule-parser.ts` under `src/lib/server/jobs/`. They keep
working — they read and write the generated entities through generated services — but
**the registry is a module-level `Map`, so two copies of the module are two registries in
one process.** Your handlers call your copy's `registerJobHandler`; the generated
`POST /api/v1/jobs/run` reads the generated copy's. Every lookup misses, so that endpoint
answers `No handlers are registered` for every handler the app has.

The APIs are identical, so no handler needs editing. Replace the body of your registry
with a re-export:

```typescript
// src/lib/server/jobs/job-registry.ts
export * from '@generated/datalayer/jobs/job-registry';
```

Every `from '$lib/server/jobs/job-registry'` import keeps resolving, and there is now one
`Map`. Then make sure something imports your handler module at startup, since the
generated registry does not go looking for it.

`radish-cli doctor` reports this: it lists the shadowed modules, counts the handler files
registering into the app's copy, and recognises the re-export above as migrated rather
than duplicated.

The scheduler and parser can be left as they are — nothing generated reads them — though
the generated scheduler is ahead, having gained an atomic claim/release that keeps two
replicas from running the same job.

## Running the scheduler

**The in-process timer is off by default.** Set `JOBS_SCHEDULER_INTERVAL=1` to enable it.

Off is the default because a timer ticking in every dev shell, test run and CI job is a
nuisance — and because it is not the only way to drive the thing. An external trigger is
equally correct:

```bash
JOBS_SCHEDULER_INTERVAL=1 node build          # in-process timer
# or leave it off and drive the endpoint from cron / a k8s CronJob
```

### Running across several replicas

Safe. Runs are **claimed atomically**: before executing, an instance conditionally
updates `lockedUntil` on the job, and only the winner proceeds. Scale horizontally and a
job still runs once per schedule rather than once per replica.

The lease is the job's own `timeout`, so an instance that dies mid-run releases its claim
when the lease expires rather than wedging the job forever. `lockedBy` records which
instance holds it, for diagnosis only — the claim is decided entirely by `lockedUntil`.

### Manual runs claim too

`triggerJob` takes the same cross-replica claim the scheduler does, before it creates the
execution record. Two replicas cannot both service a "run now" for the same job, and a
losing replica leaves no orphan record stuck at `running`.

It had the in-process check only, which sees one replica — so pressing the button was the
last way left to get two concurrent writers after the scheduled path was fixed. The claim
is held on a half-lease heartbeat for the length of the run and released afterwards, so a
long manual run does not lose it mid-flight and a finished one does not make the next
scheduled tick skip.

## Running a job now

```bash
curl -X POST https://app/api/v1/jobs/run \
  -H 'Authorization: Bearer <token>' \
  -d '{ "handler": "reports:nightly", "metadata": { "dryRun": false } }'
```

Returns `202` with an `executionId`; poll `GET /api/v1/jobExecutions/{id}` for status,
log and result. An overlapping run returns **409**, not 500.

Requires `ADMIN` or an explicit `jobs:run` scope — running a job is a different privilege
from reading the job list.

An ad-hoc run is not a second execution path. It reuses a hidden disabled `ScheduledJob`
per handler, so it inherits the already-running check, the execution record, log capture
and the timeout, and appears in the same history as a scheduled run.

### Config comes from the scheduled job

By default the run inherits the `metadata` of the real `ScheduledJob` for that handler, so
running a job by hand does what the schedule would do. Anything you supply merges over the
top:

| body | config used |
|---|---|
| `{}` | the scheduled job's, verbatim |
| `{ "metadata": { "dryRun": true } }` | the scheduled job's, plus `dryRun` |
| `{ "metadata": {…}, "inherit": false }` | only what you supplied |

**This matters more than it looks.** Without inheritance a hand-run uses the handler's own
fallbacks, which are reasonable in isolation and usually wrong against a configured job —
a sync whose schedule sets a 192-hour lookback and a single-store filter would run with 24
hours and no filter at all, sweeping every store. That is the kind of difference nobody
notices until afterwards.

The merge is **shallow**. Job metadata is flat, and a deep merge would make "clear this
setting" impossible to express.

Where a handler has more than one scheduled job — a reconfigured handler often leaves an
old row behind — an enabled one wins, then the most recently run. The response says which:

```json
{
  "executionId": "…", "handler": "reports:nightly", "jobId": "…",
  "config": {
    "inheritedFrom": { "id": "…", "name": "Nightly reports", "enabled": true },
    "metadata": { "lookbackHours": 192, "dryRun": true }
  }
}
```

`inheritedFrom: null` means nothing was inherited — either `inherit: false`, or no
scheduled job exists for that handler.

### Handler contract

A handler receives a context and returns a result. Both are generated types, imported
from the services barrel:

```typescript
import { registerJobHandler } from '@generated/datalayer/services';
import type { JobContext, JobResult } from '@generated/datalayer/services';

registerJobHandler('data:cleanup', async (ctx: JobContext): Promise<JobResult> => {
  ctx.log('scanning');                       // captured into the execution record
  if (ctx.signal.aborted) return { success: false, message: 'cancelled' };

  const removed = await purgeStaleRows(ctx.metadata?.olderThanDays ?? 30);
  return { success: true, message: `removed ${removed}` };
});
```

`ctx.log()` writes to the execution's captured log, `ctx.signal` aborts when the job's
`timeout` elapses, and `ctx.metadata` carries whatever the `ScheduledJob` record or the
run endpoint supplied.

## Schedule Types

`ScheduledJob.scheduleType` is either `cron` or `interval`, and `schedules` holds one or more expressions of that type.

**Cron** — standard cron expressions:

```
'0 6 * * *'     — daily at 6 AM
'*/15 * * * *'  — every 15 minutes
'0 0 * * 1'     — Monday midnight
```

**Interval** — fixed duration between runs:

```
'5m'   — every 5 minutes
'1h'   — every hour
'30s'  — every 30 seconds
```

Multiple entries in `schedules` are supported for jobs that need to run at more than one distinct time (e.g., separate cron expressions for weekdays vs. weekends).

### Timezone

Jobs default to UTC. Set `timezone` to align cron expressions with a business schedule rather than converting the expression by hand. The timezone is also what job snapshots use to derive their bucket string — see [Job Snapshots: bucket](./job-snapshots.md#bucket-idempotency-grain).

### Timeout

`timeout` defaults to 300,000ms (5 minutes). Override it for handlers that legitimately
run long.

The generated scheduler enforces it — an earlier version of this page said that was your
job, which stopped being true when the runtime was backported.

**A timeout is a reporting deadline, not a kill.** Nothing in JavaScript can stop a
running handler, so when the deadline passes the scheduler records that it has stopped
waiting and *keeps holding the slot* until the handler actually settles. Then it corrects
the record to what really happened, keeping the overrun in the error text.

That ordering is the whole point. Releasing at the deadline produced two failures at once:
execution records that said "failed" for work that went on to succeed, and two copies of
the same sync running side by side whenever a run overran. Holding the slot means the next
tick skips the job — logged every time, so it cannot be mistaken for a job that quietly
stopped — and an operator's "run now" gets a 409 rather than starting a second copy.

The accepted cost: a genuinely hung handler holds its slot for the life of the process. A
job that stops running and says so is recoverable; two concurrent writers are not.

#### `timed_out` is its own status

| status | means |
|---|---|
| `failed` | the handler threw |
| `timed_out` | the deadline ended the wait, and we do not yet know |
| `completed` | it finished — and if it overran, the error text says by how much |

A run that overran and then succeeded ends as `completed`. A run whose handler **never**
settles stays `timed_out`, which is the one worth alerting on: it is still holding its
slot and every tick is skipping the job. Those two were recorded identically as `failed`
before, so "the handler is broken" and "the handler is stuck" were indistinguishable.

## Monitoring

### Via API

Both entities are standard generated resources with full CRUD and the usual query parameters (filters, pagination, sort):

```
GET /api/v1/scheduledJobs                    — list all jobs
GET /api/v1/scheduledJobs/:id                — job detail
GET /api/v1/jobExecutions?jobId=<id>         — execution history for a job
GET /api/v1/jobExecutions?status=failed      — recent failures across all jobs
```

`ScheduledJob` filters on `name`, `handler`, `enabled`, `scheduleType`. `JobExecution` filters on `jobId`, `status`, `triggeredBy`.

### Via Admin Panel

The admin panel generates a dedicated Jobs section:

- **List** of all scheduled jobs with an enable/disable toggle
- **Run Now** — manually trigger a job outside its schedule
- **Create** form (name, handler, schedule type, cron/interval expression, timezone, timeout)
- **Detail page** per job, showing:
  - Job configuration
  - Recent executions with status, duration, output, and errors
  - Snapshot data, if the handler declares a `snapshot` block
- **Edit** and **delete** actions

Manually triggering a run from the admin panel sets `JobExecution.triggeredBy` to `'manual'` and records `triggeredByUserId` from the acting admin — separate from scheduled runs, which record `'scheduler'`.

### Failure Tracking

`failureCount` on `ScheduledJob` tracks *consecutive* failures — it resets to `0` on the next success, so it reflects the current failing streak rather than a lifetime total. Combine it with `lastStatus` and `lastError` for alerting:

- `failureCount > 0` — the job has failed at least once since its last success
- `lastStatus` — the outcome of the most recent run. Alert on `timed_out` separately from `failed`: a stuck job is still holding its slot, and every tick is skipping it
- `lastError` — the error message from that run, if it failed

Because `ScheduledJob`, `JobExecution`, and (when declared) `JobSnapshot` are generated services like any other entity, they support the same four-layer access control, filtering, and pagination as the rest of the data layer — nothing job-specific to learn on the query side.

## Entity Reference

### ScheduledJob Fields

| Field | Type | Default | Description |
|-------|------|---------|--------------|
| `name` | string | — | Job name (required, searchable) |
| `description` | string | — | Optional human-readable description |
| `handler` | string | — | Handler identifier passed to `registerJobHandler()` (required) |
| `scheduleType` | enum | — | `cron` or `interval` (required) |
| `schedules` | string[] | — | Cron expressions or interval values (required) |
| `timezone` | string | `UTC` | Timezone used for cron evaluation and snapshot bucketing |
| `enabled` | boolean | `true` | Whether the scheduler will run this job |
| `timeout` | int | `300000` | Max run time in ms before the execution is cancelled |
| `lastRunAt` | isoDate | — | Timestamp of the most recent run |
| `nextRunAt` | isoDate | — | Timestamp of the next scheduled run |
| `lastStatus` | enum | — | Outcome of the most recent run: `running`, `completed`, `failed`, `timed_out`, `cancelled` |
| `failureCount` | int | `0` | Consecutive failures since the last success |
| `lastError` | string | — | Error message from the most recent failure |
| `metadata` | any | — | Free-form data for handler-specific configuration |

Indexes: `(enabled, nextRunAt)` — the scheduler's polling query; `(handler)`. Ownership: `system`.

### JobExecution Fields

| Field | Type | Default | Description |
|-------|------|---------|--------------|
| `jobId` | objectId → ScheduledJob | — | The job that produced this run (required) |
| `jobName` | string | — | Job name at the time of execution, denormalized (required) |
| `handler` | string | — | Handler identifier, denormalized (required) |
| `status` | enum | `running` | `running`, `completed`, `failed`, `timed_out`, `cancelled` — see [Timeout](#timeout) |
| `startedAt` | isoDate | — | When the run began (required) |
| `completedAt` | isoDate | — | When the run ended |
| `duration` | int | — | Run length in ms |
| `output` | string | — | Handler return value, stringified |
| `error` | string | — | Error message, if failed or cancelled |
| `triggeredBy` | enum | `scheduler` | `scheduler` or `manual` |
| `triggeredByUserId` | objectId → User | — | Admin who triggered a manual run |

Indexes: `(jobId, startedAt)`, `(status, startedAt)`. Ownership: `system`.

`jobName` and `handler` are denormalized onto `JobExecution` deliberately — execution history stays readable and queryable even if the parent `ScheduledJob` is renamed or deleted.

## Related Documentation

- [Job Snapshots](./job-snapshots.md) — Declared metrics from scheduled jobs
- [Builtin Entities](./builtin-entities.md) — Overview of all system entities
- [Telemetry](./telemetry.md) — Observability infrastructure
- [Services](./services.md) — Service layer architecture

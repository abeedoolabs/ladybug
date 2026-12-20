---
description: Build the app's user interface — pages, layout and navigation — on top of the generated plumbing
---
<!-- ═══════════════════════════════════════════════════════════
     🌱 RADISH CLI — AUTO-GENERATED
     ⚠️  DO NOT EDIT — overwritten by every `radish init` and
     `radish create app` so upstream fixes reach this project.
     Project-specific guidance belongs in .claude/commands/ui.custom.md
     The YAML frontmatter above is required: without it the slash command
     does not register and /ui fails with "no skills found".
     ═══════════════════════════════════════════════════════════ -->

# Radish UI

*A Radish CLI skill — do not edit. It is overwritten on every `radish init` and `radish create app`; your own guidance goes in `.claude/commands/ui.custom.md`.*

You are building this application's user interface.

Radish has already generated the plumbing: models, repositories, contracts, services
carrying access control and tenancy, REST routes, auth, and a complete admin panel. None
of that is your job. **Your job is the bespoke product surface** — what a user sees and
does — written as real Svelte, on top of APIs that already work.

There is deliberately no UI blueprint. Layout, hierarchy and visual judgement do not
survive being squeezed into a schema, so you write components directly. The files you
write belong to the app from the moment you write them — nothing regenerates over them.

## What the developer already told you

$ARGUMENTS

If this is empty, start with the questions below. If it already describes what they want,
skip to confirming the gaps.

---

## Before you ask anything: read the app

Spend your first moves reading, not asking. Most of what you need is already generated.

```bash
cat blueprints/*.app.json                       # goals, audience, domain, features
ls .radish/lib/datalayer/contracts/metadata/    # every entity's fields, labels, enums
cat .radish/lib/datalayer/docs/API.md           # the service and endpoint surface
ls src/routes/\(admin\)/admin/data/             # what the admin panel already covers
cat .radish/lib/datalayer/examples/README.md    # the patterns to copy — read these
```

**Read `.radish/lib/datalayer/examples/` before writing any server code.** Those files are
generated against *this app's* entities and compile against the real APIs. Copy their
patterns rather than inventing — there is more than one auth helper and more than one way
to construct a service, and only some combinations are correct.

Then state what you learned back in two or three sentences and confirm it. A wrong read of
the domain is cheap to fix now and expensive later.

## The questions worth asking

These cannot be derived. Ask them with `AskUserQuestion`, offering concrete options —
picking is faster than typing, and open-ended design questions are how one-shot generation
produced things nobody wanted.

Ask them in roughly this order; the first one reshapes everything after it.

### 1. Is there a public product surface at all?

Many Radish apps are internal tools where the admin panel *is* the application. If so, the
UI work is a landing page, sign-in, and possibly a dashboard — and you should say so
rather than building fourteen pages nobody opens.

`app.json`'s `domain` is a strong hint: `internal-tools` usually means no, `saas` and
`ecommerce` usually mean yes. **Propose, then confirm** — do not ask cold.

### 2. What is the landing page?

The biggest single fork:

- a marketing page for signed-out visitors
- a dashboard for signed-in users
- a straight redirect to `/admin` or `/login`

Most apps are not marketing sites. Ask rather than assuming the hero.

`src/routes/+page.svelte` is **yours** — it is in the generator's app-owned set and is
never restored over your work, so replace all of it freely. A straight redirect is four
lines in your own `+page.server.ts`; there is no config option for it because the
generator handed the route over.

One answer worth asking for if the init session recorded an install question: a page whose
content must differ between a hosted install and an on-prem one does not need two
templates. Read the content from a record and ship a default — the way a CMS does. That
runs against Radish's usual preference for content in code, and earns it only where an
installer has to customise the site without touching code, which is exactly the on-prem
case.

### 2a. Does installing this app need to ask anything?

Setup creates the first admin and organisation. Anything else an installer must answer once
— whether this deployment serves many organisations or one, what to call an organisation,
which plans to offer — is an **install onboarding step**, and those are yours too:

- declare them in `src/lib/setup-steps.ts` (app-owned) as `{ id, path, title, required }`
- `path` must be under `/setup/` — `hooks.server.ts` passes `/setup*` through the redirect
  that is trying to reach your step, so anywhere else is unreachable
- your page's `load` calls `await requireSetupStep(locals)` from `$lib/server/setup` —
  await it, it is async, and an un-awaited guard returns a promise instead of throwing;
  your action calls `markStepComplete(id)` and redirects to `/setup/_next`, which
  sequences the rest
- write what the step learned as an ordinary Setting, and read it from your pages — an app
  page must never re-derive "which kind of install is this" from installation artifacts

This is how the cloud-versus-on-prem answer reaches the interface. It is runtime
configuration, not a build flag, so an on-prem install upgrades exactly like a hosted one.

### 3. Navigation shape

Top bar, sidebar, or both. Everything else in the chrome follows from it. Offer the
tradeoff plainly: a sidebar suits many destinations and deep hierarchy; a top bar suits
few and keeps vertical space.

### 4. Visual style

Theme, density, tone. `@abeedoo/radish-components` ships DaisyUI themes — **offer the
installed ones by name** rather than asking an open question. Check what is available
instead of guessing.

### 5. Which entities a non-admin ever sees

The admin panel already covers every entity for administrators. The product surface is
usually a small subset, and getting this wrong leaks data rather than merely looking
wrong, so confirm it explicitly. Never infer that something is public.

### 6. If the app is tenanted — does the chrome need a tenant switcher?

Check first, do not ask blindly:

```bash
grep -l '"tenant": true' blueprints/*.types.json
```

If a boundary exists, look at the membership field on `User`. An `objectId[]` means a
person can belong to several and needs a way to change the active one; a plain `objectId`
means they cannot and no switcher is needed. Setting `locals.auth.tenantId` narrows within
membership — it never grants — so a switcher is safe to build.

---

## Writing the UI

### Use the generated plumbing, never go around it

- Call **services**, never models or repositories. Services carry RBAC, ownership, scopes,
  grants and the tenancy partition. A repository call bypasses all of it.
- Never import from `.radish/` directly — use the aliases: `@core/*`, `@services`,
  `@contracts`, `@generated/datalayer/services`.
- Do not write SQL/Mongo queries, auth checks, or permission logic by hand. If something
  seems to need it, that is a signal to ask rather than to improvise.
- **`list()` caps `limit` at 200 and throws rather than clamping.** A request for a
  thousand rows fails validation before reading a record. For every record call `listAll(criteria)`,
  which pages through `list()` internally; for one page, `list({ limit, page })`.

### Auth: use `@core/auth/route-guards`

```ts
import { requireUser } from '@core/auth/route-guards';

export const load = async ({ locals }) => {
  const auth = requireUser(locals);          // 401s if not a signed-in person
  return { items: (await new HostService(auth).list({ limit: 20 })).items };
};
```

- `requireAuth` — any principal, user or API key
- `requireUser` — a *human*; rejects API keys. Use this for pages.
- `requireRole(locals, 'X')` / `requireAnyRole(locals, [...])`
- `isAuthenticated` / `hasRole` / `hasAnyRole` — predicates for conditional rendering,
  not guards

Each guard throws the correct HTTP status and returns the `ServiceAuth` to hand to a
service. Do not build that object yourself.

`fromLocals(locals)` from `@core/auth/guard` also exists and converts **without guarding**
— it returns an ANONYMOUS principal rather than refusing. It is what the admin panel uses,
because its layout has already guarded. On a page you are protecting, use a guard: calling
`fromLocals` alone admits anonymous silently.

**A `+layout.server.ts` guard does NOT protect a form action.** SvelteKit runs the action
before any load, so every action needs its own guard. This is the single easiest way to
ship a hole.

### Svelte 5

- Runes: `$state`, `$derived`, `$props`. Not `export let`, not `$:`.
- `$state` proxies objects and arrays but **not** `Set` or `Map` — reassign those.
- `lang="ts"` on any `<script>` with type annotations.

### Components

- `@abeedoo/radish-components` first — AutoForm, DataTable, PageHeader, Modal and more.
  Check what exists before building one.
- An unknown `Icon name="..."` renders an **empty `<svg>` with no warning**. Verify every
  icon name against the installed set.
- **No emojis in UI.** Feather icons or brand assets.
- Never reference an asset nothing emits. A missing `/logo.svg` is a 404 on every page
  load; if you want a logo, say so and let the developer supply one.

### Forms and errors

- Use form actions with `use:enhance` rather than hand-rolled fetch, unless there is a
  reason.
- Services throw typed errors. Surface the message; do not swallow it into a generic
  "something went wrong".
- Return the submitted values along with the error so a failed submit does not wipe the
  form.

---

## Compose with other skills

If a dedicated design or accessibility skill is available, use it rather than
approximating. Emitting real Svelte is precisely what makes that possible — hand off the
visual craft and keep ownership of the wiring, which is where the app-specific knowledge
lives.

## Step by step

1. Read the app — blueprints, metadata, API docs, admin coverage, the examples directory.
2. Confirm what you understood, in a few sentences.
3. Ask the questions above that are still open. Group them; do not interrogate.
4. Propose a route list and get it agreed **before** writing files. Cheap to change now.
5. Build incrementally — one route working end to end beats six stubbed out. Show the
   developer something running early.
6. Run `npm run check` and keep the error count from rising. Note what it was before you
   started.
7. **Write the session log** (below). Do this as the last step, every time, even if the
   session ended early or badly.

## The session log

Before you finish, write `workspace/ui-sessions/<YYYY-MM-DD>-<short-topic>.md`. Create the
directory if it does not exist.

This exists because the UI phase is the one part of a Radish app that is NOT reproducible
from blueprints. The datalayer can be regenerated at any time and comes out identical; the
UI cannot. The decisions behind it — why this landing page, why a sidebar over a top bar,
which entities were deliberately left out of the public surface — live only in a chat
transcript that is gone next session. Six months later nobody can tell a considered choice
from an accident, so the next person either preserves a mistake or reverses a decision for
reasons already rejected.

Write what a stranger would need. Keep it short and factual:

```markdown
# UI session — <date>

## What the developer asked for
Their words, not your paraphrase, for the things that shaped the build.

## Answers to the interview
Each question and the option chosen. Note any you skipped and why.

## What was built
Routes added, components created, what each is for.

## Decisions and their reasons
The ones a reader would otherwise reverse. Include rejected options and why.

## What is NOT done
Stubs, deferred routes, anything known-incomplete. Be specific enough to pick up cold.

## Problems hit
Generator bugs, blueprint gaps, anything that cost time. These are upstream signal —
the same note belongs in the radish-cli knowledge vault if it is a generator fault.

## Typecheck
`npm run check` before: N errors. After: M errors.
```

Never regenerate the datalayer or admin panel to make something fit. If the plumbing is
wrong, say so — that is a blueprint change, and `/add-entity` or `/add-feature` is the
route to it.

---

@ui.custom.md

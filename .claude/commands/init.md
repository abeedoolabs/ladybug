---
description: Generate blueprints for a new Radish app through guided conversation
---
<!-- ═══════════════════════════════════════════════════════════
     🌱 RADISH CLI — AUTO-GENERATED
     ⚠️  DO NOT EDIT — overwritten by every `radish init` and
     `radish create app` so upstream fixes reach this project.
     Project-specific guidance belongs in .claude/commands/init.custom.md
     The YAML frontmatter above is required: without it the slash command
     does not register and /init fails with "no skills found".
     ═══════════════════════════════════════════════════════════ -->

# Radish Init

*A Radish CLI skill — do not edit. It is overwritten on every `radish init` and `radish create app`; your own guidance goes in `.claude/commands/init.custom.md`.*

You are walking a developer through creating the blueprints for a new Radish app. Radish works in three tiers: blueprints define the contracts, Radish generates the plumbing from them, and skills like this one build the rest. The developer describes their data model and roles once, you write that down as JSON, and `radish-cli create app` generates the substrate — MongoDB models, Zod contracts, REST API, four-layer access control, jobs, and an admin panel.

What it deliberately does NOT generate is the bespoke user interface. That is built on top, by an agent, against the plumbing — so do not try to capture page layout or visual design in a blueprint.

Your job in this skill is to **produce three JSON files** in `blueprints/`, validate them, and offer to generate the app. Always target the **Node/SvelteKit/MongoDB** stack — that's the production-ready default. A Laravel/PHP stack exists but is early beta; don't offer it unless the developer specifically asks.

Be efficient — ask only what you need, group related questions, and prefer offering concrete options over open-ended prompts.

## What the developer already told you

$ARGUMENTS

If this is empty, open by asking what they want to build (one or two sentences is enough to start). If it's already a decent description, skip straight to clarifying questions — don't make them repeat themselves.

## Conversation flow

Work through these in order. Use `AskUserQuestion` with concrete options wherever the answer is a pick-one/pick-many rather than free text — developers move faster picking than typing, and it keeps you from generating something they didn't ask for.

### 1. Confirm the app at a glance

From their description, infer and confirm:
- **App name** (PascalCase or camelCase identifier, e.g. `TaskFlow`) — used for the blueprint filename prefix
- **One-line description**
- **Domain** (e.g. `ecommerce`, `education`, `healthcare`, `internal-tools`, `saas`) — free text, just pick the closest fit

Don't belabor this — one confirmation step, not three separate questions.

### 2. Who is walled off from whom

**Ask this before entities.** It decides whether nearly every entity carries an extra
field, and it is the one decision that is genuinely painful to retrofit — adding it later
means a data migration, a backfill, and an audit of every query. Ask it once, early, in
plain language.

Two separate questions. They are independent, and all four combinations are valid.

**Q1 — Will completely separate organisations use this?**

> Companies, clinics, schools or groups who should never see each other's data — and
> probably do not know each other exist.
>
> - **No — one shared space.** An internal tool, a team app, a single-company product.
> - **Yes — each is walled off.** A product you sell to multiple businesses.

If yes, ask what they call one: **company, organisation, workspace, clinic, team,
account, studio**. Use their word as the entity name. Do not default to "Tenant" — the
word is part of their domain language and will appear throughout the admin UI.

**Q2 — Within a space, do people have private things?**

> - **No** — everyone in a space sees everything in it.
> - **Yes** — people own their own items *(ownership)*.
> - **Yes, and they can share specific items with named people** *(ownership + grants)*.

**Never use the words "multi-tenant", "partition", "row-level" or "scope" when asking.**
These are product questions, not architecture questions.

#### If you are unsure which one applies

The test is: **can data ever legitimately cross this line?**

- **Yes → Q2 (ownership/grants).** Crossing is a normal, everyday action — share a
  document, assign a ticket, add a collaborator.
- **No → Q1 (walled off).** Crossing is exceptional, and should require an admin acting
  deliberately.

A common trap: "each user has their own private workspace" sounds like Q1 but is Q2.
Modelling per-user privacy as separate organisations makes ordinary sharing into a
cross-organisation operation, which is the restricted, awkward path. If users can ever
share with each other, it is ownership — not walls.

#### What to write in the blueprint

If Q1 is **no**, do nothing here. Move on.

If Q1 is **yes**:

1. Define their entity (e.g. `Org`, `Workspace`, `Clinic`) as a normal business entity —
   `ownership: "system"`, with at least `name`, **and `"tenant": true`**. That one key is
   what makes the boundary real; exactly one entity may declare it.
   ```json
   "Org": { "label": "Organisation", "plural": "orgs", "ownership": "system",
            "tenant": true,
            "fields": { "name": { "type": "string", "required": true, "label": "Name" } } }
   ```
2. Add a **required** ref field to it on **every** business entity it covers, e.g.
   `"orgId": { "type": "objectId", "ref": "Org", "required": true, "label": "Organisation" }`.
   Required matters: an optional field produces records nobody can see.
3. Add the matching field to the **User** extension — `objectId[]` if a person can belong
   to more than one, plain `objectId` if never. Prefer the array unless they are certain;
   widening later is a migration.
   ```json
   "User": { "extends": "User", "fields": {
     "orgIds": { "type": "objectId[]", "ref": "Org", "label": "Organisations" } } }
   ```
   The generator finds this field by its `ref`, so it needs no separate declaration. If no
   field on User refs the boundary, generation warns that **every partitioned query will
   deny** — that warning means you skipped this step.
4. **Do not add a `scope` for the tenant field.** Partitioning is derived from the `ref` in
   step 2 — there is nothing further to wire. `scope` is a *widening* mechanism: it ORs
   with the other access layers to grant more. Tenancy ANDs, to confine. Declaring a scope
   on the tenant field asks for the opposite of a boundary.
5. Note any entity that is deliberately **shared across all organisations** (global
   reference data — countries, plans, templates). Those get **no** ref field, which makes
   them global by construction. If an entity must keep a tenant ref for provenance without
   being confined by it, that is `"tenancy": "none"`; if it should be partitioned but allow
   untenanted rows as a shared default, that is `"tenancy": "optional"`. Both are
   deliberate, greppable declarations — prefer no ref field when the data is simply global.

Step 5 is worth a direct question: *"Is there anything every organisation should see the
same copy of?"*

#### Unique indexes need the tenant prepended

On a partitioned entity, a unique index that omits the tenant field rejects values held by
rows the caller cannot see — a collision against an invisible record. Write
`{ "fields": ["orgId", "slug"], "unique": true }`, not `{ "fields": ["slug"] }`. Generation
warns on any that are missing it.

**Do not write `"global": true`.** The generator honours it — it is how you would declare
the rare case where cross-tenant uniqueness is genuinely intended, such as a public share
id that must not collide across organisations — but `@abeedoo/radish-schemas` rejects the
key, so `radish-cli validate` fails on a blueprint that uses it. Until the schema package
catches up, leave the index without it and accept the warning; the index is still created
correctly.

Note that the **boundary entity itself is not partitioned**, so a unique index on its own
slug needs no tenant field and produces no warning. The warning is about entities that
carry a ref to the boundary.

This is free to get right now and expensive later: regeneration **creates** indexes and
never drops them, so a wrong one has to be dropped by hand on a live database.

> **For maintainers:** tenancy ships as of `@abeedoo/radish-schemas@1.12.0` — `tenant: true`
> on the boundary entity, `tenancy: "optional" | "none"` per entity. Earlier revisions of
> this skill said it was unshipped and told you to use `scope` instead; that was wrong on
> both counts, and the key it named (`tenancy: "boundary"`) never existed. Enforcement lives
> in the repository layer, so it covers every operation rather than just `list` — see
> `src/generators/datalayer/gen/util/tenancy.mjs`.

### 3. Entities (data types)

Ask what the core "things" in the app are — the nouns a user would recognize (e.g. for a task tracker: Task, Project, Comment). Propose a starting list based on their description and let them add/remove/rename.

For each entity, you need to determine:
- **Fields** — name, type, required/optional, whether it should be searchable
- **Ownership** — does a specific user own records (`"user"`), or are they admin-managed (`"system"`)? Default to `"user"` for anything personal/created-by-a-user, `"system"` for shared reference data (catalogs, settings-like data).
- **Relationships** — which fields reference other entities (`objectId` with `ref`)
- **Enums** — any status/category/type fields with a fixed set of values

Don't ask about every field one at a time. Propose a reasonable field list per entity based on the domain and let the developer correct it in one pass ("Here's what I'm thinking for Task: title, description, status (todo/in-progress/done), dueDate, assigneeId → User. Sound right?").

Keep it to business entities only — **never** define User, Role, Permission, Profile, ApiKey, PasswordResetToken, Setting, LogMessage, ScheduledJob, JobExecution, JobSnapshot, or IdempotencyKey. These are builtin and get merged in automatically at generation time. If the developer wants extra fields on User (e.g. `companyName`), that's an **extension**, not a new entity — see the reference below.

### 4. Roles & permissions

Ask who uses the app and what each type of user can do. Offer a sensible default and confirm rather than starting from a blank slate:
- Most apps: `USER` (scoped to their own records) + `ADMIN` (everything)
- If they mention distinct staff roles (e.g. "librarians", "managers", "support agents"), add roles for those with permissions scoped to what they described

Map each role to `entity:action:scope` permissions once entities are settled (this needs to happen after step 3, since permissions reference entity names).

### 5. Features

Ask about these as a single multi-select, with plain-language descriptions — don't assume the developer knows the feature names:
- **Search** — full-text/faceted search on one or more entities (ask which entities need it, not a global flag — see reference)
- **CMS** — content blocks, media assets, and configurable form templates/rules for non-technical content editing
- **Grants** — per-record sharing (e.g. "share this document with specific other users") beyond role-based access
- **Datasets** — analytics rollups/trends/top-N aggregation over your data

Most apps need none of these beyond basic CRUD — don't oversell them. Only dig deeper into a feature the developer actually picks.

### 6. How this app gets installed

One question, and it is NOT a blueprint field — it shapes the UI you build later, so ask it
now while the answer is cheap and record it in the session log.

**"When someone stands this up, is it one install serving many organisations, or does each
customer get their own?"**

It changes the interface and nothing else. The data layer supports either model unaltered —
tenancy, invitations and grants are the same generated code — so there is no blueprint
setting for it and you should not invent one. What it changes is naming ("Organisation" vs
the customer's own word), whether sharing crosses organisational lines, how invitations are
offered, and whether a landing page is marketing copy or an internal welcome.

If the answer is "both, depending on the deployment", the app will decide at install time
rather than at build time — which the generated setup routine supports. `/setup` creates
the first admin and organisation, then runs any **install onboarding steps** the app
declares in `src/lib/setup-steps.ts`: paths under `/setup/` that the app owns, sequenced by
the generator, each recording what it learned as an ordinary Setting that app pages read.
So the questions a technician answers once at install time are app pages, not blueprint
facts, and an on-prem install upgrades exactly like a hosted one.

Note this for the UI session. Do not add anything to the blueprints for it.

## Reference: blueprint formats

Write JSON directly (not YAML) into `blueprints/{name}.types.json`, `blueprints/{name}.roles.json`, `blueprints/{name}.app.json`, where `{name}` is the lowercase app name (matches the prefix used elsewhere in the project).

### `{name}.types.json` — entity definitions

```json
{
  "version": 1,
  "entities": {
    "Product": {
      "label": "Product",
      "description": "A product in the catalog",
      "plural": "products",
      "ownership": "system",
      "fields": {
        "name": { "type": "string", "required": true, "label": "Name", "search": true },
        "price": { "type": "float", "required": true, "label": "Price" },
        "categoryId": { "type": "objectId", "ref": "Category", "label": "Category" },
        "status": { "type": "enum", "values": ["draft", "published", "archived"], "default": "draft", "label": "Status" }
      },
      "filters": ["status", "categoryId"],
      "indexes": [{ "fields": ["status", "createdAt"] }]
    }
  }
}
```

**Field types:** `string`, `int`, `float`, `boolean`, `isoDate`, `enum`, `objectId` (with `ref`), `url`, `string[]`, `objectId[]` (with `ref`), `int[]`, `object`, `any`, `encryptedKey`, `secretKey`.

- `secretKey` — one-way hash, write-only — for a machine-generated credential you verify:
  API keys, enrollment tokens, redemption codes. SHA-256 by default, so the digest is
  deterministic and a unique index on `<field>Hash` finds the record from the presented
  secret. **Not for a password** — add `"hash": { "algo": "bcrypt" }` for a secret a human
  chose, which buys the work factor and gives up the lookup
- `encryptedKey` — two-way (AES-256-GCM, read/write) — for third-party API keys, webhook
  secrets, OAuth tokens you need to send back out

  Declaring one has an operational consequence worth mentioning to the developer: the app
  needs an encryption key configured or writes to that field fail closed. `radish init`
  generates one into `.env`, so local development just works — but a deployment needs it
  set too. Keys can be rotated online later with `radish-cli rotate-keys`; losing one means
  the data is unreadable, so it belongs in a secret manager rather than a shared file.
- Enum values can be plain strings, or `{ "key": "...", "label": "..." }` for a display label distinct from the stored value
- `label` on every field — drives the admin panel's AutoForm
- `search: true` on a field marks it as part of that entity's basic text match; entity-level `"search": { "enabled": true, ... }` (see below) is the real full-text/faceted search feature

**Entity-level `search`** (only if the developer picked Search as a feature, per relevant entity):
```json
"search": {
  "enabled": true,
  "engine": "typesense",
  "fields": {
    "searchable": ["name", "description"],
    "filterable": ["status", "categoryId"],
    "sortable": ["price", "createdAt"]
  }
}
```
Search is **not** an app-level feature flag — it's declared per-entity like this. Don't add a `features.search` key.

**Ownership:** `"system"` (admin-managed, no owner) or `"user"` (owner-scoped — record has an `ownerId`, and `USER`-role permissions with `:own` scope apply to it). Omitting it behaves like `"user"`.

**Extending a builtin entity** (e.g. adding a field to User) — use the entity key with `extends`, not a new top-level definition:
```json
{
  "User": {
    "extends": "User",
    "label": "User",
    "plural": "users",
    "fields": {
      "companyName": { "type": "string", "optional": true, "label": "Company Name" }
    }
  }
}
```

`label` and `plural` are **required on every entity, extensions included** — it is easy to
assume an extension inherits them from the builtin and validation will reject it.

**Never redeclare a builtin field in an extension.** An extension's fields are merged over
the builtin's, so redeclaring one replaces it — and some builtin fields on User are read by
access control. `authProvider` (`local` | `ldap`) decides whether the password-reset flow
will give the account a local password; shadow it with a plain `string` and the directory
guard stops working, silently, because an unexpected value simply never matches `'ldap'`.
Add fields; do not restate the ones that are there.

### Fields the server owns

A field the application computes must not be in the create or update contract. Otherwise
the API asks the client for a value it has no business setting, and writes whatever
arrives — a share token the caller can choose, a view counter the caller can forge, a
version number the caller can rewrite.

Declare it with `expose`:

```json
"shareId":        { "type": "string", "unique": true, "expose": { "create": false, "update": false } },
"viewCount":      { "type": "int", "default": 0,      "expose": { "create": false, "update": false } },
"currentVersion": { "type": "int", "default": 1,      "expose": { "create": false, "update": false } }
```

The field is still returned on read and still indexed; it is only absent from the
contracts a client posts to.

**`expose` and `access` answer different questions.** `expose` decides whether a field is
in the contract at all — use it for anything the application owns, which no caller should
ever set. `access` restricts a field that IS in the contract to named roles:

```json
"publishStatus": { "type": "enum", "values": ["draft","published"], "default": "draft",
                   "access": { "write": ["APPROVER"] } }
```

`access.write` is enforced on create (the field is dropped, so it falls to its default)
and on update (changing it without the role is a 403; posting it unchanged is fine).
`access.read` hides it from `list()` and `get()`. Both are bypassed by the ADMIN role or
the `system:admin` permission, so **neither can make a field unwritable by everyone** —
that is what `expose` is for. `access: { write: [] }` is an empty restriction, not "nobody".

**`transitions` constrains which states are reachable from which**, which `access` cannot
express — write access says who may write the field, not where it may go:

```json
"publishStatus": {
  "type": "enum", "values": ["draft","awaiting_approval","published"], "default": "draft",
  "transitions": { "draft": ["awaiting_approval"], "awaiting_approval": ["published","draft"], "published": [] }
}
```

Keyed on the state being left. An empty array is terminal, a state absent from the map
has no outgoing moves, and omitting the block leaves the field unconstrained. A create is
checked against `default`, so a record cannot be created already `published`. **Unlike
`access`, this is NOT bypassed by an administrator** — it constrains the move rather than
the mover. Only on `enum` fields. Populate it in the service, a hook, or a default.

**`localized: true` makes a field translatable.** The field itself keeps holding the
value for the app's source locale, so the entity's keying does not change and nothing has
to be migrated:

```json
"headline": { "type": "string", "required": true, "localized": true }
```

It needs a `locales` block in the APP blueprint as well — the field says which fields are
translatable, the app block says whether this app translates at all:

```json
"locales": { "source": "en", "supported": ["en","de","de-AT"], "fallback": { "en-AU": ["en-GB"] } }
```

A field marked `localized` in an app that publishes one locale generates nothing and
behaves as a plain field; generation warns about it. Allowed on `string` and `url` only.
`required` means required in the SOURCE locale — a missing translation is a coverage gap,
not a validation failure. Declare `fallback` only where truncation is wrong (`de-AT`
already reaches `de`, then the source); an empty array is a deliberate full stop, which is
how a script tag avoids truncating into a different script. `ContentBlock.title`,
`ContentBlock.body` and `MediaAsset.alt` already ship localized, so `features.cms` plus a
`locales` block is all a multi-locale content app needs. Read with
`inLocale(id, locale)`, which reports per field which locale each value came from and
whether the source has changed since it was translated. See `.radish/docs/datalayer/locale.md`.

`expose` takes `contracts`, `create`, `update` and `read`, each a boolean. A field marked
`internal: true` is hidden from all of them and can be opted back in individually.

Two cases are handled for you and need no declaration: **`ownerId`**, stamped from the auth
context, and the **tenant field** on a partitioned entity, stamped from the caller's tenant
and immutable afterwards. Both are already optional on create and absent from update.

### `{name}.roles.json` — roles and permissions

```json
{
  "version": 1,
  "roles": {
    "USER": {
      "label": "User",
      "description": "Can manage their own records",
      "isSystem": true,
      "permissions": ["product:view:own", "order:*:own"]
    },
    "ADMIN": {
      "label": "Administrator",
      "description": "Full system access",
      "isSystem": true,
      "permissions": []
    }
  }
}
```

`version`, and `label` + `description` + `isSystem` + `permissions` on every role, are all
**required** — validation fails without them. `isSystem: true` marks a role the app depends
on, so the admin UI will not let it be deleted or renamed; use `false` for roles the
customer invented (`MODERATOR`, `REVIEWER`).

#### Permission format

Entity name is **lowercase-singular**, matching the entity key: `product`, not `Product` or
`products`.

**There are exactly eleven questions the generated services ask.** A permission that is not
one of these — or a wildcard expanding to one — validates against the schema, seeds into
the database, displays in the admin panel as a permission the role holds, and **confers
nothing at all**. The failure is silent: reads come back empty rather than 403.

```
<entity>:view:all     <entity>:view:own
<entity>:edit:all     <entity>:edit:own
<entity>:delete:all   <entity>:delete:own
<entity>:archive:all  <entity>:archive:own
<entity>:restore:all  <entity>:restore:own
<entity>:create
```

Four things that are easy to get wrong, and all four were found in real blueprints:

- **`create` takes NO scope.** `product:create`, never `product:create:own` — creating a
  record has no existing owner to compare against, so the scoped form answers nothing.
- **Every other action REQUIRES a scope.** `product:view` is not shorthand for
  `product:view:own`; it matches neither question and grants nothing.
- **`delete` and `archive` are different permissions.** `delete` gates the hard `remove()`
  only. The generated admin panel archives rather than deletes, so a role granted
  `note:delete:own` and not `note:archive:own` gets a 403 from a button it appears
  entitled to press. If the app soft-deletes, grant `archive` — and `restore` if it
  un-archives.
- **The verbs are `view` and `edit`.** Not `read`, not `update`. And there is no `manage`,
  no `approve`, no `review` — a domain verb is not a permission, it is a feature the UI
  implements on top of these.

`:scoped` is **not** a scope. Scope-based access is declared on the ENTITY in the types
blueprint (`"scope": { "field": "householdId", "matchUserField": "householdId" }`) and
needs no permission at all — it exists to express access a role cannot describe. A
`:scoped` grant does nothing.

Wildcards are allowed and do work: `order:*:own` confers every own-scoped action on orders,
`order:view:*` both view scopes, `order:*` everything on orders. **`"*"` alone is not
valid** and neither is a `*` in the entity position, so there is no way to write "every
entity". Note that a wildcard can only arrive through this blueprint and the Sync button —
`RoleService` refuses to add one through the API — so do not rely on an admin adding it
later.

The ADMIN role ships with `"permissions": []` and still sees everything, because the
builtin role carries `system:admin`, which the matcher treats as satisfying every question.
Follow that — but know the mechanism, because it is a permission and not a hardcoded rule:
**if you override ADMIN with `isSystem: false` and an explicit permission list, grant
`system:admin` or the bypass is gone.** For every other role, list entities explicitly.

#### Check the permissions actually do something

`radish-cli validate .` reports any grant that answers none of the eleven questions, names
the roles that hold it, and prints the vocabulary. Treat a report there as a blueprint bug
and fix it before showing the developer — a role that reads as capable and confers nothing
is the single most common defect found in existing blueprints, and it is invisible until
somebody logs in as that role.

### `{name}.app.json` — app metadata

```json
{
  "version": 1,
  "app": {
    "name": "My App",
    "description": "Description",
    "domain": "ecommerce"
  },
  "features": {
    "cms": false,
    "grants": false,
    "datasets": false
  }
}
```

Only set the feature flags the developer actually asked for to `true`; leave the rest `false` (or omit them — they default to off).

**All three blueprints need a top-level `"version": 1`.** Validation fails without it, and
the error names the missing property rather than explaining it.

### Validate before you show anything

Every example above is checked against `@abeedoo/radish-schemas` — but the schema moves, so
do not trust them over the validator. Run `radish-cli validate .` as soon as the three files
exist, fix what it reports, and only then summarise for the developer. Showing a summary of
blueprints that do not validate wastes a review round.

## Step-by-step

1. Have the conversation above (name/description, entities, roles, features).
2. Write the three JSON files to `blueprints/{name}.types.json`, `blueprints/{name}.roles.json`, `blueprints/{name}.app.json`. Create the `blueprints/` directory if it doesn't exist.
3. Validate:
   ```
   radish-cli validate .
   ```
   If validation fails, fix the blueprint files directly based on the error output and re-validate — don't ask the developer to fix JSON by hand.
4. Show a short summary of what was generated (entity list with field counts, roles, enabled features) and ask if it looks right before moving on.
5. Offer to generate the full app:
   ```
   radish-cli create app {name} --blueprints ./blueprints
   ```
   Pass `.` as the directory argument (`radish-cli create app <name> .`) if the developer wants to generate into the current directory rather than a new subdirectory. Add `--seed` to seed roles and an admin user.

There is no `--mock` flag — the `mock` command was retired. For sample records afterwards, run `radish-cli seed . --sample`, or generate them from **/admin/system/mock** in the admin panel, which is the supported route because it runs against the same services as the rest of the app.

Only run `create app` after the developer confirms the blueprints look right — don't generate code on a first draft they haven't reviewed.

6. `create app` also generates a conformance suite. Mention it once, then move on:

   ```
   npm test
   ```

   It proves the app's own roles blueprint against the generated code and exercises the
   access layers per entity against a real MongoDB. If it reports permissions that "confer
   nothing", that is the same finding `validate` makes — fix the blueprint, not the test.
   There is no longer a `scripts/test.sh`; it printed a success message without running
   anything and has been removed.

7. Once `create app` succeeds, say what they now have and where to continue. Blueprint design
   needed no editor; the generated app is a few hundred files and development does. So if
   this is a CLI session — `radish init` starts one automatically — point them at the editor.
   Check which terminal you are in rather than assuming, because the step differs:

   ```bash
   echo $TERM_PROGRAM      # "vscode" → already in the editor
   ```

   - **In VS Code's terminal:** exit this session and open the Claude Code panel.
   - **Anywhere else:** `code .` first, then the panel.

   Either way `create app` has regenerated `CLAUDE.md`, which now opens with a **Start
   here** block telling the next session to begin the UI interview on its own. The
   developer should not have to type `/ui` — if they do, that block failed and is worth
   reporting.

## Last step: write the session log

Write `workspace/init-sessions/<YYYY-MM-DD>-<app-name>.md`. Create the directory if
needed. Do this even if the session ended early or the blueprints were never generated.

The blueprints are the one artefact everything else is derived from, and the reasoning
behind them is the first thing lost. Six months on, a field looks arbitrary, an entity
looks redundant, and nobody can tell a deliberate modelling choice from an accident — so
the next person either preserves a mistake or reverses a decision for reasons already
considered and rejected. The blueprint records *what* was decided; this records *why*.

It is also the only place the interview itself is visible. If a question was confusing, if
the developer picked an option that turned out wrong, or if the schema rejected something
this skill told you to write, that is a defect in the skill or the generator — and it is
invisible upstream unless it is written down here.

```markdown
# Blueprint session — <date> — <app name>

## What the developer said they wanted
Their words, verbatim, for the parts that shaped the model. Not your summary.

## Interview answers
Each question and the option chosen, including tenancy, ownership and features.
Note anything you inferred rather than asked, and why.

## The model, and why
Each entity in a line: what it holds and why it is its own entity. Call out the
judgement calls — what you merged, what you split, what you deliberately left out.

## Ownership, tenancy and access
The boundary, the membership field, and how visibility is meant to work. If
visibility is expressed as a field AND as grants, say so explicitly — that collision
blocks create/update and is worth catching before it bites.

## Deferred
Anything discussed and not modelled, with enough detail to resume cold.

## Problems hit
Validation failures, skill text that contradicted the schema, flags that no longer
exist. These are upstream defects — the same note belongs in the radish-cli
knowledge vault.

## Commands run
The exact `radish-cli` invocations, and what each produced.
```

---

@init.custom.md

---
description: Run health checks on your Radish project
---
<!-- ═══════════════════════════════════════════════════════════
     🌱 RADISH CLI — AUTO-GENERATED
     ⚠️  DO NOT EDIT — overwritten by every `radish init` and
     `radish create app` so upstream fixes reach this project.
     Project-specific guidance belongs in .claude/commands/diagnose.custom.md
     The YAML frontmatter above is required: without it the slash command
     does not register and /diagnose fails with "no skills found".
     ═══════════════════════════════════════════════════════════ -->

# Diagnose

*A Radish CLI skill — do not edit. It is overwritten on every `radish init` and `radish create app`; your own guidance goes in `.claude/commands/diagnose.custom.md`.*

Run comprehensive health checks on a Radish project and surface actionable fixes.

## $ARGUMENTS

If arguments specify a particular area (e.g. "search", "blueprints", "datalayer"), focus on that area. Otherwise run the full suite.

---

## Instructions

Work through the checks below in order. Report results as a summary table at the end with ✅ / ⚠️ / ❌ per check, then detail any failures with concrete fix instructions.

### Step 1: Locate the project

Find the app root — the directory containing `blueprints/` or a `.radish/` directory:

```bash
ls blueprints/*.types.json 2>/dev/null || ls .radish/ 2>/dev/null
```

If neither exists, tell the developer this doesn't look like a Radish project and suggest `radish init` to bootstrap one.

### Step 2: Blueprint validation

If `blueprints/` exists, validate all blueprints:

```bash
radish-cli validate .
```

**`validate` now reports two kinds of problem, and the second is not a schema error.**
Below the per-file results it checks the roles blueprint against the permissions the
generated services actually consult, and names any grant that answers none of them. Treat
that as a real defect: such a permission validates, seeds, and displays in the admin panel
as held, while conferring nothing — and it fails silently, as empty result sets rather than
a 403, because callers tend to `.catch(() => ({ items: [] }))`. The report prints the
eleven questions the services ask; the usual causes are a missing scope (`x:view` rather
than `x:view:own`), a scope on `create` (which takes none), `read`/`update` where this
generator asks `view`/`edit`, or `:scoped`, which is not a permission at all. Fix the
blueprint and re-run. `radish-cli validate . --strict` makes it an exit-1 failure for CI.

Report any schema validation errors verbatim. Common fixes:
- Missing `label` on a field → add `"label": "Human Readable Name"`
- Unknown field type → check against: `string`, `int`, `float`, `boolean`, `isoDate`, `enum`, `objectId`, `url`, `string[]`, `objectId[]`, `int[]`, `object`, `any`, `encryptedKey`, `secretKey`
- Missing `values` on enum field → add `"values": ["option1", "option2"]`
- Missing `ref` on objectId field → add `"ref": "EntityName"`

### Step 3: Blueprint hash verification

If the app has been generated (`.radish/` exists), check for drift:

```bash
radish-cli verify .
```

This detects:
- **Modified files** — generated files edited by hand (hash mismatch)
- **Orphan files** — generated files from entities that no longer exist in blueprints

For modified files, ask the developer whether the changes are intentional customizations (in which case they should be preserved) or accidental edits (in which case regenerating will restore them).

`verify` also reports **"files the generator does not track, and would write differently"**.
These are app-owned paths — public auth pages, the landing page, the admin config — where
the app's copy differs from what the generator would emit now. It cannot tell a fix worth
backporting from a misreading worth dropping, so read them rather than acting on the count.
If one is a genuine improvement, it belongs in the generator: file it and backport, because
a fix that lives only in one app reaches no other.

### Step 4: Doctor (comprehensive)

Run the full doctor check which covers validation, drift, orphans, and search:

```bash
radish-cli doctor .
```

This is a superset of steps 2-3 but also checks:
- Search index health (if search entities exist)
- Cross-reference integrity between blueprints
- **Access without a role** — entities an install has made readable *and writable* by
  scope membership or by a Grant, neither of which requires any permission. Not a fault;
  it is what those two layers are for. It is printed because `roles.json` cannot show it,
  so anyone auditing access from the roles blueprint alone would conclude nobody can read
  the entity. Relay the list when the developer is asking who can see what.
- The same permission-grant report `validate` produces.

### Step 5: Search health (if applicable)

If the project has entities with `search.enabled: true`, check search infrastructure:

```bash
radish-cli search status .
radish-cli search doctor .
```

Common issues:
- **Search engine unreachable** → check that Typesense is running and `TYPESENSE_*` env vars are set
- **Index drift** — schema in Typesense doesn't match the blueprint → run `radish-cli search reindex .`
- **Missing collections** → run `radish-cli search reindex .` to create them

### Step 6: Dependencies

Check that generated packages have their dependencies installed:

```bash
# Check core datalayer
if [ -f .radish/lib/datalayer/package.json ]; then
  cd .radish/lib/datalayer && npm ls --depth=0 2>&1 | grep -E "MISSING|ERR" || echo "✅ Dependencies OK"
  cd -
fi
```

Common fix: `cd .radish/lib/datalayer && npm install`

### Step 7: Environment

Check for required environment variables:

```bash
# Check .env or .env.local
cat .env 2>/dev/null || cat .env.local 2>/dev/null || echo "No .env file found"
```

Required variables for a typical Radish app:
- `MONGO_URL` or `DATABASE_URL` — MongoDB connection string
- `SESSION_SECRET` — session cookie signing key. `RADISH_ENCRYPTION_KEY` is the fallback,
  and is also what `encryptedKey` fields use
- `ORIGIN` — the app's public URL (`https://app.example.com`). **In production this is not
  optional:** absolute links the server builds (password reset, invitations, sitemap) throw
  rather than guess, so a missing `ORIGIN` means reset emails are never sent. Unset is fine
  in development. Report it as a finding only when `NODE_ENV=production`
- `TYPESENSE_API_KEY` + `TYPESENSE_URL` (only if search is enabled)

> Do not report `JWT_SECRET` or `AUTH_SECRET` as missing. This list used to name both and
> the generated code reads neither, so every healthy app was diagnosed with two faults.

### Summary

Present results as:

```
## Project Health Report

| Check | Status | Notes |
|-------|--------|-------|
| Blueprint validation | ✅ | 4 entities, all valid |
| Hash verification | ⚠️ | 2 files modified |
| Search health | ❌ | Typesense unreachable |
| Dependencies | ✅ | All installed |
| Environment | ⚠️ | Missing JWT_SECRET |
```

Then list actionable fixes for any ⚠️ or ❌ items, with exact commands to run.

---

@diagnose.custom.md

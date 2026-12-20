---
description: Show current project state — blueprints, entities, roles, features, generation status
---
<!-- ═══════════════════════════════════════════════════════════
     🌱 RADISH CLI — AUTO-GENERATED
     ⚠️  DO NOT EDIT — overwritten by every `radish init` and
     `radish create app` so upstream fixes reach this project.
     Project-specific guidance belongs in .claude/commands/status.custom.md
     The YAML frontmatter above is required: without it the slash command
     does not register and /status fails with "no skills found".
     ═══════════════════════════════════════════════════════════ -->

# Project Status

*A Radish CLI skill — do not edit. It is overwritten on every `radish init` and `radish create app`; your own guidance goes in `.claude/commands/status.custom.md`.*

Give the developer a quick snapshot of where their Radish project stands.

## Instructions

### 1. Detect project state

Check what exists:

```bash
ls blueprints/*.types.json blueprints/*.roles.json blueprints/*.app.json 2>/dev/null
ls .radish/ 2>/dev/null
ls package.json 2>/dev/null
```

Classify the project:

| State | Meaning |
|-------|---------|
| No `blueprints/` | Not initialized — suggest `radish init` |
| `blueprints/` exists but empty | Initialized, no blueprints yet — suggest `/init` |
| Blueprint files exist | Blueprints defined, not yet generated — summarize and suggest `radish create app` |
| `.radish/` exists | App has been generated — full status report |

### 2. Blueprint summary

If blueprint files exist, read them and report:

**Entities** — list each with field count, ownership, and relationships:

```
## Entities (4)

| Entity | Fields | Ownership | References |
|--------|--------|-----------|------------|
| Product | 8 | system | Category |
| Category | 3 | system | — |
| Order | 6 | user | Product |
| Review | 4 | user | Product |
```

**Roles** — list each with permission count:

```
## Roles (3)

| Role | Label | Permissions |
|------|-------|-------------|
| USER | User | 6 (product:view:all, order:*:own, review:*:own, ...) |
| MANAGER | Manager | 12 (product:*, order:view:all, ...) |
| ADMIN | Administrator | * (unrestricted) |
```

**Features** — what's enabled:

```
## Features

- Search: Product (name, description), Category (name)
- CMS: disabled
- Grants: disabled
- Datasets: disabled
```

**User extensions** — if any entity uses `extends`:

```
## User Extensions

- User: +companyName (string), +department (string)
```

### 3. Generation status (if app is generated)

If `.radish/` exists, also report:

- **Stack**: Node/SvelteKit/MongoDB (or Laravel if applicable)
- **Last generated**: check file timestamps on `.radish/`
- **Drift**: run `radish-cli verify .` silently and report modified/orphan counts
- **Dependencies**: check if `node_modules` exists in generated packages

```
## Generation Status

- Stack: Node/SvelteKit/MongoDB
- Generated: 2026-09-10 14:32
- Drift: 2 files modified, 0 orphans
- Dependencies: installed ✅
```

### 4. Suggested next steps

Based on the state, suggest 1-3 concrete next actions:

- **No blueprints**: "Run `/init` to design your app, or describe what you want to build."
- **Blueprints exist, not generated**: "Blueprints look ready. Run `radish-cli create app {name}` to generate, or `/add-entity` to add more entities first."
- **Generated, clean**: "App is up to date. Run `npm run dev` to start developing, or `npm test` to check the generated access control against your roles blueprint."
- **Generated, drift detected**: "2 files were modified since generation. Run `/diagnose` for details, or `radish-cli verify .` to see which files changed."

---

@status.custom.md

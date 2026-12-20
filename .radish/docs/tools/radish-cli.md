---
sidebar_label: CLI Reference
sidebar_position: 1
---

# CLI Reference

Complete reference for Radish CLI v0.20.x commands and workflows.

## Installation

### Global Installation

```bash
npm install -g radish-cli
```

### Local Development

```bash
# From the CLI repo root
npm install
npm link   # or: npm install -g .
```

### Check Version

```bash
radish-cli --version
```

## Commands

### `init`

Initialize a new Radish project with Claude Code skills.

```bash
radish-cli init [dir] [options]
```

**Arguments:**
- `[dir]` - Project directory (default: `.`)

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--name <name>` | App name | Directory name |
| `--desc <description>` | App description | - |

**Examples:**

```bash
# Initialize in current directory
radish-cli init

# Initialize in a specific directory with a name
radish-cli init ./my-project --name my-app --desc "A task manager"
```

### `create`

Interactive mode that walks through app setup with prompts for name, location, and features. Optionally launches an AI-powered wizard to generate blueprints from natural language.

```bash
radish-cli create
```

Running `create` without a subcommand enters interactive mode. Use the subcommands below for non-interactive usage.

### `create datalayer` without `--schema`

Omitting `--schema` does **not** mean "use a sample". It resolves in this order:

1. **A blueprint in `./blueprints/`** — the normal case. Regenerating an existing app is
   what the bare command means, and it prints which file it chose.
2. **Several blueprints** — stops and lists them, with a `--schema` line to copy.
3. **An existing `.radish/` and no blueprint** — refuses. Writing a sample over a
   generated app would replace its datalayer. `--force-preset` overrides.
4. **An empty directory** — scaffolds the `--preset` sample (`library` by default).

Before 0.25.0 this fell straight to the sample, so a missing `--schema` in a real app
silently replaced the datalayer and exited 0.

### Regeneration safety

Generators are safe to re-run. **The admin panel asks whether you changed a file, not
what kind of file it is:**

```
the file matches what we last wrote  →  updated with the improved version
the file does not match              →  kept, and named in the output
the file is not there                →  written
```

So you keep every page you have customised and still receive fixes to every page you have
not. Nothing has to be classified in advance, and the run tells you which files stopped
tracking updates:

```
✏️  kept 2 file(s) you have customised:
   src/routes/(admin)/admin/+page.svelte
   src/lib/admin-config.ts
   These no longer track generator updates. `--force` overwrites them.
```

`--force` takes the generated version back — for everything, or for named paths:

```bash
radish-cli create admin .                                            # keep my edits
radish-cli create admin . --force                                    # take all updates
radish-cli create admin . --force 'src/routes/(admin)/admin/+page.svelte'
```

**The first run after upgrading is different.** It has no record of what it wrote
previously, so it keeps the fixed list below and records what it writes; from the second
run on, the rule above applies. It says so when it does this. A file the old list
protected and that never got a recorded hash — a login page you hardened years ago — stays
protected permanently, because the generator genuinely cannot tell whether it wrote it.

| command | preserved without a recorded hash |
|---|---|
| `create skeleton` | `src/hooks.server.ts`, `src/app.css`, `src/app.html`, `src/app.d.ts`, `src/routes/+page.svelte`, `src/routes/(public)/+layout.server.ts`, `.env` |
| `create admin` | `src/lib/admin-config.ts`, `src/routes/(public)/login/+page.svelte`, `+page.server.ts`, and anything it emits outside `(admin)/` |

`create skeleton` still uses that list outright — its output has no record yet. `.env` is
never overwritten by anything: it holds `SESSION_SECRET` and `RADISH_ENCRYPTION_KEY`, and
rotating the second one makes every encrypted column permanently unreadable.

Datalayer output — models, repositories, services, contracts, metadata, API routes — is
regenerated in place and has no record either. **Edits to those are lost on the next run.**
Put project-specific behaviour elsewhere, or in `.claude/commands/radish.custom.md`, which
is never overwritten.

#### What the generator recorded: `.radish/GENERATED.json`

Each run records a hash of every file it wrote. `radish verify` compares that against the
tree and tells you what you have changed:

```
🎨 Generated layers:
   admin, components — 124 recorded file(s)
   ✏️  1 customised by this app:
      src/lib/admin-config.ts
```

Commit this file. It is how a later run tells your edits from its own output, and it is
the only record of which generated files you have taken ownership of. Delete it and the
next run falls back to the fixed list and starts again.

A preserved file keeps the hash from when it was first written, so a scaffold you have
never touched still reads as unchanged and keeps receiving updates. A file with no entry
at all — anything generated before this existed — means the generator cannot tell, and it
leaves it alone rather than guessing.

#### Styles: `src/app.css` and `src/theme.css`

`src/app.css` is the Tailwind entry point and yours — your `@source` globs, `@plugin`
lines, `@theme` variables and plain CSS. `src/theme.css` is generated from the theme
blueprint and rewritten on every run.

```css
/* src/app.css — preserved */
@import "tailwindcss";
@source "../node_modules/@abeedoo/radish-components/dist/**/*.svelte";
@plugin "daisyui";

@import './theme.css';      /* generated — rewritten on every run */

/* your styles go here, after the import, so they win */
```

Until 0.29.0 both lived in `app.css`, which the theme layer rewrote whole — so global
styles added to it were lost on the next `create app`, despite the file being listed as
preserved above. Splitting them gives each file one writer, which is what makes the
listing true.

**Existing apps are migrated in place.** The first run after upgrading adds the `@import`
to your `app.css` and moves the theme into `theme.css`, naming what it moved:

```
⇄ src/app.css: now imports the generated src/theme.css
   - moved to theme.css: theme block "acme"
   - moved to theme.css: body rule
```

Only what the generator wrote is moved. If you tuned the palette by hand in an app with
no theme blueprint, or edited the `body` rule, that stays in `app.css` — reported as
`↷ left in app.css` — and keeps overriding the generated version, because it now sits
after the import. If the run cannot find anywhere to put the import it says so and
changes nothing; add `@import './theme.css';` after `@plugin "daisyui";` yourself.

### `create app`

Generate a complete full-stack application (skeleton + datalayer + admin panel).

No UI layer: there is no UI blueprint and no UI generator. The app's own interface is
written on top of the generated services — `/ui` in Claude Code has the conventions.

```bash
radish-cli create app <appName> [directory] [options]
```

**Arguments:**
- `<appName>` - Application name (used for directory, database, cookie prefix)

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--out-dir <path>` | Output directory | `.` |
| `--blueprints <path>` | Path to blueprints directory | `./blueprints` |
| `--description <desc>` | App description | `A full-stack SvelteKit application` |
| `--mongo-db <name>` | MongoDB database name | Derived from app name |
| `--seed` | Seed the database after generation | `false` |
| `--mock` | Generate mock data after seeding | `false` |
| `--mock-count <number>` | Number of mock records per entity | `10` |
| `--dry` | Dry run (show what would be generated) | `false` |
| `--in-place` | **Deprecated** — pass `.` as the directory argument instead | `false` |

**Examples:**

```bash
# Full app from blueprints with seed and mock data
radish-cli create app my-app --blueprints ./blueprints --seed --mock

# Custom mock count
radish-cli create app my-app --blueprints ./blueprints --seed --mock --mock-count 20

# Custom output directory
radish-cli create app my-app --out-dir ./projects --blueprints ./my-blueprints

# Generate into current directory
radish-cli create app my-app .

# Dry run to preview
radish-cli create app my-app --dry
```

**What gets generated:**
- SvelteKit skeleton (package.json, svelte.config.js, Dockerfile, docker-compose.yml, .gitlab-ci.yml)
- Datalayer (contracts, models, repos, services, routes)
- Admin panel (dashboard, user management, entity CRUD)
- Setup route at `/setup` for first-time admin creation
- SEO infrastructure (sitemap.xml, robots.txt, llms.txt)

### `create datalayer`

Generate a data layer with full control over options.

```bash
radish-cli create datalayer <outDir> [options]
```

**Arguments:**
- `<outDir>` - Output directory (e.g., `.`, `./my-app`)

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--app-name <name>` | Friendly app name (used for DB name and UI title) | Directory name |
| `-s, --schema <path>` | Path to blueprint schema file (JSON or YAML) | - |
| `--preset <name>` | Built-in sample: `todo` or `library` | `library` |
| `--db <adapter>` | Database adapter: `mongo` or `prisma` | `mongo` |
| `--api-adapter <adapter>` | HTTP framework: `sveltekit` or `fastify` | `sveltekit` |
| `--api-symlink <path>` | Symlink API routes to existing app directory | - |
| `--docker <mode>` | Docker compose setup: `none`, `mongo`, or `full` | `none` |
| `--seed` | Auto-seed database after generation | `false` |
| `--db-url <url>` | Database connection URL for seeding | - |
| `--features <list>` | Comma-separated feature flags: `cms`, `grants`, `datasets`, `fileUploads` | - |
| `--stack <stack>` | Target stack: `node` or `laravel` | `node` |
| `--dry` | Dry run (show files without writing) | `false` |

**Examples:**

```bash
# Basic generation with library preset
radish-cli create datalayer ./my-app

# With custom schema
radish-cli create datalayer . --schema ./blueprints/app.types.json

# File uploads without the four CMS entities
radish-cli create datalayer . --schema ./blueprints/app.types.json --features fileUploads

# Integrated mode with API symlink
radish-cli create datalayer . --api-symlink ./my-sveltekit-app

# Docker compose with MongoDB
radish-cli create datalayer . --docker mongo

# Laravel stack
radish-cli create datalayer . --stack laravel --schema ./blueprints/types.json

# With database seeding
radish-cli create datalayer . --seed --db-url mongodb://localhost:27017/mydb

# Dry run to preview files
radish-cli create datalayer . --dry
```

### `create skeleton`

Create a complete SvelteKit app skeleton with all config files.

```bash
radish-cli create skeleton <appName> [options]
```

**Arguments:**
- `<appName>` - Application name

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--out-dir <path>` | Output directory | `.` |
| `--description <desc>` | App description | `A full-stack SvelteKit application` |
| `--mongo-db <name>` | MongoDB database name | Derived from app name |
| `--framework <name>` | UI framework: `sveltekit` | `sveltekit` |
| `--dry` | Dry run (show files without writing) | `false` |

### `create auth`

Generate auth-only data layer (User/Role/Permission + auth system).

```bash
radish-cli create auth <outDir> [options]
```

**Arguments:**
- `<outDir>` - Output directory

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--app-name <name>` | Friendly app name (used for DB name and UI title) | - |
| `--db <adapter>` | Database adapter: `mongo` or `prisma` | `mongo` |
| `--full` | Generate complete project (scripts, docs, etc.) | `false` |
| `--api-adapter <adapter>` | HTTP adapter: `sveltekit` or `fastify` | `sveltekit` |
| `--api-symlink <path>` | Create symlink from target app to generated API routes | - |
| `--docker <mode>` | Docker compose: `none`, `mongo`, or `full` | `none` |
| `--dry` | Dry run | `false` |

### `create admin`

Generate admin panel with CRUD pages for all entities.

```bash
radish-cli create admin <outDir> [options]
```

**Arguments:**
- `<outDir>` - Output directory (the app root)

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `-s, --schema <path>` | Path to types blueprint (JSON or YAML) | - |
| `--app-name <name>` | App display name | - |
| `--dry` | Dry run (show files without writing) | `false` |

### `generate`

Generate JSON blueprints from a natural language description using AI. Requires webhooks configured in `.radish.config.json`.

```bash
radish-cli generate [options]
```

Running `generate` without a subcommand runs the full pipeline: app, types, roles, ui, components, theme (same as `generate all`).

**Subcommands:** `all`, `app`, `types`, `roles`, `ui`, `components`, `theme`

#### `generate all` (default)

Generate all blueprints in sequence (app -> types -> roles -> ui -> components -> theme).

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--name <name>` | Project name | - |
| `--desc <description>` | App description | - |
| `-f, --file <path>` | Read description from a file (txt, md, etc.) | - |
| `--out <dir>` | Output directory for blueprints | `./blueprints` |
| `--run` | Immediately run `create app` after generation | `false` |

**Examples:**

```bash
# Generate all blueprints interactively
radish-cli generate --name my-app --desc "A task manager"

# Generate from a spec file
radish-cli generate --name my-app --file spec.md

# Generate and immediately create the app
radish-cli generate --name my-app --file prd.txt --run
```

#### `generate app`

Generate just the app blueprint.

| Option | Description | Default |
|--------|-------------|---------|
| `--name <name>` | Project name | - |
| `--desc <description>` | App description | - |
| `-f, --file <path>` | Read description from a file | - |
| `--out <dir>` | Output directory for blueprints | `./blueprints` |

#### `generate types`

Generate just the types blueprint.

| Option | Description | Default |
|--------|-------------|---------|
| `--name <name>` | Project name | - |
| `--desc <description>` | App description | - |
| `-f, --file <path>` | Read description from a file | - |
| `--out <dir>` | Output directory for blueprints | `./blueprints` |
| `--app <path>` | Path to app.json for context | - |

#### `generate roles`

Generate just the roles blueprint.

| Option | Description | Default |
|--------|-------------|---------|
| `--name <name>` | Project name | - |
| `--desc <description>` | App description | - |
| `-f, --file <path>` | Read description from a file | - |
| `--out <dir>` | Output directory for blueprints | `./blueprints` |
| `--app <path>` | Path to app.json for context | - |
| `--types <path>` | Path to types.json for context | - |

#### `generate components`

Generate just the components blueprint.

| Option | Description | Default |
|--------|-------------|---------|
| `--name <name>` | Project name | - |
| `--desc <description>` | App description | - |
| `-f, --file <path>` | Read description from a file | - |
| `--out <dir>` | Output directory for blueprints | `./blueprints` |
| `--app <path>` | Path to app.json for context | - |
| `--types <path>` | Path to types.json for context | - |

#### `generate theme`

Generate just the theme blueprint.

| Option | Description | Default |
|--------|-------------|---------|
| `--name <name>` | Project name | - |
| `--desc <description>` | App description | - |
| `-f, --file <path>` | Read description from a file | - |
| `--out <dir>` | Output directory for blueprints | `./blueprints` |
| `--app <path>` | Path to app.json for context | - |
| `--components <path>` | Path to components.json for context | - |

**Examples (subcommands):**

```bash
radish-cli generate app --name my-app --file prd.txt
radish-cli generate types --app ./blueprints/my-app.app.json
radish-cli generate roles --app ./blueprints/my-app.app.json --types ./blueprints/my-app.types.json
radish-cli generate components --app ./blueprints/app.json --types ./blueprints/types.json
```

### `validate`

Validate Radish blueprint files (JSON or YAML) against schemas.

```bash
radish-cli validate [app-path] [options]
```

**Arguments:**
- `[app-path]` - Path to the application directory (default: `.`)

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `-t, --types <path>` | Path to types blueprint file | - |
| `-r, --roles <path>` | Path to roles blueprint file | - |
| `-a, --app <path>` | Path to app blueprint file | - |
| `-v, --verbose` | Show detailed validation errors | `false` |

**Examples:**

```bash
# Validate all blueprints in current directory
radish-cli validate

# Validate specific blueprints
radish-cli validate --types ./blueprints/app.types.json --roles ./blueprints/app.roles.json

# Verbose output
radish-cli validate -v
```

### `doctor`

Run comprehensive project health checks (validation, drift, orphans, search).

```bash
radish-cli doctor [app-path] [options]
```

**Arguments:**
- `[app-path]` - Path to the application directory (default: `.`)

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `-v, --verbose` | Show detailed findings | `false` |

**Examples:**

```bash
radish-cli doctor
radish-cli doctor ./my-app --verbose
```

### `verify`

Verify that generated code matches the current blueprint.

```bash
radish-cli verify [app-path] [options]
```

**Arguments:**
- `[app-path]` - Path to app directory (default: `.`)

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--verbose` | Show detailed information | `false` |
| `--strict` | Exit 1 on any finding (foreign files, warnings) | `false` |

**Exit codes:**
- `0` - Generated code matches blueprint
- `1` - Generated code out of sync with blueprint (or any finding in strict mode)

**Examples:**

```bash
# Basic verification
radish-cli verify

# Verbose output with details
radish-cli verify --verbose

# Strict mode for CI
radish-cli verify --strict || exit 1
```

### `info`

Display manifest information about generated code.

```bash
radish-cli info [app-path] [options]
```

**Arguments:**
- `[app-path]` - Path to app directory (default: `.`)

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--json` | Output as JSON | `false` |

**Examples:**

```bash
# Human-readable info
radish-cli info

# JSON output for scripting
radish-cli info --json
radish-cli info --json | jq '.radishVersion'
```

### `browse`

Launch the data browser for a Radish-generated application.

```bash
radish-cli browse [app-path] [options]
```

**Arguments:**
- `[app-path]` - Path to the Radish app directory (default: `.`)

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `-p, --port <port>` | Port to run browser on | `5173` |
| `--build` | Build browser for production instead of dev mode | `false` |

**Examples:**

```bash
# Launch data browser for current directory
radish-cli browse

# Launch on custom port
radish-cli browse ./my-app --port 3000

# Build for production
radish-cli browse --build
```

### `rotate-keys`

Re-encrypt every stored secret under the primary encryption key.

```bash
radish-cli rotate-keys [app-path] [options]
```

| Option | Description | Default |
|--------|-------------|---------|
| `--db-url <url>` | MongoDB connection string | `MONGO_URL` |
| `--dry` | Report what would change, write nothing | `false` |

Rotation is an online operation because each encrypted value carries the id of the key that
wrote it:

1. Generate a key — `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
2. Put it **first**, keeping the old one: `RADISH_ENCRYPTION_KEYS=k2:<new>,k1:<old>`
3. Deploy. New writes use `k2`; existing `k1` values still read.
4. `radish-cli rotate-keys` — rewrites `k1` values under `k2` while the app serves traffic.
5. Once a re-run reports 0 rotated, drop `k1` and redeploy.

Idempotent and safe to interrupt: records already on the primary key are skipped, so
re-running after a failure costs a scan and changes nothing. Step 5 is the only destructive
moment, and by then nothing needs the old key.

Migrating from the single `RADISH_ENCRYPTION_KEY`? Keep it set alongside the keyring during
rotation — values written under it were encrypted with a derived key and are read as
`legacy`. Drop it once rotation reports nothing left.

### `seed`

Seed the database with roles, an admin user, and sample data.

```bash
radish-cli seed [app-path] [options]
```

**Arguments:**
- `[app-path]` - Path to app directory (default: `.`)

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--db-url <url>` | MongoDB connection URL (overrides `MONGO_URL` env var) | From `.env` |
| `--fixtures <path>` | Path to custom fixtures directory | - |
| `--sample` | Also seed sample data for custom entities | `false` |
| `--content` | Seed ContentBlock records from components.json defaultContent | `false` |
| `--sync-roles` | Only sync roles and permissions (non-destructive, production-safe) | `false` |
| `--generate` | Generate fixture templates and save to fixtures/ directory | `false` |

**Behavior notes:**
- Role seeding populates permissions from the blueprint's `roles.json`
- When a `/setup` route exists (generated by `create app`), admin user creation is skipped -- the setup wizard handles first-time admin onboarding instead
- Reads `MONGO_URL` from the app's `.env` file if `--db-url` is not specified

**Examples:**

```bash
# Full seed (roles + admin + sample data)
radish-cli seed

# Sync roles only after blueprint changes (production-safe)
radish-cli seed --sync-roles

# Seed with sample data for all entities
radish-cli seed --sample

# Seed ContentBlock records
radish-cli seed --content

# Generate fixture templates
radish-cli seed --generate

# With explicit database URL
radish-cli seed --db-url mongodb://localhost:27017/myapp

# With custom fixtures
radish-cli seed --fixtures ./my-fixtures
```

### `schema`

Output JSON schemas for blueprint validation.

```bash
radish-cli schema <subcommand> [options]
```

**Subcommands:** `types`, `roles`, `app`, `ui`, `all`

Each subcommand outputs the corresponding JSON schema to stdout.

**Options (all subcommands):**

| Option | Description | Default |
|--------|-------------|---------|
| `-p, --pretty` | Pretty-print the JSON output | `false` |

**Examples:**

```bash
# Output types schema (compact)
radish-cli schema types

# Pretty-print the app schema
radish-cli schema app --pretty

# Output all schemas
radish-cli schema all --pretty

# Pipe to a file
radish-cli schema types --pretty > types.schema.json
```

### `convert`

Convert blueprints between YAML and JSON formats.

```bash
radish-cli convert <path> [options]
```

**Arguments:**
- `<path>` - File or directory to convert

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--to <format>` | Target format: `json` or `yaml` | `json` |
| `--validate` | Validate after conversion | `false` |
| `--dry` | Show what would be converted without writing | `false` |
| `--keep` | Keep original files | `true` |
| `--no-keep` | Remove original files after conversion | - |

**Examples:**

```bash
# Convert YAML blueprints to JSON
radish-cli convert ./blueprints

# Convert a single file to YAML
radish-cli convert ./blueprints/app.types.json --to yaml

# Convert and validate
radish-cli convert ./blueprints --validate

# Dry run
radish-cli convert ./blueprints --dry
```

### `wizard`

Launch the AI-powered blueprint wizard.

```bash
radish-cli wizard [options]
```

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--local` | Run wizard locally instead of web service | `false` |
| `--web` | Run wizard in web mode (opens browser) | `false` |
| `--web-url <url>` | Custom wizard service URL | `https://wizard.radish.dev` |
| `-p, --port <port>` | Port for local wizard | `1455` |
| `--output <path>` | Directory to save blueprints | Current directory |

See [Wizard Reference](./wizard.md) for details on local and web modes.

**Examples:**

```bash
# Launch local wizard
radish-cli wizard --local

# Launch web wizard
radish-cli wizard --web

# Local wizard on custom port with output directory
radish-cli wizard --local --port 3000 --output ./blueprints
```

### `migrate`

Manage schema migrations.

```bash
radish-cli migrate <subcommand> [options]
```

**Subcommands:** `generate`, `status`, `up`, `down`

#### `migrate generate`

Detect schema changes and generate a migration file.

```bash
radish-cli migrate generate [app-path] [options]
```

| Option | Description | Default |
|--------|-------------|---------|
| `--db-url <url>` | MongoDB connection URL | From `.env` |

#### `migrate status`

Show pending migrations.

```bash
radish-cli migrate status [app-path] [options]
```

| Option | Description | Default |
|--------|-------------|---------|
| `--db-url <url>` | MongoDB connection URL | From `.env` |

#### `migrate up`

Run pending migrations.

```bash
radish-cli migrate up [app-path] [options]
```

| Option | Description | Default |
|--------|-------------|---------|
| `--db-url <url>` | MongoDB connection URL | From `.env` |
| `--dry` | Show what would be executed without running | `false` |

#### `migrate down`

Rollback the last applied migration.

```bash
radish-cli migrate down [app-path] [options]
```

| Option | Description | Default |
|--------|-------------|---------|
| `--db-url <url>` | MongoDB connection URL | From `.env` |

**Examples:**

```bash
# Detect changes and generate migration
radish-cli migrate generate

# Check pending migrations
radish-cli migrate status

# Run migrations (dry run first)
radish-cli migrate up --dry
radish-cli migrate up

# Rollback last migration
radish-cli migrate down
```

### `search`

Manage search indexes.

```bash
radish-cli search <subcommand> [options]
```

**Subcommands:** `reindex`, `status`, `doctor`

#### `search reindex`

Rebuild search indexes from MongoDB data.

```bash
radish-cli search reindex [app-path] [options]
```

| Option | Description | Default |
|--------|-------------|---------|
| `--entity <name>` | Reindex a specific entity only | - |
| `--db-url <url>` | MongoDB connection URL | From `.env` |
| `--batch-size <n>` | Documents per batch | `500` |
| `--force` | Drop and recreate indexes (destructive) | `false` |
| `--dry-run` | Show what would happen without making changes | `false` |

#### `search status`

Check search engine health and index status.

```bash
radish-cli search status [app-path]
```

#### `search doctor`

Diagnose drift between blueprint search fields and live Typesense schema.

```bash
radish-cli search doctor [app-path]
```

**Examples:**

```bash
# Rebuild all search indexes
radish-cli search reindex

# Reindex a specific entity
radish-cli search reindex --entity Product

# Dry run
radish-cli search reindex --dry-run

# Check search health
radish-cli search status

# Diagnose search drift
radish-cli search doctor
```

### `deploy`

Deploy application to Coolify.

```bash
radish-cli deploy [app-path] [options]
```

**Arguments:**
- `[app-path]` - Path to the application (default: `.`)

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--prod` | Deploy to production | default |
| `--staging` | Deploy to staging | `false` |
| `--preview` | Create a preview deployment | `false` |
| `--target <name>` | Deploy to a named target | - |
| `--tag <tag>` | Specific version tag to deploy | - |
| `--restart` | Just restart without changing version | `false` |
| `--via <provider>` | Deployment provider: `coolify` or `hub` | `coolify` |

#### `deploy init`

Set up Coolify app for deployment.

```bash
radish-cli deploy init [app-path] [options]
```

**Options (non-interactive / CI mode):**

| Option | Description | Default |
|--------|-------------|---------|
| `-i, --instance <name>` | Coolify instance name (from cfy config) | - |
| `--server <uuid>` | Server UUID | - |
| `--project <uuid>` | Project UUID | - |
| `--name <name>` | Application name | From package.json |
| `--image <image>` | Docker registry image | - |
| `--domain <domain>` | Application domain | - |
| `--env <name>` | Coolify environment name | `production` |
| `--target <name>` | Deploy target name | `production` |
| `--mongo-url <url>` | Set MONGO_URL env var on Coolify app | - |
| `--auto-secrets` | Auto-generate SESSION_SECRET and RADISH_ENCRYPTION_KEY | `false` |

**Interactive mode** (default): Prompts for server, project, environment, domain, and registry settings using your configured Coolify instances.

**Non-interactive mode**: Pass all required flags for CI/scripting use.

**Prerequisites:**
- `cfy` CLI installed (`npm install -g @abeedoo/cfy`)
- At least one Coolify instance configured (`cfy setup`)

**Examples:**

```bash
# Interactive provisioning
radish deploy init

# Non-interactive for CI
radish deploy init \
    --server <uuid> --project <uuid> \
    --name my-app --image registry.example.com/my-app \
    --domain my-app.example.com --auto-secrets

# Deploy latest tag to production
radish deploy

# Deploy specific version
radish deploy --tag v1.2.3

# Deploy to staging
radish deploy --staging

# Just restart, no version change
radish deploy --restart
```

**What `deploy init` does:**
1. Creates a Docker image app on Coolify
2. Sets environment variables (MONGO_URL, SESSION_SECRET, etc.)
3. Configures health checks
4. Saves target config to `.radish.deploy.json`
5. Auto-generates `SESSION_SECRET` and `RADISH_ENCRYPTION_KEY` (with `--auto-secrets`)

### `clean`

Remove all Radish-generated code and configuration.

```bash
radish-cli clean [app-path] [options]
```

**Arguments:**
- `[app-path]` - Path to app directory (default: `.`)

**Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `--dry-run` | Show what would be removed without removing | `false` |
| `--force` | Skip confirmation prompts | `false` |

**Examples:**

```bash
# Clean with confirmation
radish-cli clean

# Dry run to see what would be removed
radish-cli clean --dry-run

# Force clean without prompts
radish-cli clean --force
```

### `analytics`

Manage analytics tracking settings.

```bash
radish-cli analytics <subcommand>
```

**Subcommands:**

| Subcommand | Description |
|------------|-------------|
| `status` | Show current analytics tracking status |
| `enable` | Enable analytics tracking |
| `disable` | Disable analytics tracking |

### Hub Integration (coming soon)

The following commands are stubs for future Radish Hub integration:

| Command | Description |
|---------|-------------|
| `login` | Authenticate with Radish Hub (`--token <token>` for non-interactive) |
| `apps ls` | List your apps on Radish Hub |
| `apps link` | Link local project to a Hub app |
| `apps info` | Show linked app details |
| `status` | Show deployment status |

## Workflows

### Initial Setup

Create your first Radish project:

```bash
# 1. Create project directory
mkdir my-app && cd my-app

# 2. Create blueprint
mkdir blueprints
cat > blueprints/my-app.types.json << 'EOF'
{
  "version": 1,
  "defaults": {
    "owned": true,
    "timestamps": true
  },
  "entities": {
    "Task": {
      "plural": "tasks",
      "fields": {
        "title": { "type": "string", "required": true },
        "done": { "type": "boolean", "default": false }
      },
      "filters": ["done"]
    }
  }
}
EOF

# 3. Generate full app
radish-cli create app my-app --blueprints ./blueprints --seed

# 4. Launch data browser to explore
radish-cli browse
```

### Regeneration

Regenerate after blueprint changes:

```bash
# 1. Edit blueprint
vim blueprints/my-app.types.json

# 2. Regenerate (same command as initial generation)
radish-cli create datalayer . --schema blueprints/my-app.types.json

# 3. Review changes
git diff .radish/

# 4. Verify manifest
radish-cli verify --verbose

# 5. Test your app
npm test

# 6. Commit blueprint + generated code together
git add blueprints/ .radish/
git commit -m "feat: add description field to Task"
```

### Blueprint Verification

Check if generated code matches your current blueprint:

```bash
# Automated verification
radish-cli verify              # Exit 0 if match, exit 1 if mismatch
radish-cli verify --strict     # Exit 1 on any finding (foreign files, warnings)

# Display manifest information
radish-cli info                # Human-readable format
radish-cli info --json         # Machine-readable JSON output

# Full health check
radish-cli doctor --verbose    # Validation + drift + orphans + search
```

### Version Management

#### Check Generated Version

```bash
# View top-level manifest
cat .radish/MANIFEST.json

# View datalayer-specific manifest
cat .radish/lib/datalayer/MANIFEST.json
```

#### Update CLI Version

```bash
# 1. Update CLI
npm update -g radish-cli

# 2. Check new version
radish-cli --version

# 3. Regenerate
radish-cli create datalayer . --schema blueprints/app.types.json

# 4. Review changes
git diff .radish/

# 5. Commit
git commit -m "chore: regenerate with radish-cli v0.20.x"
```

#### Semantic Versioning

Radish CLI follows semantic versioning (MAJOR.MINOR.PATCH):

| Version Change | Risk | Description | Action Required |
|---------------|------|-------------|----------------|
| **MAJOR** (0.x -> 1.x) | High | Breaking changes in generated API | Review CHANGELOG, update code, test thoroughly |
| **MINOR** (0.19.x -> 0.20.x) | Low-Medium | New features, non-breaking | Safe to regenerate, optional feature adoption |
| **PATCH** (0.20.0 -> 0.20.1) | Low | Bug fixes only | Safe to regenerate immediately |

### Schema Migrations

#### Safe Changes (No Migration Required)

These changes are backward-compatible:

- Adding **optional** fields
- Adding new entities
- Changing field labels/descriptions
- Adding indexes

**Action:** Regenerate and deploy immediately.

#### Breaking Changes (Migration Required)

These changes require database migration:

- Adding **required** fields
- Changing field types
- Removing fields
- Renaming fields

**Migration Workflow:**

```bash
# 1. Generate migration
radish-cli migrate generate

# 2. Review the generated migration file
cat migrations/*.mjs

# 3. Dry run
radish-cli migrate up --dry

# 4. Apply
radish-cli migrate up

# 5. Update blueprint and regenerate
radish-cli create datalayer . --schema blueprints/app.types.json
```

#### Migration Decision Matrix

| Change | DB Migration? | Code Changes? | Example |
|--------|--------------|---------------|---------|
| Add optional field | No | No | `bio: { optional: true }` |
| Add required field | Yes | Maybe | `priority: { required: true }` |
| Remove field | Optional | No | Delete from JSON |
| Rename field | Yes | Yes | Copy data to new field |
| Change type | Yes | Yes | `string` -> `int` |
| Add entity | No | No | New entity in JSON |
| Add index | No | No | Auto-created |

## Troubleshooting

### "Cannot find module" after regeneration

**Cause:** Package structure changed or dependencies not installed.

**Solution:**
```bash
# Reinstall dependencies in generated packages
cd .radish/lib/datalayer/contracts && npm install
cd ../server && npm install
```

### Tests failing after regeneration

**Cause:** Breaking change in generated API.

**Solution:**
1. Review CHANGELOG for breaking changes
2. Update test code to use new APIs
3. Check for schema naming convention changes

### Database validation errors

**Cause:** Schema changed but database has old data.

**Solution:**
1. Run migration (`radish-cli migrate up`) before deploying
2. Ensure all required fields have values
3. Check field type compatibility

### "File already exists" error

**Cause:** Generating to wrong directory or permissions issue.

**Solution:**
1. Verify output path is correct
2. Check directory permissions
3. Use `--dry` flag to preview first

## Best Practices

### 1. Commit Blueprint + Generated Code Together

```bash
git add blueprints/ .radish/
git commit -m "feat: add Task entity"
```

Makes code review easier and keeps blueprint changes visible alongside generated changes.

### 2. Test After Every Regeneration

```bash
npm test  # Run full test suite
```

Even "safe" changes can have unexpected effects.

### 3. Use Version Control

```bash
# Never regenerate without committing first
git status
git commit -m "checkpoint before regeneration"
radish-cli create datalayer .
```

Easy rollback if regeneration causes issues.

### 4. Pin CLI Version in CI

```json
{
  "name": "Install Radish CLI",
  "run": "npm install -g radish-cli@0.20.3"
}
```

Ensures consistent builds across environments.

## Dependencies

### `cfy` CLI

The `deploy init` command requires `cfy` (`@abeedoo/cfy`) -- a Coolify v4 API client that manages Coolify instances.

```bash
npm install -g @abeedoo/cfy
cfy setup   # Configure your first Coolify instance
```

Instance credentials are stored at `~/.coolify-cli/config` (per-user, not committed).

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `ORIGIN` | **The app's public URL** (`https://app.example.com`). Required in production: adapter-node needs it to accept form POSTs, and every absolute link the server builds — password reset, invitations, sitemap, `robots.txt` — comes from it | - |
| `RADISH_APP_PATH` | Path to app (browse command) | Current directory |
| `PORT` | Browse/wizard port | `5173` |
| `MONGO_URL` | Database connection string | `mongodb://localhost:27017` |
| `SESSION_SECRET` | Secret for signing session cookies (preferred) | - |
| `RADISH_ENCRYPTION_KEY` | Field encryption key for `encryptedKey` fields. Also the fallback for session signing when `SESSION_SECRET` is unset. Generated into `.env` by `radish init` | - |
| `RADISH_ENCRYPTION_KEYS` | Keyring — `k2:<64-hex>,k1:<64-hex>`. First entry encrypts, all can decrypt. Required to rotate; see `rotate-keys` | - |
| `RADISH_HUB_URL` | Hub URL for telemetry reporting | - |
| `RADISH_HUB_TOKEN` | Hub auth token for telemetry push | - |

### `ORIGIN` — the app's public URL

Set it in production. `radish deploy init` writes it from the target's domain, and the
generated `docker-compose.yml` passes the name through from the host environment.

Nothing guesses. A server that derives its public URL from the incoming request is
deriving it from a header the caller chose, and the generated code used to do exactly
that: a password reset requested through an attacker-supplied `Host` mailed the victim a
link to the attacker's domain with a live reset token on the end. So `absoluteUrl()`
reads `ORIGIN` (then `PUBLIC_URL`, then `APP_URL`) and **throws in production** when it
is unset or points at loopback, rather than falling back to the request:

| Condition | Result |
|---|---|
| Unset, `NODE_ENV=production` | `PUBLIC_ORIGIN_NOT_CONFIGURED` |
| `http://localhost:…` in production | `PUBLIC_ORIGIN_IS_LOOPBACK` |
| Unset in development | `http://localhost:5173`, with one warning per process |
| Malformed | Throws — the operator stated an intent and got it wrong |

A thrown reset is a support ticket; one that arrives pointing somewhere else is an
account takeover, which is why this fails closed.

Where a link legitimately may follow the request — a sitemap, an invitation sent by a
signed-in administrator — the code calls `linkOrigin(url.origin)`, which prefers the
declared origin and falls back to the request with a warning.

## Generated Files

### After `create app`

A full-stack application includes all of the below:

```
my-app/
├── package.json                    # App dependencies
├── svelte.config.js                # Path aliases for @generated/*
├── Dockerfile                      # Debian slim base, node healthcheck
├── docker-compose.yml              # expose (not ports), pull_policy: always
├── .gitlab-ci.yml                  # Kaniko build, CI_REGISTRY vars, deploy trigger
├── .env / .env.example             # Environment configuration
├── src/
│   ├── hooks.server.ts             # sequence(telemetry, rateLimit, idempotency, auth)
│   ├── routes/
│   │   ├── setup/                  # First-run admin creation wizard
│   │   ├── (auth)/                 # Login, register (centered layout)
│   │   ├── (public)/               # Public pages (auth optional)
│   │   ├── (app)/                  # Authenticated pages (redirect to login)
│   │   ├── admin/                  # Admin panel (dashboard, users, entities)
│   │   ├── sitemap.xml/            # Dynamic sitemap
│   │   └── robots.txt/             # Dynamic robots.txt
│   └── lib/
│       └── datalayer/              # Generated datalayer (see below)
└── blueprints/                     # Source blueprints
```

### After `create datalayer`

The datalayer package (at `.radish/lib/datalayer/`):

```
datalayer/
├── MANIFEST.json                   # Datalayer-specific metadata
├── package.json                    # @generated/datalayer package
├── contracts/                      # Zod schemas & TypeScript types
│   ├── common.ts
│   ├── {entity}.ts
│   ├── index.ts
│   └── metadata/                   # Field metadata for runtime introspection
├── core/                           # Core infrastructure
│   ├── auth/                       # Authentication (signed sessions, guards)
│   ├── db/                         # Database connection
│   ├── middleware/                  # Rate limiting, idempotency
│   ├── models/                     # MongoDB models
│   ├── repos/                      # Data access layer
│   └── seeds/                      # Database seeders
├── telemetry/                      # Observability (always-on)
│   ├── adapters/                   # ConsoleAdapter, MultiAdapter
│   ├── tracked-fetch.ts            # Instrumented fetch for external APIs
│   ├── hub-reporter.ts             # Background push to Radish Hub
│   ├── correlation.ts              # Correlation ID management
│   ├── logger.ts                   # Structured logger
│   └── middleware.ts               # Request telemetry
├── routes/                         # HTTP API routes (SvelteKit)
│   └── api/v1/                     # Versioned API endpoints
├── services/                       # Business logic with permissions
└── docs/                           # App-specific generated documentation
    ├── API.md                      # Complete API reference
    ├── services.md                 # Service layer docs
    ├── types.md                    # TypeScript types
    ├── roles.md                    # Auth & permissions
    ├── AI_CONTEXT.md               # AI-friendly summary
    └── openapi.json                # OpenAPI 3.0 spec
```

## Next Steps

- [Blueprint Reference](../blueprints/index.md) - Learn blueprint syntax
- [Generated Code](../datalayer/index.md) - Understand what gets generated
- [Getting Started](../tools/getting-started.md) - Step-by-step tutorial

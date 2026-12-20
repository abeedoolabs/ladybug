# Radish CLI

**Blueprints define the contracts. Radish builds the plumbing. Its skills let the AI build the rest.**

From `types.json`, `roles.json` and `app.json`, Radish generates the substrate an application
needs before anyone writes a feature — data layer, access control, API, jobs, admin panel —
and ships the Claude Code skills used to build on top of it.

---

## What It Generates

From a set of blueprints (`app.json`, `types.json`, `roles.json`), Radish CLI generates:

- **MongoDB models** with Mongoose, indexes, and collation
- **Zod contracts** and TypeScript types
- **REST API routes** (SvelteKit or Fastify)
- **Services** with authentication, permissions, and owner-scoping
- **Admin panel** with CRUD pages driven by entity metadata and AutoForm
- **Field metadata** for runtime introspection
- **Entity-specific API docs** (OpenAPI)
- **Versioning and audit trails** (full snapshots or simple logs)
- **Four-layer access control** — RBAC, ownership, scoped permissions, entity-level grants
- **File uploads** — storage drivers, an ingest endpoint, and gated media whose bytes are streamed server-side so the storage location never reaches the browser (`features.fileUploads`)

Generated code lives in `.radish/lib/datalayer/` and is imported as:

```typescript
import { CourseService } from '@generated/datalayer/services';
import type { Course } from '@generated/contracts';
```

---

## Installation

```bash
npm install -g radish-cli
```

---

## Quick Start

```bash
# 1. Generate blueprints from a description using AI
radish-cli generate --name my-app --desc "A project management tool"

# 2. Create the full app (skeleton + datalayer + UI + admin panel)
radish-cli create app my-app

# 3. Seed the database with roles and admin user
radish-cli seed ./my-app

# 4. Run it, then create the first admin at /setup
cd my-app && npm run dev
```

---

## Commands

```
radish-cli
├── generate                     AI blueprint generation
│   ├── all                        Generate all (app → types → roles → components → theme)
│   ├── app                        Generate app blueprint
│   ├── types                      Generate types blueprint
│   ├── roles                      Generate roles blueprint
│   ├── components                 Generate components blueprint
│   └── theme                      Generate theme blueprint
├── create                       Code generation
│   ├── app <name>                 Full app (skeleton + datalayer + admin panel)
│   ├── skeleton <name>            SvelteKit app skeleton only
│   ├── datalayer <outDir>         Data layer (models, services, routes, contracts)
│   └── auth <outDir>              Auth-only layer (User/Role/Permission)
├── convert <path>               Convert blueprints between YAML ↔ JSON
├── validate [app-path]          Validate blueprints against @radish/schemas
├── verify [app-path]            Verify generated code matches current blueprint
├── schema                       Output raw JSON schemas
│   ├── types                      Types schema
│   ├── roles                      Roles schema
│   ├── app                        App schema
│   └── all                        All schemas
├── seed [app-path]              Seed DB (roles, admin user, sample data)
├── wizard                       Launch AI blueprint wizard (browser)
├── clean [app-path]             Remove all generated code
├── info [app-path]              Show manifest info
└── analytics                    Tracking settings
    ├── status
    ├── enable
    └── disable
```

### Generate Options

All `generate` subcommands accept:

| Flag | Description |
|------|-------------|
| `--name <name>` | Project name |
| `--desc <text>` | App description (inline) |
| `-f, --file <path>` | Read description from a file (txt, md, PRD, etc.) |
| `--out <dir>` | Output directory (default: `./blueprints`) |

The `--file` flag reads the entire file as the description, letting you feed in spec docs, PRDs, or detailed notes instead of typing inline.

---

## Blueprints

Radish uses JSON blueprints (validated by `@radish/schemas`) to describe applications:

| Blueprint | Purpose |
|-----------|---------|
| `app.json` | App metadata, audience, workflows, features, style hints |
| `types.json` | Entity definitions — fields, types, indexes, relationships |
| `roles.json` | Roles and permission assignments |

### Example types blueprint

```json
{
  "version": 1,
  "entities": {
    "Course": {
      "plural": "courses",
      "label": "Course",
      "fields": {
        "title": { "type": "string", "required": true, "search": true },
        "price": { "type": "float", "required": true, "default": 0 },
        "status": {
          "type": "enum",
          "values": ["draft", "published", "archived"]
        },
        "instructorId": { "type": "objectId", "ref": "User" }
      },
      "filters": ["status", "instructorId"]
    }
  }
}
```

Blueprints can be written manually or generated with AI:

```bash
# From a short description
radish-cli generate --name my-app --desc "An educational platform"

# From a spec doc or PRD
radish-cli generate --name my-app --file spec.md
```

---

## Generated Architecture

### Library Mode (default)

```
.radish/lib/datalayer/
├── core/              Models, repos, auth, database connection
├── services/          Business logic (public API)
├── contracts/         Zod schemas, TypeScript types, metadata
├── routes/            REST API routes
└── docs/              Entity-specific API docs (OpenAPI)
```

### Admin Panel

Generated automatically with `create app`. Includes:

- **Overview dashboard** with entity counts
- **User management** with role assignment
- **Roles & permissions** editor
- **Settings** management
- **Entity CRUD pages** for every custom entity — list with search/filters/pagination, create/edit forms via AutoForm, detail view with delete
- **Documentation browser** at `/admin/docs` — the app's own generated reference (API, services, types, roles) alongside the platform docs, with zoomable Mermaid ER diagrams

All admin forms are driven by entity field metadata (type, label, required, enum values, refs).

If `/admin/docs` 404s, the app predates the viewer: `radish create datalayer .` delivers the
content and the component, and mounting it is two files — see
[docs/tools/docs-viewer.md](docs/tools/docs-viewer.md), which also ships into every app at
`.radish/docs/tools/docs-viewer.md`.

---

## Developer Tools

### Wizard

AI-powered browser UI for creating blueprints from natural language:

```bash
radish-cli wizard
```

---

## Ecosystem

| Project | Purpose |
|---------|---------|
| **Radish CLI** | Blueprint compiler — this project |
| **@radish/schemas** | JSON Schema definitions and validators for blueprints |
| **@radish/components** | Svelte 5 + DaisyUI v5 component library |
| **Radish Hub** | App management dashboard |
| **Radish Cloud** | Hosted platform for managing apps and deployments |

---

## Version Compatibility

- **radish-cli:** `0.4.0`
- **@radish/schemas:** `^1.6.0`
- **Blueprint spec version:** `1`

Blueprints include a `version` field. The `validate` command checks compatibility.

---

## Status

- Datalayer generation (models, services, contracts, routes)
- Authentication & permissions (roles, API keys, owner-scoping)
- Versioning & audit trails
- Admin panel with entity CRUD (AutoForm-driven)
- AI blueprint generation (app, types, roles, components, theme) with file input support
- Console and wizard tooling
- Metadata & introspection APIs

---

## License

MIT

---

**Radish CLI** — From blueprint to production architecture.

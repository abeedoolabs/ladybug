---
sidebar_label: 'App Blueprint'
sidebar_position: 2
---

# App Blueprint

The app blueprint (`{app}.app.json`) is the **master document** for your Radish application. It defines high-level metadata, audience, workflows, features, and entity overview. Other blueprints (types, roles) derive their content from it.

## Structure

```json
{
  "version": 1,
  "app": { "name": "…", "description": "…" },
  "audience": { },
  "workflows": [ ],
  "categories": [ ],
  "style": { },
  "features": { },
  "entityOverview": { },
  "accessPatterns": { },
  "locales": { "source": "en" },
  "database": { }
}
```

Only `version` and `app` (with `name` and `description`) are required. All other sections are optional.

## Sections

### `app` (required)

Core application identity.

```json
{
  "app": {
    "name": "Library",
    "displayName": "Library Management System",
    "description": "A comprehensive library system for managing books, authors, members, and loans with full catalog search and lending workflows",
    "version": "0.1.0",
    "domain": "education",
    "tags": ["library", "books", "lending", "catalog"]
  }
}
```

| Field | Required | Description |
|-------|----------|-------------|
| `name` | Yes | Application identifier (PascalCase or camelCase, 1-100 chars) |
| `displayName` | No | Human-readable name for UI |
| `description` | Yes | Rich description of purpose and functionality (1-2000 chars). Write detailed descriptions — this drives downstream generation. |
| `version` | No | Semantic version (`x.y.z`) |
| `domain` | No | Business domain (e.g., education, e-commerce, healthcare) |
| `tags` | No | Searchable categorization tags |

### `audience`

Define user personas to guide permission design and UI decisions.

```json
{
  "audience": {
    "primary": "Library patrons searching and borrowing books",
    "secondary": "Librarians managing catalog, processing loans, and helping patrons",
    "admin": "System administrators managing users, roles, and system settings"
  }
}
```

### `workflows`

Key user journeys that define how people interact with the application.

```json
{
  "workflows": [
    {
      "name": "Borrow Book",
      "actor": "patron",
      "description": "Patron searches catalog, selects available book, requests loan. Librarian reviews and approves. System records due date and updates availability."
    },
    {
      "name": "Return Book",
      "actor": "librarian",
      "description": "Librarian scans returned book, system closes loan, updates availability, calculates any late fees."
    }
  ]
}
```

Each workflow requires `name` and `description`. The `actor` field identifies which user persona performs the workflow.

### `categories`

Optional content categorization for organizing entities or content.

```json
{
  "categories": [
    {
      "name": "Fiction",
      "subcategories": ["Literary", "Science Fiction", "Mystery", "Romance"]
    },
    {
      "name": "Non-Fiction",
      "subcategories": ["History", "Science", "Biography"]
    }
  ]
}
```

### `style`

Branding hints for UI generation.

```json
{
  "style": {
    "theme": "radish-admin",
    "tone": "professional",
    "palette": "warm earth tones",
    "typography": "clean sans-serif",
    "layout": "sidebar navigation with content area",
    "icons": "outline style",
    "imagery": "minimal, functional"
  }
}
```

All fields are optional free-text strings that guide UI layer generation.

### `features`

Boolean flags indicating which platform features to enable.

```json
{
  "features": {
    "auth": true,
    "roles": true,
    "adminPanel": true,
    "api": true,
    "search": true,
    "pagination": true,
    "fileUploads": false,
    "notifications": false,
    "analytics": false,
    "scheduling": false,
    "logging": true
  }
}
```

**Four of these flags change what is generated.** The rest are declarative only — see the
second table.

| Feature | What it adds |
|---------|-------------|
| `fileUploads` | The `MediaAsset` entity, `core/media/store.ts` (storage drivers), `core/media/access.ts` (gated media tokens), `POST /api/v1/media` and `GET /media/[id]`. See [File Uploads](../datalayer/media.md) |
| `cms` | ContentBlock, Attribute, FormTemplate, Rule — **and implies `fileUploads`**, since `MediaAsset` used to live in the CMS schema and every CMS app has a populated collection |
| `grants` | Per-record ACL via the Grant entity (entity, entityId, grantedTo, permissions) |
| `datasets` | Analytics aggregation: DatasetDefinition, DatasetField, DatasetRow with sync engine |

Each is also settable at the command line — `create datalayer --features cms,grants,datasets,fileUploads` — which overrides the blueprint.

### The other flags are declarative

These are read by the blueprint generators and by agents reading your app, and **no
generator branches on them.** They do not switch anything on or off:

| Feature | Reality |
|---------|-------------|
| `auth` | Always generated. The User/Role/Permission/ApiKey layer is not optional |
| `roles` | Always generated, from `roles.json` |
| `adminPanel` | Generated by `create app` and by `create admin`, neither of which consults this |
| `api` | Always generated |
| `pagination` | Always on — `list()` is paginated and caps `limit` at 200 |
| `logging` | Always on — LogMessage and the structured logger are builtin |
| `search` | Auto-detected instead, from `search.enabled` on an **entity** in `types.json`. Setting this flag alone generates no search |
| `notifications` | Nothing is generated. There is no notification layer |
| `analytics` | Nothing is generated. `datasets` is the analytics feature |
| `scheduling` | Nothing is generated. Scheduled jobs are builtin and always on; this flag is about *calendar* features, which do not exist |

Setting one of these to `true` is a statement of intent for whoever reads the blueprint,
not a switch. `fileUploads` was in this group until 0.31.0 — it had a schema entry, a row
in this table reading "File upload capability", and two apps setting it, and no generator
read it. It now belongs in the first table.

### `entityOverview`

High-level entity groupings by domain concern. This is **not** where you define fields — that's the types blueprint. This section provides a conceptual map of your data model.

```json
{
  "entityOverview": {
    "catalog": [
      { "Book": "Books in the library catalog. Owned by system." },
      { "Author": "Book authors with biographical information." },
      { "Category": "Book categories and genres." }
    ],
    "lending": [
      { "Loan": "Active book loans tracked by member and due date." },
      { "Reservation": "Book hold requests from members." }
    ],
    "membership": [
      { "Member": "Library members with borrowing privileges." }
    ]
  }
}
```

Entity names should be PascalCase. Don't include built-in entities (User, Profile, Role, Permission, ApiKey, Setting) — these are generated automatically.

### `accessPatterns`

Define who can do what at each access level.

```json
{
  "accessPatterns": {
    "public": ["Browse catalog", "Search books", "View author profiles"],
    "authenticated": ["Borrow books", "View own loans", "Place reservations"],
    "librarian": ["Manage catalog", "Process loans", "Manage members"],
    "admin": ["Manage users", "Configure system", "View reports"]
  }
}
```

### `locales`

Which languages the app publishes, and how a missing translation falls back. Omit the block
for a single-language app — that is the default and costs nothing.

```json
{
  "locales": {
    "source": "en",
    "supported": ["en", "de", "de-AT", "zh-Hant", "zh-Hant-HK"],
    "fallback": {
      "zh-Hant": []
    }
  }
}
```

| Key | Meaning |
|-----|---------|
| `source` | The locale the entity fields themselves hold. Always complete, and the root of every fallback chain. |
| `supported` | Every locale content may be authored in, including `source`. A translation written for a locale outside this list is refused. Defaults to `[source]`. |
| `fallback` | Overrides for locales whose fallback is not simple truncation. |

By default a chain drops subtags and then ends at `source`, so `de-AT` tries `de-AT`, `de`,
`en` with nothing declared — which is what CLDR does. Declare a `fallback` entry only where
that is wrong: `"en-AU": ["en-GB"]` reaches British before American English, and
`"zh-Hant": []` stops Traditional Chinese truncating to `zh`, which is Simplified. A
declared **empty** array is a deliberate full stop — straight to `source`.

An entry replaces truncation only for the tag it **names**; the locales it lists are then
expanded normally. So `{"zh-Hant-HK": ["zh-Hant"]}` would change nothing — `zh-Hant-HK`
reaches `zh-Hant` by truncation anyway, and `zh-Hant` would still truncate on to `zh`.

Tags are BCP 47 in canonical case: language lowercase, script Title, region UPPER. A
non-canonical tag is refused rather than normalized, because `de-at` and `de-AT` would
otherwise key two different sets of translations while looking identical in a diff.

Pairs with [`localized`](./fields.md#localized) on the fields that hold translatable text.
See [Localization](../datalayer/locale.md).

### `database`

Database engine configuration.

```json
{
  "database": {
    "type": "mongodb",
    "name": "library"
  }
}
```

Supported types: `mongodb`, `postgresql`, `mysql`.

## Complete Example

```json
{
  "version": 1,
  "app": {
    "name": "Library",
    "displayName": "Library Management System",
    "description": "A comprehensive library management system for tracking books, authors, members, and lending operations. Supports catalog browsing, book borrowing, and administrative functions.",
    "version": "0.1.0",
    "domain": "education",
    "tags": ["library", "books", "lending"]
  },
  "audience": {
    "primary": "Library patrons searching and borrowing books",
    "secondary": "Librarians managing catalog and processing loans",
    "admin": "System administrators managing users and settings"
  },
  "workflows": [
    {
      "name": "Browse and Borrow",
      "actor": "patron",
      "description": "Patron searches catalog by title or author, views book details, requests loan if available"
    },
    {
      "name": "Process Returns",
      "actor": "librarian",
      "description": "Librarian receives returned book, marks loan complete, updates availability"
    }
  ],
  "features": {
    "auth": true,
    "roles": true,
    "adminPanel": true,
    "api": true,
    "search": true,
    "pagination": true,
    "fileUploads": false,
    "notifications": true,
    "analytics": false,
    "scheduling": false,
    "logging": true
  },
  "entityOverview": {
    "catalog": [
      { "Book": "Books in the library catalog. Owned by system." },
      { "Author": "Book authors with biographical info." }
    ],
    "lending": [
      { "Loan": "Active book loans tracked by member and due date." }
    ]
  },
  "accessPatterns": {
    "public": ["Browse catalog", "Search books"],
    "authenticated": ["Borrow books", "View own loans"],
    "admin": ["Manage catalog", "Manage members", "Override loans"]
  },
  "database": {
    "type": "mongodb",
    "name": "library"
  }
}
```

## Best Practices

### Write Rich Descriptions

The `app.description` field drives downstream generation. Be specific about what the application does, who uses it, and why.

```json
{
  "description": "A comprehensive library management system for tracking books, authors, members, and lending operations. Supports catalog browsing with full-text search, book borrowing with due date tracking, and administrative functions including member management and overdue notifications."
}
```

### Define Specific Workflows

Workflows should describe real user journeys, not abstract operations.

```json
{
  "workflows": [
    {
      "name": "Borrow Book",
      "actor": "patron",
      "description": "Patron searches catalog, selects available book, requests loan. Librarian reviews and approves. System records due date and updates availability."
    }
  ]
}
```

### Group Entities by Domain

Use meaningful domain group names in `entityOverview` to organize your data model conceptually.

### Don't Duplicate Other Blueprints

The app blueprint is for **high-level intent**. Don't define:
- Individual entity fields (that's `types.json`)
- Routes or API endpoints (generated automatically)
- Specific permissions (that's `roles.json`)
- Implementation details

## Next Steps

- [Entity Definitions](./entities.md) — Define entity fields in `types.json`
- [Roles & Permissions](./roles-permissions.md) — Define roles in `roles.json`
- [Blueprint Examples](./examples.md) — Real-world blueprint patterns

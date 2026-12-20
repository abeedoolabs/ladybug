---
description: Enable or configure a feature — search, CMS, grants, or datasets
---
<!-- ═══════════════════════════════════════════════════════════
     🌱 RADISH CLI — AUTO-GENERATED
     ⚠️  DO NOT EDIT — overwritten by every `radish init` and
     `radish create app` so upstream fixes reach this project.
     Project-specific guidance belongs in .claude/commands/add-feature.custom.md
     The YAML frontmatter above is required: without it the slash command
     does not register and /add-feature fails with "no skills found".
     ═══════════════════════════════════════════════════════════ -->

# Add Feature

*A Radish CLI skill — do not edit. It is overwritten on every `radish init` and `radish create app`; your own guidance goes in `.claude/commands/add-feature.custom.md`.*

Enable or configure a Radish feature on the project.

## $ARGUMENTS

If the developer named a feature (e.g. "search", "add search to Product"), use that. Otherwise, present the feature menu.

---

## Instructions

### Step 1: Find blueprints

```bash
ls blueprints/*.types.json blueprints/*.app.json 2>/dev/null
```

Read both files to understand current entities and enabled features.

### Step 2: Choose a feature

If `$ARGUMENTS` doesn't specify one, present the options using `AskUserQuestion`:

| Feature | What it adds | When to use |
|---------|-------------|-------------|
| **Search** | Full-text + faceted search via Typesense on specific entities | Users need to search/filter large collections |
| **CMS** | ContentBlock, MediaAsset, Attribute, FormTemplate, Rule entities | Non-technical users edit structured content |
| **Grants** | Per-record sharing ACL (Grant entity) | Users share individual records with specific other users |
| **Datasets** | DatasetDefinition, DatasetField, DatasetRow for analytics rollups | Need aggregated metrics, trends, top-N reports |

### Step 3: Configure the feature

#### Search

Search is **per-entity**, not a global flag. Ask which entities need search, then for each:

1. Which fields should be **searchable** (full-text — typically `string` fields like name, description, title)
2. Which fields should be **filterable** (faceted — typically `enum`, `objectId`, `boolean` fields)
3. Which fields should be **sortable** (typically `isoDate`, `int`, `float` fields)

Add the `search` block to each entity in the types blueprint:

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

**Do NOT** add a `features.search` to app.json — search is entity-level only.

Also check if the entity needs a `search.sync` field. If the entity has many records or updates frequently, suggest background sync:

```json
"search": {
  "enabled": true,
  "engine": "typesense",
  "sync": "background",
  "fields": { ... }
}
```

#### CMS

Set `features.cms: true` in the app blueprint:

```json
{
  "features": {
    "cms": true
  }
}
```

This adds five builtin entities: ContentBlock, MediaAsset, Attribute, FormTemplate, Rule. Ask the developer:
- Which pages should surface this content? (useful context when the UI is built)
- Do they need custom form templates for data entry?
- Any custom attributes/metadata they want to track?

#### Grants

Set `features.grants: true` in the app blueprint:

```json
{
  "features": {
    "grants": true
  }
}
```

This adds the Grant entity for per-record ACL. Ask:
- Which entities should be sharable? (helps configure grant scopes later)
- What access levels? (view, edit, admin — the Grant system supports granular permissions)

#### Datasets

Set `features.datasets: true` in the app blueprint:

```json
{
  "features": {
    "datasets": true
  }
}
```

This adds DatasetDefinition, DatasetField, DatasetRow. Ask:
- What metrics do they want to track? (e.g. "orders per day", "revenue by category")
- What are the dimensions? (time grain, categories, statuses)
- What aggregations? (count, sum, average, min, max)

### Step 4: Update blueprints

Edit the types.json and/or app.json with the feature configuration. Use Edit to make targeted changes — don't rewrite the whole file.

### Step 5: Validate

```bash
radish-cli validate .
```

Fix any validation errors before finishing.

### Step 6: Summarize

Show what was enabled and what it means for the generated app:

```
✅ Search enabled on Product and Category

What this adds to your generated app:
- Typesense search indexes for Product and Category
- /api/v1/products/search and /api/v1/categories/search endpoints
- Search UI components in the admin panel
- Background sync service (Product only — high volume)

Prerequisites:
- Typesense server (docker-compose includes one)
- TYPESENSE_API_KEY and TYPESENSE_URL in .env
```

### Step 7: Regenerate (if app exists)

If the app has already been generated (`.radish/` exists), offer to regenerate:

```bash
radish-cli create datalayer . --schema blueprints/<prefix>.types.json
```

For CMS/Grants/Datasets, remind them to include the feature flag:

```bash
radish-cli create datalayer . --schema blueprints/<prefix>.types.json --features cms
```

A feature that adds entities needs the other two layers as well, or those entities arrive
with services and API routes and no admin pages or tests, which nothing errors about:

```bash
radish-cli create admin .
radish-cli create tests .
```

Enabling **grants** is also an access-control change worth saying out loud: a Grant row
confers access to one record regardless of role, so from then on `roles.json` is no longer
the whole answer to "who can see this". `radish-cli doctor .` lists what has become
reachable that way.

---

@add-feature.custom.md

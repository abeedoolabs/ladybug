---
description: Add a new entity to your Radish blueprints
---
<!-- ═══════════════════════════════════════════════════════════
     🌱 RADISH CLI — AUTO-GENERATED
     ⚠️  DO NOT EDIT — overwritten by every `radish init` and
     `radish create app` so upstream fixes reach this project.
     Project-specific guidance belongs in .claude/commands/add-entity.custom.md
     The YAML frontmatter above is required: without it the slash command
     does not register and /add-entity fails with "no skills found".
     ═══════════════════════════════════════════════════════════ -->

# Add Entity

*A Radish CLI skill — do not edit. It is overwritten on every `radish init` and `radish create app`; your own guidance goes in `.claude/commands/add-entity.custom.md`.*

Add a new entity to the project's blueprints.

## $ARGUMENTS

---

## Instructions

You are helping a developer add a new entity to their Radish blueprint. Follow these steps:

### Step 1: Understand what they need

If $ARGUMENTS describes the entity, use that. Otherwise ask:
- What is the entity? (e.g., "Invoice", "Appointment", "Product")
- What does it represent in their domain?

### Step 2: Find the existing blueprint

Look for the types blueprint:
```bash
ls blueprints/*.types.json
```

Read it to understand existing entities, naming conventions, and relationships.

### Step 3: Design the entity

Ask the developer to confirm the field design. Present it as a table:

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| name | string | ✅ | searchable |
| status | enum: draft, active, archived | ✅ | default: draft |
| customerId | objectId → Customer | ✅ | relationship |

**First, check whether this app walls organisations off from each other.** One entity
declares the boundary with `"tenant": true` — find it directly:

```bash
grep -n '"tenant": true' blueprints/*.types.json
```

If that matches, the entity it names (`Org`, `Workspace`, `Clinic`, whatever they called
it) is the boundary, and every business entity holding a required ref to it is confined to
the caller's organisations.

**If a boundary exists, this entity almost certainly needs the ref too** — just the field,
matching what its siblings carry:

```json
"orgId": { "type": "objectId", "ref": "Org", "required": true, "label": "Organisation" }
```

That ref *is* the wiring; partitioning is derived from it. **Do not add a `scope` for the
tenant field** — `scope` widens access (it ORs with the other layers), while tenancy
confines (it ANDs). A scope on the tenant field asks for the opposite of a boundary.

Two further rules once a boundary exists:

- **Any unique index must include the tenant field** — `{ "fields": ["orgId", "slug"],
  "unique": true }`. Without it, the index rejects values held by rows the caller cannot
  see. Generation warns, but fixing it after the collection is live means dropping the old
  index by hand: regeneration creates indexes and never drops them.
- If the entity should keep a tenant ref for provenance without being confined by it, that
  is `"tenancy": "none"`. If it should be partitioned but allow untenanted rows as a shared
  default, that is `"tenancy": "optional"`.

Omitting the ref does not cause an error — it produces an entity every organisation can
see, which is a data leak that no test will catch. Ask explicitly rather than inferring:

> *"Should each organisation see only their own {entity}, or is this the same for
> everyone?"*

Shared-for-everyone is legitimate for reference data — countries, plans, templates — but
it should be a stated decision, not an omission.

Key decisions to surface:
- **Ownership**: `"system"` (admin-only), `"user"` (owner-scoped CRUD), or omit (default with ownerId)
- **Relationships**: which existing entities does this reference?
- **Search**: should any fields be searchable? (`"search": true`)
- **Filters**: which fields should be filterable in list queries?
- **Indexes**: any compound indexes needed for query performance?

### Step 4: Add to the blueprint

Edit the types.json to add the new entity. Follow these conventions:
- Entity names: **PascalCase** (e.g., `PurchaseOrder`)
- Field names: **camelCase** (e.g., `customerName`)
- Always include `"label"` on every field (used by admin AutoForm)
- Use `"description"` on the entity itself
- Set `"plural"` explicitly (e.g., `"purchaseOrders"`)

### Step 5: Update roles if needed

Check `blueprints/*.roles.json` — if the new entity needs custom permissions, add them:
```json
{
  "USER": {
    "permissions": ["invoice:view:own", "invoice:create"]
  }
}
```

The generated services ask exactly eleven questions per entity. Anything else validates,
seeds, shows as held in the admin panel, and **confers nothing** — silently, as empty
results rather than a 403.

```
<entity>:view:all     <entity>:view:own
<entity>:edit:all     <entity>:edit:own
<entity>:delete:all   <entity>:delete:own
<entity>:archive:all  <entity>:archive:own
<entity>:restore:all  <entity>:restore:own
<entity>:create
```

- `create` takes **no** scope; every other action **requires** one. `invoice:view` is not
  shorthand for `invoice:view:own` and matches neither.
- `delete` gates the hard `remove()` only. The admin panel archives, so grant `archive`
  (and `restore`) or the soft-delete button 403s for a role that reads as entitled.
- The verbs are `view` and `edit` — not `read`, not `update`. There is no `manage`.
- Wildcards work: `invoice:*:own`, `invoice:view:*`, `invoice:*`. A bare `*` does not.

`radish-cli validate .` names any grant that answers none of these. Fix it there, not in
the test.

### Step 6: Validate

```bash
radish-cli validate .
```

### Step 7: Regenerate

If the app has already been generated, regenerate **all three layers** — a new entity needs
more than a datalayer:

```bash
radish-cli create datalayer . --schema blueprints/<prefix>.types.json
radish-cli create admin .      # list/create/detail/edit pages for the new entity
radish-cli create tests .      # its access-control suite
```

Running only the first leaves an entity with services and API routes that has no admin
pages and no tests — easy to miss, because nothing errors. Files the app has edited are
kept and named in the output; `radish-cli verify .` lists what this app has customised.

If not generated yet, let the developer know the entity is ready and they can run `radish
create app` when they've finished designing.

## Field Type Reference

| Type | Description | Example |
|------|-------------|---------|
| `string` | Text | `"type": "string"` |
| `int` | Integer | `"type": "int"` |
| `float` | Decimal | `"type": "float"` |
| `boolean` | True/false | `"type": "boolean", "default": true` |
| `isoDate` | ISO date string | `"type": "isoDate"` |
| `enum` | Fixed values | `"type": "enum", "values": ["a", "b"]` |
| `objectId` | Reference | `"type": "objectId", "ref": "Entity"` |
| `url` | URL string | `"type": "url"` |
| `string[]` | String array | `"type": "string[]"` |
| `any` | Flexible JSON | `"type": "any"` |
| `object` | Nested object | `"type": "object", "fields": { … }` — the key is `fields`, not `shape` |
| `objectId[]` | Reference array | `"type": "objectId[]", "ref": "Entity"` |
| `int[]` `float[]` `boolean[]` `url[]` | Typed arrays | same suffix pattern as `string[]` |
| `array` | Untyped list | `"type": "array"` — prefer a typed suffix when you know the element type |
| `encryptedKey` | Encrypted at rest | Write-only, decrypted via service |
| `secretKey` | Hashed (one-way) | SHA-256, so `<field>Hash` is lookupable — API keys, tokens, codes. `"hash": { "algo": "bcrypt" }` for a human-chosen secret |

## Field Options

| Option | Description |
|--------|-------------|
| `required: true` | Field is mandatory |
| `optional: true` | Field is optional (default for most) |
| `default: value` | Default value |
| `unique: true` | Unique index |
| `search: true` | Full-text searchable |
| `label: "..."` | Display label (always include) |
| `description: "..."` | Help text |
| `ref: "Entity"` | For objectId — which entity it references |
| `internal: true` | Never exposed via API |
| `expose: { read: false }` | Hidden from API reads |

---

@add-entity.custom.md

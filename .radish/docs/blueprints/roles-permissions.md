---
sidebar_label: 'Roles & Permissions'
sidebar_position: 5
---

# Roles & Permissions Blueprint

The roles blueprint (`{app}.roles.json`) defines every role in your application and the permissions each role holds. Radish compiles this into seeded database records, service-layer authorization checks, and admin panel role management — all from a single JSON file.

## Structure

```json
{
  "version": 1,
  "roles": {
    "ROLE_KEY": {
      "label": "Human-Readable Name",
      "description": "What this role is for",
      "isSystem": true | false,
      "permissions": [
        "entity:action",
        "entity:action:scope"
      ]
    }
  }
}
```

### Role Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `label` | string | yes | Display name shown in the admin panel and API responses |
| `description` | string | yes | Explains the role's purpose — shown in the admin panel's role editor |
| `isSystem` | boolean | yes | System roles cannot be deleted or renamed from the admin panel. Their permissions can still be edited at runtime. |
| `permissions` | string[] | yes | List of permission strings this role grants. Can be empty — an empty list means the role exists but has no specific permissions (useful for builtin roles where permissions are added at runtime). |

### Role Keys

Role keys are uppercase identifiers (`USER`, `ADMIN`, `SALES_AGENT`). They serve as the stable reference across blueprints, seed data, and code. The key is what gets stored on the user record and checked in authorization logic — the `label` is purely for display.

## Builtin Roles

Every generated app starts with these roles from `builtin.roles.json`. You don't need to include them in your roles blueprint — they're merged automatically. You can override their permissions by defining the same key in your blueprint.

| Key | Label | System | Purpose |
|-----|-------|--------|---------|
| `USER` | Standard User | yes | Base authenticated role. Every registered user has at least this role. |
| `ADMIN` | Administrator | yes | Full system access. Admins bypass ownership filters and see all records. |
| `API` | API Access | yes | Assigned to API key sessions. Permissions come from the key's scopes. |
| `ANONYMOUS` | Anonymous | yes | Unauthenticated access. Add permissions here to make specific entities publicly readable. |
| `MODERATOR` | Moderator | no | Content moderation. Included as a common starting point — remove or customize as needed. |

## Permission Format

Permissions follow the pattern `entity:action` or `entity:action:scope`:

```
entity:action
entity:action:scope
```

### Entity

The entity name in **lowercase** — matching the entity key from your types blueprint. Examples: `product`, `order`, `customer`, `blogpost`.

### Action

| Action | What it gates |
|--------|---------------|
| `view` | Reading records — `get()`, `list()`, `findById()` |
| `create` | Creating records — `create()` |
| `edit` | Updating records — `update()`, `patch()` |
| `delete` | **Hard** removal — `remove()` only |
| `archive` | Soft delete — `archive()` |
| `restore` | Un-archiving — `restore()` |

`delete` and `archive` are **separate permissions**, and conflating them is a live trap: a
role granted `note:delete:own` can permanently remove a note and cannot archive one, so a
soft-delete button 403s for somebody the role reads as fully capable. If your UI archives
rather than deletes — and the generated admin panel does — grant `archive`.

### Scope

Scope is optional and controls **which records** the permission applies to:

| Scope | Meaning |
|-------|---------|
| `:own` | Own records only — `ownerId` matches the requesting user |
| `:all` | Every record of this entity, regardless of ownership |
| *(omitted)* | **Only valid for `create`.** On any other action it grants nothing at all. |

**A scopeless grant is not a shorthand for `:own`.** This documentation said it was, and
that was wrong; it is the single most common reason a role that reads as capable can see
nothing.

Services ask for `<entity>:view:all` and `<entity>:view:own`, and the permission matcher
expands the *question*, not the grant — asked `note:view:own`, it also accepts
`note:view:*`, `note:*:own` and `note:*`. `note:view` is on none of those lists, so it
answers nothing. It validates, it seeds, it shows up in the admin panel as a permission the
role holds, and it confers no access. The failure is silent: reads come back empty rather
than 403, because callers tend to `.catch(() => ({ items: [] }))`.

`create` is the exception, because creating a record has no scope to have — there is no
existing owner to compare against. Grant `note:create`, never `note:create:own`.

The eleven questions the generated services actually ask:

```
<entity>:view:all     <entity>:view:own
<entity>:edit:all     <entity>:edit:own
<entity>:delete:all   <entity>:delete:own
<entity>:archive:all  <entity>:archive:own
<entity>:restore:all  <entity>:restore:own
<entity>:create
```

Anything else grants nothing. `radish validate` now checks your roles blueprint against
this list and names any grant that answers none of them; `radish validate --strict` fails
on it. Two synonyms catch people most often: this generator asks `view` and `edit`, not
`read` and `update`. And `:scoped` is not a scope — see below.

### Examples

```json
"permissions": [
  "product:view:all",          // Can view ALL products (not just own)
  "product:create",            // Can create products (owned by them)
  "product:edit:own",          // Can edit only their own products
  "order:view:own",            // Can view only their own orders
  "customer:view:all",         // Can view all customers
  "customer:edit:all",         // Can edit any customer record
  "blogpost:delete:own"        // Can delete only their own blog posts
]
```

## How Permissions Are Enforced

Permissions flow through the four-layer access control model. Each service method checks authorization in this order:

The four layers are **OR'd** — any one of them granting is enough — and only the first two
involve a permission at all.

1. **RBAC** — does the role hold `<entity>:<action>:all`? Then the request is unscoped and
   done.
2. **Ownership** — does it hold `<entity>:<action>:own` *and* own the record? Ownership
   needs the permission, because owning a record does not by itself say which operations
   are allowed.
3. **Scope** — does the entity declare `scope` in the **types** blueprint, and does this
   user fall inside it? **No permission is required.** Scope exists to express access a
   role cannot describe — "the records belonging to *your* household" is per-user and
   data-dependent — so it cannot wait for a static grant. Declared on the entity:

   ```json
   "Account": { "scope": { "field": "householdId", "matchUserField": "householdId" } }
   ```

   Anyone whose scope field matches can read *and write* those records with no grant at
   all. `:scoped` is **not** a permission — a grant of `account:view:scoped` confers
   nothing and `radish validate` will say so. `radish doctor` lists the entities an install
   has made reachable this way, because a roles blueprint cannot show you.

4. **Grants** — when `features.grants` is on, a Grant row names a principal, a record and
   an action. Also **no permission required**, for the same reason: it is an explicit
   statement about one record.

Layers 3 and 4 are not loopholes; they are the two things a role is structurally incapable
of saying. Worth knowing when auditing access: reading `roles.json` does not tell you
everything that can read an entity.

### Tenancy is not layer 3

A tenant partition **ANDs** with all of the above — it confines, and no layer widens past
it. Scope and tenancy are different mechanisms that both narrow by a field, which makes
them easy to conflate. Tenancy is a boundary; scope is a grant.

### The ADMIN bypass is a permission, not a hardcoded rule

`ADMIN` sees everything because the builtin role holds `system:admin`, which the permission
matcher treats as satisfying every question. That is permission-driven, and the distinction
matters: **an app that overrides `ADMIN` in its roles blueprint with `permissions: []` and
`isSystem: false` removes the bypass**, and the role then confers exactly what is listed —
which is nothing. If you override ADMIN, grant `system:admin` explicitly.

Several administrative methods widen this slightly, accepting either the ADMIN role *or*
the matching `:all` permission, so an app can grant administrative reach without handing
over the role.

## Real-World Patterns

### Simple App — Two Custom Roles

A task management app where instructors create content and students consume it:

```json
{
  "version": 1,
  "roles": {
    "INSTRUCTOR": {
      "label": "Instructor",
      "description": "Creates and manages courses, modules, lessons, and assignments",
      "isSystem": false,
      "permissions": [
        "course:create", "course:view:all", "course:edit:own", "course:delete:own",
        "module:create", "module:view:all", "module:edit:own", "module:delete:own",
        "lesson:create", "lesson:view:all", "lesson:edit:own", "lesson:delete:own",
        "assignment:create", "assignment:view:all", "assignment:edit:own",
        "submission:view:all", "submission:edit:all"
      ]
    },
    "STUDENT": {
      "label": "Student",
      "description": "Browses courses, enrolls, submits assignments",
      "isSystem": false,
      "permissions": [
        "course:view:all", "module:view:all", "lesson:view:all",
        "enrollment:create", "enrollment:view:own",
        "assignment:view:all",
        "submission:create", "submission:view:own", "submission:edit:own"
      ]
    }
  }
}
```

Note the asymmetry: instructors can `view:all` submissions (to grade them) while students can only `view:own`. Instructors can `edit:own` their courses but not other instructors' courses.

### Complex App — Departmental Roles

A commerce platform with specialized teams:

```json
{
  "version": 1,
  "roles": {
    "ANONYMOUS": {
      "label": "Anonymous",
      "description": "Unauthenticated storefront browsing",
      "isSystem": false,
      "permissions": [
        "product:view:all", "taxonomy:view:all", "contentpage:view:all"
      ]
    },
    "CUSTOMER": {
      "label": "Customer",
      "description": "Registered customer — browse, purchase, manage account",
      "isSystem": false,
      "permissions": [
        "product:view:all", "cart:view:own", "cart:create", "cart:edit:own",
        "order:view:own", "order:create",
        "productreview:create", "productreview:view:all", "productreview:edit:own"
      ]
    },
    "FULFILLMENT": {
      "label": "Fulfillment",
      "description": "Warehouse staff — ship orders, manage inventory",
      "isSystem": false,
      "permissions": [
        "order:view:all", "order:edit:all",
        "shipment:view:all", "shipment:create", "shipment:edit:all",
        "stockitem:view:all", "stockitem:edit:all"
      ]
    },
    "CATALOG_MANAGER": {
      "label": "Catalog Manager",
      "description": "Product team — full product CRUD, pricing rules",
      "isSystem": false,
      "permissions": [
        "product:view:all", "product:create", "product:edit:all", "product:delete:all",
        "taxonomy:view:all", "taxonomy:create", "taxonomy:edit:all",
        "attribute:view:all", "attribute:create", "attribute:edit:all"
      ]
    }
  }
}
```

Each role sees only what it needs. Fulfillment staff can ship orders but can't edit products. Catalog managers can edit products but can't process orders.

### Public Access via ANONYMOUS

To make entities publicly readable without authentication, add `view:all` permissions to the `ANONYMOUS` role:

```json
"ANONYMOUS": {
  "label": "Anonymous",
  "description": "Unauthenticated access",
  "isSystem": false,
  "permissions": [
    "product:view:all",
    "blogpost:view:all",
    "contentpage:view:all"
  ]
}
```

Without these permissions, unauthenticated requests to those entity endpoints return 401. The ANONYMOUS role is the mechanism for public APIs — there's no separate "public" flag on entities.

## Seeding

Roles are seeded into the database at application startup via `radish seed`. The seeder:

1. Reads the compiled roles from the generated code
2. Creates or updates each role by key (upsert on the role name)
3. Syncs the permission list — permissions in the blueprint are added; permissions removed from the blueprint are removed from the database
4. Marks system roles as non-deletable

Roles can also be created and edited at runtime through the admin panel's role management page. Runtime changes persist in the database and survive re-seeding — the seeder only updates roles that exist in the blueprint, it doesn't delete roles that were created at runtime.

## Relationship to Entity Ownership

The roles blueprint works in concert with entity ownership settings in the types blueprint:

| Entity ownership | Effect on permissions |
|-----------------|----------------------|
| `"ownership": "user"` | The default. Records carry an `ownerId`, and a `:own` grant applies to the holder's own records. |
| `"ownership": "system"` | No per-record owner. Served by the system-entity service, which asks only `create`, `edit:all` and `view:all` — so `:own` grants on such an entity confer nothing. |
| `"ownership": "system"` | System-owned entity (e.g., ScheduledJob). Only admins can access unless explicit permissions are granted. |

A role holding `product:view` with no scope can view **nothing** — see the scope table
above. Grant `product:view:own` for their own records or `product:view:all` for every
record; the scopeless form answers neither question.

## Validation

`radish validate` checks the roles blueprint for:

- Valid JSON structure matching the roles schema
- Permission format correctness (`entity:action` or `entity:action:scope`)
- Entity references that match entities defined in the types blueprint
- Action values from the allowed set (`view`, `create`, `edit`, `delete`)
- Scope values from the allowed set (`own`, `all`)

## Related Documentation

- [Entity Definitions](./entities.md) — defining entities and their ownership model
- [Four-Layer Access Control](../overview.md#four-layer-access-control) — how permissions compose with ownership, scoping, and grants
- [Services](../datalayer/services.md) — how the service layer enforces permissions
- [App Blueprint](./app-blueprint.md) — audience personas that inform role design

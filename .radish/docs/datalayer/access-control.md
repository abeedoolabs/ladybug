# Access Control

Radish provides a comprehensive five-layer access control system: role-based permissions (RBAC), ownership scoping, scoped permissions via entity relationships, per-record grants, and field-level access control.

## Table of Contents

- [Overview](#overview)
- [Four-Layer Entity Access](#four-layer-entity-access)
- [Layer 1: RBAC](#layer-1-rbac)
- [Layer 2: Ownership](#layer-2-ownership)
- [Layer 3: Scoped Permissions](#layer-3-scoped-permissions)
- [Layer 4: Grants](#layer-4-grants)
- [Field-Level Access](#field-level-access)
- [Transition Constraints](#transition-constraints)
- [Anonymous / Public Access](#anonymous--public-access)
- [Overriding Builtin Roles](#overriding-builtin-roles)
- [Guard Utilities](#guard-utilities)
- [Best Practices](#best-practices)

---

## Overview

Radish's access control works at two levels:

1. **Entity access** — Can you access this record? (Four layers, checked in order)
2. **Field access** — Which fields can you see on this record? (Role-based field restrictions)

### Security Principles

1. **Deny by default** — No access unless explicitly granted
2. **Service-layer enforcement** — Permissions checked before data access
3. **Cheapest check first** — In-memory checks before DB queries
4. **Field stripping at query level** — Restricted fields excluded via MongoDB projection

---

## Four-Layer Entity Access

Every generated service checks access in this order. The first match wins — later layers are skipped.

```
Layer 1: RBAC        → role/permission checks (in-memory, no DB)
Layer 2: Ownership   → ownerId field match (field comparison, no DB)
Layer 3: Scoped      → relationship-based access (1 DB lookup)
Layer 4: Grants      → explicit per-record ACL (1 DB lookup)
```

Ordered by efficiency — cheapest checks first.

All four are **widening**: each asks *what else may I see?* and the first match wins.
Tenancy is the opposite — it **confines**, and sits outside all four. See
[Tenancy](#tenancy) below.

### Resolution Example

```typescript
// get() resolution order:
Layer 1: hasPermission('product:view:all') → return item       // RBAC
Layer 2: hasPermission('product:view:own') && owned → return    // Ownership
Layer 3: hasScopedAccess(item) → return                         // Scoped
Layer 4: hasGrantAccess('product', id, 'view') → return         // Grants
→ 403 Forbidden
```

---

## Layer 1: RBAC

Standard role-based access control. Users have roles, roles have permissions.

### Permission Format

```
entity:action[:scope]
```

| Permission | Description |
|------------|-------------|
| `product:view:all` | View all records |
| `product:view:own` | View own records only |
| `product:create` | Create records |
| `product:edit:all` | Edit any record |
| `product:edit:own` | Edit own records only |
| `product:delete:all` | Delete any record |
| `product:*` | All operations on entity |
| `system:admin` | Superuser — grants everything |

### Defining Roles

Roles are defined in the roles blueprint (`roles.json`):

```json
{
  "version": 1,
  "roles": {
    "EDITOR": {
      "label": "Editor",
      "description": "Content editor",
      "isSystem": false,
      "permissions": [
        "product:view:all",
        "product:create",
        "product:edit:own",
        "category:view:all"
      ]
    }
  }
}
```

### Built-in Roles

| Role | Purpose | Default Permissions |
|------|---------|-------------------|
| `ADMIN` | System administrator | `system:admin` (grants everything) |
| `USER` | Authenticated user | `view:own`, `create`, `edit:own` on all user-owned entities |
| `API` | Programmatic access | `api:access` |
| `ANONYMOUS` | Unauthenticated requests | None (add via roles.json) |
| `MODERATOR` | Content moderation | None (configure per app) |

### Wildcard Permissions

```
product:*              → all product operations
system:admin           → full system access
```

### Syncing Roles

After editing roles.json, sync without affecting existing users:

```bash
radish-cli seed --sync-roles
```

---

## Layer 2: Ownership

For user-owned entities (`ownership: "user"`), the `ownerId` field is set automatically on creation. Users with `:own` permissions can only access their own records.

```typescript
// User with product:view:own
const products = await service.list({});
// Automatically filtered: { ownerId: currentUserId }
```

### Ownership Types

| Type | Description |
|------|-------------|
| `user` | Records belong to a user (`ownerId` scoping) |
| `system` | **No ownership layer at all** — `:own` is not in the vocabulary |

`system` means this layer is not merely empty, it is **absent**. `list()` and `get()` on a
system-ownership entity go RBAC (`:view:all`) → `requireSignedIn` → scoped → grants →
`forbidden()`, so a role holding only `thing:view:own` gets **403 on every read**, not an
empty result set. The permission is inert, not restrictive, and `radish validate` reports it
as conferring nothing.

Two consequences worth knowing before declaring an entity `system`:

- The comparison the `user` path makes is against `ownerId`. A system entity has no such
  field, so even a hand-written `:own` check could not match — and a repo filter on `ownerId`
  matches nothing rather than erroring.
- `isOwnedByCaller()` is therefore always false, so per-record **sharing** rights on a system
  entity never resolve either.

`MediaAsset` used to be the builtin where this bit, because an uploaded file plainly has an
owner. **It is `ownership: "user"` now** and `mediaasset:view:own` works natively — if you are
reading a note from before v0.33.0 that calls it inert, that was true and is not any more. See
[File Uploads](./media.md#who-may-read-and-the-one-permission-that-still-does-not-do-what-it-looks-like).

**If an entity genuinely cannot carry an owner, `scope` is the answer.** Layer 3 matches a
field on the record against a field on the caller, it runs on system-ownership entities, and it
**filters rather than refuses** — which is what a personal view wants, since "you have none" and
"you may not look" are different answers. Prefer declaring `ownership: "user"` where you can:
an owner field reached through `scope` is an ordinary blueprint field and therefore lands in
the update contract, so a scoped caller can PATCH a record into somebody else's view unless you
remember `expose: { update: false }`. `ownerId` is a system field and is excluded by
construction. That difference is why `MediaAsset` moved.

### Builtin entities and tenancy

**A builtin entity is not tenant-partitioned unless it carries a reference to the boundary,
and most do not.** `applyTenantPartition()` is called in every `list()` — deliberately, so a
template cannot silently skip it — but it is a no-op for any entity whose service does not
override `getTenantField()`, and that override is emitted only for entities the tenancy
resolver found a boundary reference on.

For platform-level builtins that is right: `Role`, `Permission`, `ScheduledJob` and
`Setting` are not per-tenant things. For the builtins that hold app payload it is a sharp
edge, because a `:all` grant on them reads **across every tenant**:

| | |
|---|---|
| carries its own tenancy | `User.tenantId`, `ApiKey.tenantId` (plus `allTenants`) |
| **not partitioned** | `MediaAsset`, `ContentBlock`, `Attribute`, `FormTemplate`, `Rule`, the dataset entities |

So `mediaasset:*:all` on an organisation-admin role hands every org admin every other
organisation's uploads, and nothing in the generated output says so. Grant `:all` on an
unpartitioned builtin to platform-wide roles only, and derive per-tenant access from the
record that carries the row — which is what the gated media read route does.

---

## Layer 3: Scoped Permissions

Access based on relationships — either via ownership of a related entity or via a shared tenant/org field. No extra records to create — derived from existing relationships.

### Mode 1: Through-Entity (Ownership Chain)

"A user can view Subscriptions for Apps they own."

```json
{
  "Subscription": {
    "ownership": "system",
    "scope": {
      "field": "appId",
      "through": "App",
      "ownerField": "ownerId"
    },
    "fields": { ... }
  }
}
```

The service checks: does the user own the App referenced by `appId`?

### Mode 2: Direct-Match (Multi-Tenant)

"A user can view all records belonging to their org(s)."

```json
{
  "Conversation": {
    "ownership": "system",
    "scope": {
      "field": "orgId",
      "matchUserField": "orgIds"
    },
    "fields": {
      "orgId": { "type": "objectId", "ref": "Org", "required": true }
    }
  }
}
```

The service checks: is `record.orgId` in `user.orgIds`?

Supports:
- **Array match**: `user.orgIds` (array) includes `record.orgId` — users in multiple orgs see records from all of them
- **Single value**: `user.orgId === record.orgId`

### Tenant Setup

1. Add org membership to User:

```json
{
  "User": {
    "extends": "User",
    "fields": {
      "orgIds": { "type": "objectId[]", "ref": "Org" }
    }
  }
}
```

2. Add `scope` and `orgId` to every tenant-scoped entity:

```json
{
  "App": {
    "scope": { "field": "orgId", "matchUserField": "orgIds" },
    "fields": { "orgId": { "type": "objectId", "ref": "Org" } }
  },
  "Conversation": {
    "scope": { "field": "orgId", "matchUserField": "orgIds" },
    "fields": { "orgId": { "type": "objectId", "ref": "Org" } }
  }
}
```

### Scope Config Reference

| Property | Description |
|----------|-------------|
| `field` | Field on this entity to match against (required) |
| `through` | Related entity model for ownership chain (Mode 1) |
| `ownerField` | Owner field on the related entity (default: `ownerId`) |
| `matchUserField` | Field on User to match this entity's `field` against (Mode 2). `"_id"` matches the caller themselves — per-USER, not per-org. A group or tenant field such as `"orgIds"` is what makes it per-organisation |

### How It Works

- **get/update/delete**: Checks relationship or field match for the specific record
- **list**: Builds a MongoDB `$in` filter from user's owned/related entities or org IDs
- Returns empty results (not 403) when user has scope access but no matching records

### When to Use

| Pattern | Example |
|---------|---------|
| Through-entity | Subscription → App → User (you own the parent) |
| Direct-match | All records where orgId matches your org(s) (tenancy) |

---

## Layer 4: Grants

Explicit per-record access for non-structural relationships. Requires `features.grants: true` in app blueprint or `--features grants` on CLI.

### Creating Grants

```typescript
import { GrantService } from '@generated/datalayer/services';

await new GrantService(auth).create({
  entity: 'Conversation',
  entityId: convId,
  grantedTo: consumerId,
  grantedToType: 'consumer',  // user | consumer | agent | role
  permissions: ['view', 'message'],
  reason: 'Chat initiated'
});
```

### Grant Fields

| Field | Description |
|-------|-------------|
| `entity` | Entity type (e.g., "Conversation") |
| `entityId` | Specific record ID |
| `grantedTo` | Grantee ID |
| `grantedToType` | Principal type: `user`, `consumer`, `agent`, `role` |
| `permissions` | Granted actions: `view`, `edit`, `delete`, `admin`, `*` |
| `isActive` | Revocable flag |
| `expiresAt` | Optional TTL |
| `grantedBy` | Audit trail |

### When to Use

- Non-authenticated principals (chat consumers, external agents)
- Temporary access (time-limited sharing)
- Explicit, revocable, auditable access
- Access that doesn't follow ownership chains

---

## Field-Level Access

Restrict which fields are visible based on the user's roles. Applied on top of entity access — even if you can see the record, restricted fields are excluded.

### Configuration

Add `access` to field definitions in `types.json`:

```json
{
  "Product": {
    "fields": {
      "name": { "type": "string", "required": true },
      "price": { "type": "float", "required": true },
      "costPrice": {
        "type": "float",
        "access": { "read": ["ADMIN", "MANAGER"] }
      },
      "margin": {
        "type": "float",
        "access": { "read": ["ADMIN"] }
      },
      "supplierNotes": {
        "type": "string",
        "access": {
          "read": ["ADMIN", "MANAGER"],
          "write": ["ADMIN"]
        }
      }
    }
  }
}
```

### Behavior

- **No `access` property** → field visible to anyone who can access the record
- **`access.read: [roles]`** → field only visible to listed roles
- **`access.write: [roles]`** → field only writable by listed roles
- **`access.write: []`** → **no restriction.** An empty list is not "nobody" — see below
- Bypassed by the ADMIN role *or* the `system:admin` permission

### Implementation

| Path | Behaviour |
|---|---|
| `list()` | Restricted fields excluded via a MongoDB `select` projection — never fetched |
| `get()` | Restricted fields deleted from the response object |
| `create()` | Write-restricted fields **stripped**, so the field falls to its schema default |
| `update()` | A write-restricted field whose value **changes** is a `403`; one that round-trips unchanged passes |

Stripping is the guarantee — a caller without the role never writes the field, on any
path. The `403` is the better message where the method already read the stored row, and
it exists because silence is the dangerous case on an update: an approver who believes
they published and did not.

**A value that round-trips unchanged always passes, deliberately.** The generated
AutoForm posts every field it rendered, so refusing an unchanged value would make the
record uneditable by anyone without the role — they could not fix a typo in the title.

Paths already gated on `system:admin` — `createWithExplicitOwner`, `UserService.create`,
the bulk import methods — do not enforce, because the bypass covers exactly the callers
who can reach them. `scripts/checks/field-write-access.test.mjs` pins that list and
fails if one of those gates is relaxed.

### Example

```
ANONYMOUS with product:view:all → sees: name, price
MANAGER with product:view:all  → sees: name, price, costPrice, supplierNotes
ADMIN                          → sees: everything
```

### For a field nobody may write

`access.write` restricts a field to roles; it cannot express "no caller, ever", because
an empty list reads as no restriction and a caller can always ask for a role they hold.
A field the application owns — an audit column, a computed total — uses `expose`
instead, which keeps it out of the generated contracts altogether:

```json
"approvedBy": { "type": "string", "expose": { "create": false, "update": false } }
```

The field is still returned on read and still indexed; it is simply absent from what a
client may post. Populate it in the service.

## Transition Constraints

Field access says *who* may write a field. It cannot say *which values are reachable from
which* — so with write access alone an approver can move a record `draft → published`,
skipping `awaiting_approval`, and then move it back.

The enum already names the states. `transitions` is the graph over them:

```json
"publishStatus": {
  "type": "enum",
  "values": ["draft", "awaiting_approval", "published", "archived"],
  "default": "draft",
  "access": { "write": ["SAFETY_APPROVER"] },
  "transitions": {
    "draft": ["awaiting_approval"],
    "awaiting_approval": ["published", "draft"],
    "published": ["archived"],
    "archived": []
  }
}
```

Keyed on the state being **left**. An illegal move raises `invalidOperation` (400) naming
the states that *are* reachable, rather than a bare refusal.

### Reading the graph

| Shape | Meaning |
|---|---|
| No `transitions` block | Unconstrained. The default, and what every existing enum keeps |
| `"archived": []` | Terminal — deliberately no outgoing moves |
| A state **absent** from the map | No outgoing moves either |
| Value unchanged | Not a move, never checked |

Absence meaning "no moves" is a fail-closed choice: a half-written graph cannot become a
silent hole, and adding a new enum value without updating the graph makes that value
terminal rather than a wildcard. The generator warns about both shapes at generation
time, so you are told rather than surprised.

### Create is checked too

A create has no previous state, so the field's `default` is the origin. With
`default: "draft"` and no `draft → published` edge, a record **cannot be created already
published**. Without that, the whole constraint would be one POST away from being
skipped. Sending the default, or omitting the field, is never a move.

A field with `transitions` and no `default` has no origin to check against, so create is
unconstrained for it — and the generator warns, rather than inventing an origin.

### Not bypassed by an administrator

This is the one place in the access documentation where ADMIN does **not** win, and it is
deliberate. Field `access` restricts the **mover**, so an administrator overriding it is
reasonable. `transitions` restricts the **move**, and an admin quietly skipping an
approval step is precisely the hole the declaration exists to close.

Repairing a genuinely stuck record goes through the repo, which bypasses every service
layer by design. That makes a repair an explicit, out-of-band act — which is the right
shape for something that ought to be visible in an audit trail.

### Why grants cannot express this

Every other layer in this document **widens**: RBAC, ownership, scope and grants resolve
as a union, and the base service documents it as *"either path grants"*. A transition
constraint narrows. Granting someone `approve` on one record cannot make an illegal move
legal, and should not — which is why this is a separate mechanism rather than a
permission.

Per-record exceptions are still grants' job: *this* notice also needs legal's sign-off is
`permissions: ['approve']` on a single record. *Nobody may skip approval* is this.

### The graph reaches field metadata

`transitions` is emitted into the field's metadata alongside `values`, so a form can
offer only the states reachable from the one the record is in. The service refuses an
illegal move regardless; the metadata is what lets the UI avoid presenting it.

### Requires `@abeedoo/radish-schemas` 1.13.0

The vocabulary is validated by the schemas package. The generator honours `transitions`
without it, but `radish validate` will reject a blueprint that uses it until 1.13.0 is
installed.

---

### History

For most of this project's life the write half of this feature **did not run.** The
enforcement method existed in `_base.service.ts` and had no call sites anywhere, so a
field declared `access: { write: [...] }` validated, generated its metadata entry, and
then saved whatever any caller sent. The read half was wired, so the feature looked
present from every angle except the one that writes — and this page described the write
behaviour as working.

If you are auditing an app generated before this was fixed, a separation-of-duties
control built on `access.write` was not enforcing. The read restrictions were.

---

## Anonymous / Public Access

Make entities publicly accessible without authentication using the `ANONYMOUS` role.

### Setup

1. Define ANONYMOUS with explicit permissions in `roles.json`:

```json
{
  "ANONYMOUS": {
    "label": "Anonymous",
    "isSystem": false,
    "permissions": [
      "product:view:all",
      "category:view:all"
    ]
  }
}
```

2. Sync roles:

```bash
radish-cli seed --sync-roles
```

### How It Works

- Unauthenticated requests get the `ANONYMOUS` role automatically
- Services check RBAC permissions **before** requiring authentication
- If ANONYMOUS has `product:view:all`, the request proceeds without login
- Create/update/delete still require authentication (ANONYMOUS only gets read)

### Combining with Field Access

Public entities can restrict sensitive fields:

```json
{
  "Product": {
    "fields": {
      "name": { "type": "string" },
      "price": { "type": "float" },
      "costPrice": { "type": "float", "access": { "read": ["ADMIN"] } }
    }
  }
}
```

Anonymous users see name and price. Admins see everything.

---

## Overriding Builtin Roles

Builtin roles (USER, ADMIN, ANONYMOUS) have hardcoded permissions. To customize them:

1. Define the role in `roles.json` with `isSystem: false`:

```json
{
  "USER": {
    "label": "Standard User",
    "isSystem": false,
    "permissions": [
      "product:view:all",
      "product:create",
      "order:view:own",
      "order:create",
      "plan:view:all"
    ]
  }
}
```

2. Sync: `radish-cli seed --sync-roles`

The role service checks the database first. If a role exists with `isSystem: false`, database permissions override the hardcoded builtins.

---

## Guard Utilities

The `Guard` class provides explicit permission checks for routes and business logic.

```typescript
import { Guard, fromLocals } from '@generated/datalayer/core/auth/guard';

const auth = fromLocals(locals);
const guard = new Guard(auth);

guard.requireSignedIn();              // 401 if anonymous
guard.requireRole('ADMIN');           // 403 if role missing
guard.requireOwnership(item.ownerId); // 403 if not owner
guard.requireOwnerOr('ADMIN', item.ownerId); // owner OR admin
```

---

## Best Practices

### 1. Use the Right Layer

| Pattern | Use When |
|---------|----------|
| **RBAC** | Broad access patterns (admin, moderator) |
| **Ownership** | "My records" — standard user CRUD |
| **Scoped** | "Records related to things I own" |
| **Grants** | "This specific record was shared with me" |
| **Field access** | "Some fields are sensitive" |
| **Transitions** | "This status cannot jump straight to published" |

### 2. Trust the Service Layer

Always use services for data access — never query the repo directly:

```typescript
// ✅ Correct — enforces all 4 layers + field access
const service = new ProductService(fromLocals(locals));
const products = await service.list({});

// ❌ Wrong — bypasses everything
const repo = new ProductRepo();
const products = await repo.list({});
```

### 3. Use Least Privilege

Grant specific permissions, not wildcards:

```json
// ❌ Too broad
{ "permissions": ["product:*"] }

// ✅ Specific
{ "permissions": ["product:view:all", "product:create", "product:edit:own"] }
```

### 4. Prefer Scoped Over Grants

If access follows a structural relationship (Subscription → App → User), use `scope` instead of creating Grant records. Scoped access is automatic and stays in sync.

### 5. Use Field Access for Sensitive Data

Don't create separate "public" and "private" entities. Use one entity with field-level access:

```json
{
  "price": { "type": "float" },
  "costPrice": { "type": "float", "access": { "read": ["ADMIN"] } }
}
```

---

## Next Steps

- **[Authentication](./auth.md)** — User authentication and session management
- **[Services](./services.md)** — Service layer and permission enforcement
- **[Blueprints](../core-concepts/blueprint-system.md)** — Defining roles and permissions

---

## Tenancy

> **Status:** implemented. Blueprint keys ship in `@abeedoo/radish-schemas@1.12.0`; the
> generator resolves the boundary, confines every repository access, and stamps the tenant
> on write.
>
> The tenant **set** described below is what the code does: it resolves from the caller's
> membership at authentication, reads span the set with `$in`, and writes name one tenant.
> An earlier note here warned of a discrepancy with a single-active-tenant implementation —
> that is resolved, and the note is removed rather than left to suggest neither model can
> be trusted.

### It is a scope with a different connective

Tenancy is not a fifth layer. It is the same relationship resolution the four layers
already use, joined to them with **AND** instead of **OR**:

```
( tenantId = A ∨ tenantId = B )  ∧  ( ownerId = me ∨ scopedFilter ∨ grants )
└─ tenancy: an OR *within* the axis       └─ the four layers, unchanged
```

`{tenantId: {$in: myTenants}}` is exactly what scope resolution produces today. The only
difference is the connective. A scope **widens** — it ORs with ownership, so a user in two
tenants would match their own records in either. A tenant **confines**.

**What you MAY see comes from you; what you ARE seeing may come from the request.** Two
different questions, and conflating them is how tenancy leaks.

Your tenant **set** resolves from `User`'s reference to the boundary entity, at
authentication, and nothing a request says can widen it.

An **active tenant** may narrow within that set. Most multi-tenant apps carry it in the
URL — `acme.app.com`, or `/t/acme` — so resolve the slug in `hooks.server.ts` and set
`locals.auth.tenantId`. Nothing is generated for that, because where the tenant lives in
your URL is your decision.

```
set from membership        { tenantId: { $in: [a, b] } }   what you may see
active tenant = a          { tenantId: a }                 what you are looking at
active tenant = c          403                             not yours to ask for
```

Requesting a tenant you do not belong to is a **403**, not an empty list. Leaving it unset
means you span your whole membership.

### Declaring it

```jsonc
"Org":      { "tenant": true }         // the boundary — nothing partitions until this exists
"Review":   { }                         // strict, by default
"Setting":  { "tenancy": "optional" }  // partitioned, and a row may belong to no tenant
"Template": { "tenancy": "none" }      // deliberately exempt
```

One declaration per app. Everything else is derived: which entities partition (anything
with a ref to the boundary), the membership field (`User`'s ref to it), and whether a user
may hold several (whether that ref is an array).

#### `tenancy: "optional"`

A row of an optional entity may belong to **no** tenant, and such a row is visible to
everyone inside the boundary. That is what makes it the migration path for putting an
already-populated collection inside a boundary: existing rows carry no tenant and stay
readable while they are back-filled.

| | optional | strict |
|---|---|---|
| read, as a member of A | rows in A, **plus rows with no tenant** | rows in A only |
| read, belonging to no tenant | the tenant-less rows only | **403** |
| write, as a member of A | stamped with A | stamped with A |
| write, belonging to no tenant | a row with no tenant | **403** |
| another tenant's rows | never | never |

Three properties worth being precise about, because each is a decision rather than a
consequence:

- **A member's writes are still stamped.** "Optional" means a row *may* have no tenant, not
  that a member's writes become shared. Creating a shared row is a deliberate act by a
  principal with no tenant to be stamped with, never a side effect of forgetting one.
- **A caller-supplied tenant is stripped, not honoured** — on this path as on every other.
  A principal belonging to no tenant cannot place a row inside a tenant by naming it in the
  payload.
- **The boundary itself is unchanged.** Optional softens "may a row have no tenant", never
  "may I see another tenant's rows".

The matching clause is `{ field: { $in: [...yourTenants, null] } }`. In MongoDB that also
matches a row with no such field at all, which is the shape a collection partitioned after
it was populated actually has — so it reaches legacy rows without a back-fill having run
first.

> **Before v0.33.1 this mode was accepted and did nothing.** The resolver recorded
> `{ field, optional: ent.tenancy === 'optional' }` and nothing read the flag, so the
> emitted service was byte-identical for a strict entity and an optional one and tenant-less
> rows were hidden from everyone rather than shared with everyone. If you declared it before
> then, your rows were invisible rather than shared — the two look identical from a list page
> that comes back empty.

**Strict is the default, and it fails closed.** Forget an opt-out and an entity is
over-confined — someone complains. A permissive default would mean forgetting an opt-in
leaks silently. The only thing anyone writes is an exception.

`"optional"` must be declared, never inferred from the field being nullable. Two
identical-looking cases with opposite intent: nulls that are *shared defaults* (`Setting`)
and nulls that are *un-backfilled orphans*. Declaring the mode is what distinguishes them —
and note that while a collection is mid-back-fill those orphans ARE visible to everyone, so
back-fill before you declare it, not after.

### Where it is enforced

**In the repository, not the service.** A service has eighteen public methods; the
repository has one way to reach the database. The first implementation confined `list()`
and nothing else — `get`, `getById`, `count`, `update`, `delete`, the bulk operations and
every metadata variant were open across tenants, and `list` being correct is exactly what
made it look like it worked.

Every model access now carries the clause: id lookups are `findOne({_id, ...tenant})`
rather than `findById`, `aggregate` prepends a `$match`, and `bulkWrite` confines each
filter and stamps each insert. `scripts/checks/tenancy-invariants.mjs` asserts this over
generated output.

### Tenant-scoped roles

**The partition confines which rows you see. It does not confine what rank you hold.**

Those are two axes, and for a long time only one existed. `User.roles` was a flat array
read off one document, with no edge to membership, so:

> You are an admin of your own organisation. Someone invites you into theirs as an
> ordinary member. Your roles do not change, so you hold admin rights inside their
> organisation — correctly partitioned to it, and correctly admin within it.

Nothing leaks across the partition there. The partition is working. The **authorisation
level** is what crosses.

#### Two shapes, and a flat array still means what it always did

```jsonc
// Global — these roles in EVERY tenant. The default, and unchanged.
"roles": ["ADMIN"]

// Per tenant, with an optional global bucket.
"roles": {
  "global": ["USER"],                     // everywhere
  "650f...a21": ["ORG_ADMIN"],            // admin HERE
  "650f...b73": []                        // an ordinary member there
}
```

Nothing migrates. An app that never writes the object shape behaves exactly as before.

`global` is spelled in English rather than `*` on purpose: tenant keys are ObjectId
strings, so the two can never collide, and a sentinel that *looks* like an id ends up in
`{ tenantId: value }` somewhere, matching nothing and reading as an empty result rather
than a misconfiguration.

#### Resolution happens once, at the edge

`verify.ts` flattens to `global ∪ roles[activeTenant]` before building the principal, so
`auth.roles` is always a plain `string[]` — "the roles you hold right now, here".

That matters more than it looks. Roughly forty call sites in generated code do
`roles.includes(...)`, plus whatever your app writes. Not one of them has to learn that
roles became conditional, and handing any of them an object would throw.

**With no active tenant, only the global bucket applies.** That is fail-closed: a request
that has not said which tenant it is acting in does not get tenant authority.

#### Turning it on

1. **Resolve an active tenant** in `hooks.server.ts` and pass it to `verifySessionCookie`.
   The generated file has the seam and an example; where the tenant lives in your URL is
   your decision. Until this exists, the object shape grants only `global` roles.
2. **Write the object shape** where roles are assigned — your invite flow, your admin
   user editor.

Order matters: step 2 without step 1 leaves users with no roles at all.

The generator deliberately does not flip this for you. Invitation acceptance still writes
a flat array, because scoping it before an app resolves an active tenant would lock
invitees out — a silent loss of access is worse than the over-grant it fixes. The seam is
marked in the generated `AuthService.acceptInvitation`.

#### API keys carry their own tenant

A browser request needs a resolver. **A key does not** — the tenant is a property of the
key, so this path is correct with no application code at all:

```jsonc
{ "tenantId": "650f...a21" }   // acts in exactly that tenant
{ "allTenants": true }          // spans every tenant — operators only
{ }                             // legacy: the holder's whole membership set
```

Roles resolve for the key's tenant, so **a key can never carry authority its holder does
not have there**, and demoting the holder weakens the key at the next request rather than
at the next rotation. If the key's tenant is no longer one of the holder's memberships the
key stops working outright — checked at use time, not only when it was issued, so a key
cannot outlive the authority that created it.

Issuing is constrained to what the issuer holds: `allTenants` is operators only, the
tenant must be one you belong to, and `permissions` cannot exceed your own. That last one
matters because `permissions` is **additive** — it unions with your role-derived set,
unlike `scopes`, which only narrows.

### Background work

A system principal is the platform, not a tenant member, so it is not resolved through
membership. It must declare its reach:

```ts
systemAuth({ tenantId })           // acting inside one tenant — required for writes
systemAuth({ allTenants: true })   // genuinely spans them — the explicit cross-tenant path
systemAuth()                       // 403 on a partitioned entity
```

Reads used to span every tenant by default, so a sync that forgot its tenant read the
whole platform silently and only failed at the write. Both sides are loud now.

`allTenants` is read-only: a row belongs to exactly one tenant, so a write always names it.

### Provisioning assigns no tenant

`register`, LDAP sign-in and admin-create all mint accounts with an **empty tenant set**,
which is denied on every partitioned entity. The generator warns about this and does not
guess: it cannot know which tenant a new account belongs to — LDAP does not carry one, and
invite / email-domain / admin-assignment are product decisions the blueprint does not
express.

Assign membership at provision time, or an LDAP directory signs in and sees nothing.

### Tenancy is still an ordinary filter

The partition is the floor, not the view. A page showing one organisation passes
`?orgId=A` like `?status=active`. Filter to a tenant you do not belong to and you get
**empty results** — there is nothing to validate, because you can only filter inside what
you may already see.

"Organisations I belong to" needs no endpoint: the boundary entity is scoped by its own id
against your membership field automatically, so `OrgService.list()` returns only yours.

### Writes need what reads do not

Reads take a set; writes must pick one:

| your membership | `create()` |
|---|---|
| one tenant | stamped automatically |
| several | the tenant must be in the payload, validated against your membership |
| several, none given | throws — guessing would pick a tenant for the user |

Caller input is validated, never trusted, and never silently overridden.

### Adopting it

1. **Backfill** every row that should belong to a tenant.
2. **Declare** `tenant: true`, regenerate, compare row counts — while every user has one
   tenant they should be identical.
3. **Make the ref `required`** — a separate migration, and only after backfill; it prevents
   new orphans, not existing ones.

Order matters: declaring before backfilling filters un-backfilled rows out of sight. That
is recoverable — remove the declaration and they return — but it is disruptive, so declare
on a branch first.

---

### An unauthenticated caller gets 401, not 403

The partition is applied **before** the four layers — the `hasViewAll` early return would
otherwise hand an admin every tenant's rows — so an anonymous caller reaches it before
`requireSignedIn()` runs. Both still refuse, and they refuse differently:

| | |
|---|---|
| no credential | `401 Authentication required` |
| a principal belonging to no tenant | `403 … you belong to no tenant` |

Until 0.31.0 both answered the second, so an unauthenticated read reported an
organisation-membership problem. Absence of a credential and absence of a tenant must no
more share a representation than absence and permission do.

## Rendering stored HTML

Access control decides *who* sees a record. It says nothing about whether the record's
own content is safe to render — any stored HTML reaching `{@html ...}` is an XSS sink
regardless of who is allowed to read it.

Every app generates `core/security/sanitize.ts`:

```svelte
<script lang="ts">
  import { sanitizeHtml } from '@core/security/sanitize';
</script>

{@html sanitizeHtml(post.body)}
```

| function | use for |
|---|---|
| `sanitizeHtml(v)` | body content — formatting, lists, tables, links, images |
| `sanitizeInline(v)` | titles and labels — inline formatting only |
| `sanitizeRich(v)` | the write path, before storing rich text |
| `stripHtml(v)` | plain-text contexts — search excerpts, meta descriptions |

External links get `rel="noopener noreferrer"` added, since `target="_blank"` otherwise
hands the opener window to the linked page. `javascript:` and `data:` URLs are rejected.

> **Regeneration gives you the helper, not the call sites.** Existing `{@html}` usages
> must be wrapped by hand. Worth auditing rather than sweeping — some legitimately render
> trusted output.

Sanitising on write as well is not yet automatic: no field type marks which fields hold
HTML, so the generator cannot tell content from prose. Call `sanitizeRich()` in your own
service write paths meanwhile — a future blueprint key will let the generator do it for
you.

## Builtin entities honour the roles blueprint

`Profile`, `Role`, `Setting`, `ApiKey` and `LogMessage` used to demand the literal `ADMIN`
role on every administrative method, ignoring the permission their own blueprint granted.
Granting `profile:view:all` to a role did nothing — the service still refused, and because
callers tend to wrap reads in `.catch(() => ({ items: [] }))`, it surfaced as **empty data
rather than a permission error**.

They now accept either: the permission, **or** the `ADMIN` role.

```jsonc
// roles.json — this now works
"AUTHENTICATED": { "permissions": ["profile:view:all"] }
```

Both halves are needed. Permission alone would lock out any app still using the builtin
roles, which ship `ADMIN` with an empty permission list; role alone was the original bug.

Permission names follow the same convention as generated entities — `view:all`, `create`,
`edit:all`, `delete:all`, `archive:all`, `restore:all`.

## Media assets

Full detail is in [File Uploads](./media.md); this is the access-control half.

**Never render `MediaAsset.url`.** While the storage location is directly fetchable, every
access check upstream is decorative — it decides who learns the link, never who can read
the bytes. Stripping a restricted field from a read response hides the reference and
protects nothing. Since the storage port landed the field is only ever set by the `url`
driver, and a locally stored file has no URL at all.

### Render a gated href, not the url

```ts
import { mediaHref } from '@core/media/access';

// Where the record is read and access has already been decided:
const viewerId = locals.auth?.principal?.id ?? 'anonymous';
return { post, coverHref: post.coverId ? mediaHref(post.coverId, viewerId) : null };
```

```svelte
<img src={data.coverHref} alt="" />   <!-- not asset.url -->
```

`/media/<id>?t=<token>` verifies the token and streams the bytes through the storage
driver, so the storage location never reaches the browser. Every verification failure
returns the same 403 — distinguishing expired from wrong-viewer from bad-signature tells an
attacker which half of a guess was right.

### Why the token is minted at read time

Not in the media route — that route knows an asset id and nothing about what the asset
belongs to. Deriving access there would mean a reverse search over every
media-referencing field on every entity, per image.

**Field granularity falls out of minting it upstream.** A field stripped by access control
yields no asset id, so no token is ever minted, and the record-level question never has to
be asked. That is the right granularity: a conversation readable by all its participants
may still carry an attachment only its owner should see. A record-level rule gets that
wrong.

### Two bindings

```ts
mediaHref(assetId, viewerId)                           // viewer-bound (default)
mediaHref(assetId, recordBinding('Note', note.id))     // record-bound
```

**Viewer-bound is the default and the stronger of the two**: the token works for one
principal and nobody else, so pasting the URL into a group chat gives the recipient a 403.
Default TTL is 15 minutes.

**Record-bound exists for one situation**: content rendered inside a sandboxed iframe. A
frame with `sandbox` and no `allow-same-origin` has an opaque origin, so its subresource
requests are third-party for cookie purposes and the session cookie is not sent — every
image inside one resolves to an anonymous viewer, *including the author's own*. Viewer
binding cannot work there, and minting an `anonymous`-bound token for a private record's
image is strictly worse, because it then works for everybody.

A record-bound token is **a short-lived bearer capability, and calling it anything else
would be dishonest.** The route cannot tie it to the requester, because inside that frame
there is no requester identity to tie it to. What it guarantees is that whoever holds the
URL got it from a record they were allowed to read, that it covers one asset and no other,
and that forwarding it is bounded by the TTL rather than permanent. Use viewer binding
anywhere a principal can be established.

`verifyMediaToken()` refuses a record-bound token outright, so the viewer path cannot
answer yes because a token happened to be valid for something else.

### Neither binding fits a public share tier

A page anyone can open with no account has no viewer to bind to, and a record binding
expires — so a link handed out three weeks ago is dead, and minted long-lived to survive
that it gates nothing while looking like it does. An `anonymous`-bound token is the worst of
both: it works for everybody *and* expires.

Such an asset carries a **stored capability** instead — `MediaAsset.publicKey`, written by
`publishMedia()` and cleared by `unpublishMedia()`, presented as `/media/<id>?k=…`. It is
stable, revocable and unguessable, which an HMAC token is none of by construction. See
[File Uploads](./media.md#a-third-case-an-asset-that-is-public-because-its-record-is).

**Nothing cascades**: making a record private does not make its assets private. Call
`unpublishMediaFor(entityType, entityId)` from the code path that unpublishes the record.

### Attaching assets to records

`MediaAsset` carries optional `entityType`, `entityId` and `field`. These are **load-bearing
now, not decorative**: the `/media/[id]` route checks the asset's own `entityType` and
`entityId` against a record binding, so a token minted for one record cannot cover an asset
belonging to another. There is an index on `(entityType, entityId)`, which is also what lets
a gallery or carousel ask a record for its assets.

### What is not solved

The generator still does not derive "readable when the referencing record and field are".
Minting the token remains an explicit act by the code that read the record, so an app that
renders `asset.url` directly still bypasses everything here — which is why that field
carries the warning in its own description, and why the contract generator turns field
descriptions into JSDoc.

# Reference implementations

Generated against this app's own entities, so they compile and can be copied rather than
adapted. **Reference only — these are not routes and are never served.**

| file | shows |
|---|---|
| `list-page.server.ts` | a guarded `load` with pagination, search and filters |
| `detail-page.server.ts` | fetching one record, and 404 vs 403 |
| `create-action.server.ts` | a form action that guards itself and surfaces errors |

Examples use **Project**.

## The service surface

Every entity service exposes these. They are class properties, not prototype methods, so
they destructure safely:

| method | |
|---|---|
| `list(criteria)` | returns `{ items, totalCount, page, totalPages, limit }` |
| `get(id)` / `getById(id)` | one record, or null |
| `create(input)` | validates against the Zod contract |
| `update(id, input)` | partial update |
| `archive(id)` / `restore(id)` | soft delete |
| `remove(id)` | hard delete |
| `listIncludingArchived(criteria)` | |
| `bulkCreateWithValidation`, `bulkUpdate`, `bulkUpsert` | batch writes |
| `getFieldsMetadata()` | labels, types and enums — drives AutoForm |

`list` criteria accepts `limit`, `skip`, `q` for text search, `sort`, and any
filterable field as an equality match.

## The rules these encode

- **Call services, never models or repositories.** Services carry RBAC, ownership,
  scopes, grants and the tenancy partition. A repository call
  bypasses all of it.
- **Guard with `@core/auth/route-guards`.** Those functions throw the right HTTP status
  and return the `ServiceAuth` a service needs. Never construct that object by hand.
- **Guard every form action separately.** A `+layout.server.ts` guard does not protect
  one: SvelteKit runs the action before any load.
- **Tenancy is automatic.** Project is partitioned by the Org boundary. Pass the caller's auth and they see their own org's records — there is no filter to write, and writing one by hand is how you create a hole.

## Keeping them honest

These compile as part of the datalayer. If an API they demonstrate changes, this app's
typecheck fails — which is deliberate. A stale example is worse than none, because an
agent will trust it.

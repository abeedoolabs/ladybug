---
sidebar_label: 'Models'
sidebar_position: 6
---

# Database Models

Radish generates Mongoose models for each entity defined in your blueprints.

## Overview

Models provide the database layer abstraction, handling:

- Schema definitions
- Indexes
- Timestamps (createdAt, updatedAt)
- Owner scoping
- Versioning hooks (if enabled)

## Generated Models

**Location:** `.radish/lib/datalayer/core/models/`

```typescript
// .radish/lib/datalayer/core/models/product.model.ts
export const ProductModel = mongoose.model('Product', productSchema);
```

## Features

### Default Collation

All models are created with a default collation for case-insensitive, natural number sorting:

```javascript
{ locale: 'en', strength: 2, numericOrdering: true }
```

This means string comparisons and sorting are case-insensitive by default, and numeric strings sort naturally (1, 2, 10 instead of 1, 10, 2). You can override this per-entity in your blueprint with a custom `collation` object.

### Automatic Indexes

Models include automatic indexes on:
- Reference fields (`ref` fields with `objectId` type)
- Fields listed in the entity's `filters` array
- Compound indexes defined in the entity's `indexes` array
- `ownerId` (always indexed)
- `archivedAt` (always indexed)

> **Note:** Setting `index: true` on a field in your blueprint does NOT create an actual MongoDB index. Only `ref` fields, `filters` entries, and explicit `indexes` definitions produce indexes. Use the `indexes` array for fields that need indexing beyond what is auto-generated.

### Timestamps

All models include `createdAt` and `updatedAt` timestamps.

### Owner Scoping

Models support owner-based access control when configured in blueprints.

### Versioning

When versioning is enabled, models include hooks to track changes.

## Relations

### Forward references

A field with a `ref` becomes a Mongoose reference, populatable by name:

```jsonc
"Lesson": { "fields": { "courseId": { "type": "objectId", "ref": "Course" } } }
```

```ts
await lessonService.get(id, { paths: ['courseId'] });   // resolves the Course
```

### Inverse relations (reverse populate)

The reverse direction is generated automatically. `Course` gets a `lessons` accessor
without declaring anything:

```ts
await courseService.get(id, { paths: ['lessons'] });    // resolves its Lessons
```

Emitted as a Mongoose virtual, declared before the model is created:

```ts
CourseSchema.virtual("lessons", {
  ref: "Lesson", localField: "_id", foreignField: "courseId", justOne: false
});
```

**Everything is derived — there is no blueprint key.**

| | from |
|---|---|
| where the accessor goes | the `ref` target |
| its name | the referencing entity's `plural`, camelCased to a valid identifier |
| one or many | whether the referencing field carries a **unique index** |

A unique index means one record can point back, so the accessor is a single document and
its name is singularised:

```jsonc
"Profile": { "fields": { "userId": { "type": "objectId", "ref": "User", "unique": true } } }
```

```ts
await userService.get(id, { paths: ['profile'] });      // one Profile, not an array
```

Without the unique index the same relation yields `User.profiles` as an array. **Cardinality
follows the index**, so adding or removing one changes the accessor — worth knowing if a
name changes unexpectedly after a schema edit.

### Which entities get them

All of them. Builtin (`User.apiKeys`, `User.grants`), business, system-owned
(`ScheduledJob.jobExecutions`), feature-synthesised (`DatasetDefinition.datasetFields`),
and entities extending a builtin — where refs inherited from the parent count, not just
the entity's own fields.

An entity nothing references simply gets none.

### Collisions

An accessor that would collide with a real field on the target, or with another inverse
claiming the same name, is **skipped with a warning** naming both sides. It is not
silently dropped, because an inverse that exists on one model and not another for
invisible reasons is worse than one that is missing loudly.

### Two things worth knowing

**Virtuals are lazy.** An inverse costs nothing until something populates it. Declaring
many is not itself a performance concern — populating a large one on a hot path is.

**`.lean()` drops virtuals.** The repo layer does not use it, so this does not arise
today. Any code path that adds it will find every inverse silently `undefined` — no error,
just an absent field.

---

### ER diagram

Every generated app gets `.radish/lib/datalayer/docs/er-diagram.md` — Mermaid `erDiagram`
blocks, rendered by GitHub, VS Code and Claude with no build step.

Cardinality is derived rather than guessed, from the same unique-index rule as inverse
relations: unique means one-to-one, otherwise one-to-many, and an optional ref means the
parent may be absent.

It is split rather than emitted as one graph, because a single diagram of 50 entities is
unreadable:

- **Overview** — business entities and relationships, no attributes
- **Per-cluster sections** — with key attributes (refs, required, unique)
- **Hubs** — entities most others reference, held out on their own; in CommerceHub
  `Tenant` is referenced by 25 of 32 entities, and including it would connect everything
  to everything
- **Builtins** — separate for the same reason

## Related Documentation

- [Repositories](./repositories.md) - Data access layer built on models
- [Contracts](./contracts.md) - Type definitions
- [Versioning](./versioning.md) - Version tracking features

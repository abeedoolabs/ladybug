---
sidebar_label: 'Metadata'
sidebar_position: 8
---

# Metadata API

The Radish datalayer includes a runtime metadata API that provides schema introspection for dynamic UIs and tooling.

## Overview

Metadata is generated at build time into `.radish/lib/datalayer/contracts/metadata/` and exported from `@generated/datalayer/metadata`. It preserves all business information from your blueprints — labels, descriptions, field types, validation rules, and more — making it available at runtime without parsing blueprint files.

## Import Path

```typescript
import {
  getEntityNames,
  getEntityMetadata,
  getAllEntitiesMetadata,
  AllEntities,
  ProductEntityMetadata,
  ProductFieldsMetadata
} from '@generated/datalayer/metadata';
```

## Accessor Functions

### `getEntityNames()`

Returns a list of all entity names in the generated datalayer.

```typescript
function getEntityNames(): string[]
```

**Example:**

```typescript
const names = getEntityNames();
// ['Product', 'User', 'Role', 'Category', ...]
```

### `getEntityMetadata(entityName)`

Returns the combined entity and field metadata for a specific entity.

```typescript
function getEntityMetadata(entityName: string): {
  entity: EntityMetadata;
  fields: FieldsMetadata;
} | undefined
```

**Example:**

```typescript
const meta = getEntityMetadata('Product');

console.log(meta.entity.label);       // "Product"
console.log(meta.entity.plural);      // "products"
console.log(meta.entity.ownership);   // "user"
console.log(meta.fields.title.type);  // "string"
```

### `getAllEntitiesMetadata()`

Returns all entities with their metadata flattened into a list, useful for admin consoles and discovery tools.

```typescript
function getAllEntitiesMetadata(): Array<{
  name: string;
  label: string;
  description: string;
  plural: string;
  ownership: string;
  filters?: string[];
  searchFields?: string[];
  indexes?: any[];
  entityId: string;
  fields: FieldsMetadata;
}>
```

**Example:**

```typescript
const all = getAllEntitiesMetadata();

all.forEach(entity => {
  console.log(`${entity.name} (${entity.plural}): ${entity.description}`);
  console.log(`  Ownership: ${entity.ownership}`);
  console.log(`  Fields: ${Object.keys(entity.fields).join(', ')}`);
});
```

## Entity Metadata Shape

Each entity produces two named exports: `{EntityName}EntityMetadata` and `{EntityName}FieldsMetadata`.

### `{EntityName}EntityMetadata`

```typescript
export const ProductEntityMetadata = {
  label: "Product",
  description: "Product entity",
  plural: "products",
  ownership: "user",
  filters: ["status", "categoryId"],       // present if entity has filters
  searchFields: ["title", "description"],  // present if any field has search: true
  indexes: [{ fields: ["sku"], unique: true }], // present if entity has indexes
  entityId: "product"
} as const;
```

| Property | Type | Description |
|----------|------|-------------|
| `label` | `string` | Display name (from blueprint or PascalCase entity name) |
| `description` | `string` | Entity description (from blueprint or default) |
| `plural` | `string` | Plural form for URL paths and collections |
| `ownership` | `string` | Ownership mode: `"user"`, `"system"`, `"none"` |
| `filters` | `string[]` | Fields available as query filters (optional) |
| `searchFields` | `string[]` | Fields searched by `q` parameter (optional) |
| `indexes` | `any[]` | Compound index definitions (optional) |
| `entityId` | `string` | Stable entity identifier |

### `{EntityName}FieldsMetadata`

A map of field name to field metadata. Each field includes its type, display properties, validation rules, and relationship information.

```typescript
export const ProductFieldsMetadata = {
  title: {
    type: "string",
    label: "Title",
    description: "Product title",
    required: true,
    search: true,
    validation: {
      required: true,
      minLength: 1,
      maxLength: 200
    }
  },
  price: {
    type: "float",
    label: "Price",
    required: true,
    validation: {
      required: true,
      min: 0
    }
  },
  categoryId: {
    type: "objectId",
    label: "Category",
    ref: "Category",
    required: true,
    validation: {
      required: true
    }
  },
  status: {
    type: "enum",
    label: "Status",
    values: ["DRAFT", "ACTIVE", "ARCHIVED"],
    default: "DRAFT",
    validation: {}
  },
  tags: {
    type: "string[]",
    label: "Tags",
    optional: true,
    validation: {
      optional: true
    }
  }
} as const;
```

### Field Metadata Properties

| Property | Type | Description |
|----------|------|-------------|
| `type` | `string` | Field type: `string`, `int`, `float`, `boolean`, `enum`, `objectId`, `isoDate`, `url`, `email`, `secretKey`, `encryptedKey`, `object`, `string[]`, `objectId[]`, etc. |
| `label` | `string` | Display label for forms and tables |
| `description` | `string` | Help text or tooltip content |
| `required` | `boolean` | Whether the field is required |
| `optional` | `boolean` | Whether the field is optional |
| `unique` | `boolean` | Whether the field must be unique |
| `search` | `boolean` | Whether the field is included in text search |
| `default` | `any` | Default value |
| `placeholder` | `string` | Placeholder text for form inputs |
| `helpText` | `string` | Additional help text |
| `ref` | `string` | Referenced entity name (for `objectId` fields) |
| `values` | `string[]` | Allowed values (for `enum` fields) |
| `internal` | `boolean` | Whether the field is internal-only — not loaded from the database |
| `expose` | `object` | Which surfaces the field appears on: `create`, `update`, `read` (and `contracts`, the older name for `read`) |
| `access` | `object` | Field-level access control by role |
| `fields` | `object` | Sub-field definitions (for `object` type fields) |
| `validation` | `object` | Validation constraints (see below) |

#### Fields the metadata endpoints do not name

`GET /api/v1/{plural}/metadata/fields` returns only the fields a read response can carry.
Omitted: anything `internal` without an explicit `expose: { read: true }`, and anything
declaring `expose: { read: false }` — which covers `encryptedKey` fields and their
`*Encrypted` siblings.

The generated file is not filtered, so for the complete declaration including hidden fields
read `.radish/lib/datalayer/contracts/metadata/{entity}.metadata.ts` directly.

> This filter was broken until 0.31.0. Its condition short-circuited on `!field.internal`,
> so `expose.read` was never consulted and an ordinary field declared unreadable was still
> named, typed and labelled in the response. On the internal branch it tested
> `expose.read !== false`, which is satisfied by `read` being merely *absent*, so an
> internal field declaring only `{ create: true }` was named too. See
> [`expose`](../blueprints/fields.md#expose).

**Secret key fields** (`secretKey`, `encryptedKey`) also include:

| Property | Type | Description |
|----------|------|-------------|
| `lastChars` | `number` | Number of trailing characters to show |
| `hashField` | `string` | Name of the hash storage field (`secretKey` only) |
| `encryptedField` | `string` | Name of the encrypted storage field (`encryptedKey` only) |
| `displayField` | `string` | Name of the display field (shows last N chars) |

### Validation Object

The `validation` sub-object mirrors the field's validation constraints:

```typescript
validation: {
  required?: boolean;
  optional?: boolean;
  unique?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
}
```

## `AllEntities` Constant

The `AllEntities` object provides direct access to all metadata keyed by entity name:

```typescript
const AllEntities = {
  Product: { entity: ProductEntityMetadata, fields: ProductFieldsMetadata },
  Category: { entity: CategoryEntityMetadata, fields: CategoryFieldsMetadata },
  // ...
} as const;
```

This is what the accessor functions operate on internally.

## Use Cases

- **Dynamic form generation** - Build forms from field metadata (type, required, values, validation)
- **Admin panels** - Generate CRUD interfaces automatically using entity and field metadata
- **API documentation** - Expose schema information to consumers
- **Runtime validation** - Use field constraints for client-side validation
- **Search configuration** - Know which fields support text search

## Related Documentation

- [Contracts](./contracts.md) - Type definitions and schemas
- [Services](./services.md) - Business logic layer (includes `getEntityMetadata()` and `getFieldsMetadata()` instance methods)

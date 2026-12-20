---
sidebar_label: 'Fields'
sidebar_position: 4
---

# Field Types & Options

Fields define the properties of your entities. Each field has a type and optional configuration.

## Field Types

### String Types

#### `string`
Basic text field.

```json
{
  "title": {
    "type": "string",
    "required": true
  }
}
```

#### `url`
URL with validation.

```json
{
  "website": {
    "type": "url",
    "optional": true
  }
}
```

### Numeric Types

#### `int`
Integer number.

```json
{
  "count": {
    "type": "int",
    "default": 0
  }
}
```

#### `float`
Floating point number.

```json
{
  "rating": {
    "type": "float",
    "optional": true
  }
}
```

### Boolean

```json
{
  "isActive": {
    "type": "boolean",
    "default": true
  }
}
```

### Date & Time

#### `isoDate`
ISO 8601 date string.

```json
{
  "dueDate": {
    "type": "isoDate",
    "optional": true
  }
}
```

### Object ID

#### `objectId`
MongoDB ObjectId reference.

```json
{
  "authorId": {
    "type": "objectId",
    "ref": "User",
    "required": true
  }
}
```

### Enums

Define a set of allowed values.

**Simple format:**
```json
{
  "status": {
    "type": "enum",
    "values": ["draft", "published", "archived"],
    "default": "draft"
  }
}
```

**Enhanced format with labels:**
```json
{
  "priority": {
    "type": "enum",
    "values": [
      { "key": "low", "label": "Low Priority" },
      { "key": "medium", "label": "Medium Priority" },
      { "key": "high", "label": "High Priority" }
    ],
    "default": "medium"
  }
}
```

### Arrays

#### String Array
```json
{
  "tags": {
    "type": "string[]",
    "default": []
  }
}
```

#### ObjectId Array
```json
{
  "memberIds": {
    "type": "objectId[]",
    "ref": "User",
    "default": []
  }
}
```

#### Integer Array
```json
{
  "scores": {
    "type": "int[]",
    "default": []
  }
}
```

#### Float Array
```json
{
  "prices": {
    "type": "float[]",
    "default": []
  }
}
```

#### Boolean Array
```json
{
  "flags": {
    "type": "boolean[]",
    "default": []
  }
}
```

#### URL Array
```json
{
  "imageUrls": {
    "type": "url[]",
    "default": []
  }
}
```

#### Generic Array
```json
{
  "items": {
    "type": "array",
    "items": {
      "type": "string"
    },
    "default": []
  }
}
```

### Objects

#### `object`
Free-form object.

```json
{
  "metadata": {
    "type": "object",
    "optional": true
  }
}
```

#### `any`
Any type (no validation).

```json
{
  "data": {
    "type": "any",
    "optional": true
  }
}
```

## Field Options

### `required` / `optional`

```json
{
  "email": {
    "type": "string",
    "required": true
  },
  "bio": {
    "type": "string",
    "optional": true
  }
}
```

### `default`

Default value when not provided.

```json
{
  "status": {
    "type": "enum",
    "values": ["active", "inactive"],
    "default": "active"
  }
}
```

### `label`

Human-readable label for UI.

```json
{
  "createdAt": {
    "type": "isoDate",
    "label": "Creation Date"
  }
}
```

### `ref`

Reference to another entity (for objectId fields).

```json
{
  "projectId": {
    "type": "objectId",
    "ref": "Project",
    "required": true
  }
}
```

### `expose`

Control which surfaces a field appears on.

Surfaces:

| | |
|---|---|
| `create` | the create contract — what a client may POST |
| `update` | the update contract — what a client may PATCH |
| `read` | the read shape — the Zod entity schema, the model's `toEntity()` serializer, the admin columns and detail rows, and therefore every read response |
| `contracts` | the same surface as `read`, under its older name |

`read` and `contracts` are two spellings of one thing, because the Zod entity schema **is**
the read shape. Either may hide a field and either may reveal one; where they disagree, the
hiding answer wins. Write `read`.

> **`expose.read` was honoured by nothing for most of this project's life.** `create` and `update` worked; a
> field declaring `read: false` stayed in the contract, in the serializer and in every read
> — the generated REST API included. It appeared to work on fields that were *also*
> `internal: true`, where the real mechanism was `internal` setting `select: false`.
> Reported by an app whose `ClientKey.keyHash` carried
> `{ create: false, update: false, read: false }` and whose API served the hashes.

There are two distinct patterns, and the second is the one most often wanted.

#### Hide a field completely

A stored secret nothing should ever read back:

```json
{
  "passwordHash": {
    "type": "string",
    "internal": true,
    "expose": { "contracts": false, "create": false, "update": false, "read": false }
  }
}
```

#### Fields the server owns

A field the application computes must not be in the create or update contract. Otherwise
the API asks the client for a value it has no business setting, and writes whatever
arrives — a share token the caller can choose, a view counter the caller can forge, a
version number the caller can rewrite. The field stays readable and indexed; it is only
absent from what a client may post:

```json
{
  "shareId":        { "type": "string", "unique": true, "expose": { "create": false, "update": false } },
  "viewCount":      { "type": "int", "default": 0,      "expose": { "create": false, "update": false } },
  "currentVersion": { "type": "int", "default": 1,      "expose": { "create": false, "update": false } }
}
```

Populate them in the service, a hook, or a `default`.

This is the mechanism to reach for whenever you would otherwise want a "server managed"
flag — it already does that job, and omitting it is how forgeable counters and
client-chosen tokens end up in a generated API.

Two cases need no declaration because they are handled for you:

- **`ownerId`** is stamped from the auth context, so it is optional on create.
- **The tenant field** on a partitioned entity is stamped from the caller's tenant, so it
  is optional on create and absent from update. It is immutable after creation — a
  confined caller cannot move a record between tenants.

### `internal`

Mark field as internal: it is **not loaded from the database** at all (`select: false` on
the model), so server-side code needs an explicit `.select('+field')` to see it — which is
how `AuthService` reads `passwordHash`.

```json
{
  "secretKey": {
    "type": "string",
    "internal": true,
    "expose": {
      "create": true
    }
  }
}
```

#### `internal` and `expose.read: false` are not the same control

| | the field is loaded | server code can read it | a read response carries it |
|---|---|---|---|
| `internal: true` | no | only via `.select('+field')` | no |
| `expose: { read: false }` | yes | yes, plainly | no |

Reach for `expose: { read: false }` when your own code needs the value on an ordinary read
and the API must never serve it — a hash you verify against is the case. Reach for
`internal: true` when the value should not be in memory unless something asks for it by
name.

An `internal` field is readable again only by saying so: `expose: { read: true }` both
admits it to the read shape and restores it to the projection.

### `select`

Control MongoDB selection (default: true).

```json
{
  "largeField": {
    "type": "string",
    "select": false
  }
}
```

### `search`

Include field in text search.

```json
{
  "title": {
    "type": "string",
    "search": true
  }
}
```

### `trackChanges`

Enable field-level change tracking.

```json
{
  "approvalStatus": {
    "type": "enum",
    "values": ["pending", "approved", "rejected"],
    "trackChanges": true
  }
}
```

### `allowedMacros`

Define allowed macro values for default field population. These are schema-recognized macros used in production blueprints:

```json
{
  "requestId": {
    "type": "string",
    "allowedMacros": ["UUID"]
  }
}
```

Available macros:

| Macro | Description |
|-------|-------------|
| `UUID` | Generate a new UUID v4 |
| `NOW` | Current ISO date-time |
| `TIMESTAMP` | Current Unix timestamp |
| `TODAY` | Current date (YYYY-MM-DD) |
| `USER_ID` | The authenticated user's ID |

### `access`

Restrict field-level read and/or write access to specific roles. When defined, the service layer's `getFieldsWithAccess()` method enforces these restrictions.

```json
{
  "costPrice": {
    "type": "float",
    "access": { "read": ["ADMIN", "MANAGER"] }
  },
  "internalNotes": {
    "type": "string",
    "access": {
      "read": ["ADMIN"],
      "write": ["ADMIN"]
    }
  }
}
```

Fields with `access.read` restrictions are stripped from responses for users whose roles are not in the allowed list. Fields with `access.write` restrictions are ignored in create/update operations for unauthorized roles.

## Special Field Types

### `localized`

Marks the field translatable. The field itself keeps holding the value for the app's
**source locale**; translations live in a generated sidecar keyed `(record, locale, field)`,
so the entity's keying does not change and turning this on needs no data migration.

```json
{
  "headline": {
    "type": "string",
    "required": true,
    "localized": true
  }
}
```

Allowed on `string` and `url` only.

Needs a `locales` block in the [app blueprint](./app-blueprint.md#locales) as well: the
field says *which* fields are translatable, the app block says *whether* this app
translates. A field marked `localized` in a single-locale app generates nothing and
behaves as a plain field — generation warns rather than leaving it silent.

`required` keeps meaning required **in the source locale**. A missing translation is a
coverage gap, not a validation failure.

Composes with `access.write`: a translation is a write of the field in another language, so
a restricted field needs its write role to translate.

See [Localization](../datalayer/locale.md) for fallback chains, provenance, staleness and
the coverage board.

### `secretKey` — One-Way Hash (Write-Only)

For API keys, enrollment tokens, redemption codes — a **machine-generated** credential you
verify but never read back. The original value is hashed, the plaintext is deleted, and the
last N characters are kept so something can be displayed.

```json
{
  "apiToken": {
    "type": "secretKey",
    "lastChars": 4
  }
}
```

**What the service does on create/update:**

1. Hashes the value → stores as `apiTokenHash`
2. Saves the last N characters → stores as `apiTokenLastChars` (for display like `••••a1b2`)
3. Deletes the original plaintext value

**Storage in MongoDB:**

```json
{
  "apiTokenHash": "4f1d2c…",
  "apiTokenLastChars": "a1b2"
}
```

#### The hash is SHA-256, and that is the point

A `secretKey` digest is **deterministic**: the same secret always produces the same hash. So
a unique index on the hash field finds the record from what the client presented, which is
how a credential is verified when the client sends only the secret and no id:

```ts
const row = await ApiTokenModel
  .findOne({ apiTokenHash: createHash('sha256').update(presented).digest('hex') })
  .select('+apiTokenHash')
  .lean();
```

That is exactly how the builtin `ApiKey.tokenHash` works — see `core/auth/verify.ts`. SHA-256
is the right primitive here because a machine-generated token already carries full entropy:
there is nothing to guess, so there is no work factor worth paying.

**It is the wrong primitive for a secret a human chose.** A password needs a work factor,
because the entropy is in the person, not the generator. Radish's own user passwords do not
use this field type — `User.passwordHash` is bcrypt, written by `AuthService`.

#### `hash.algo` — paying the work factor instead

```json
{
  "recoveryPhrase": {
    "type": "secretKey",
    "hash": { "algo": "bcrypt" }
  }
}
```

bcrypt is salted, so the same input hashes differently every time. That buys resistance to
offline cracking and **costs the lookup entirely**: `findOne({ fieldHash })` can never match,
and a unique index on the field will never collide and never reject anything. Verification
needs the record in hand:

```ts
import { verifySecret } from '@core/util/field-crypto';
const ok = await verifySecret(presented, row.recoveryPhraseHash, 'bcrypt');
```

Omit the `hash` block for SHA-256, which is the default. `argon2id` appears in the blueprint
schema's enum and is **not implemented** — declaring it fails generation rather than quietly
storing something weaker than you asked for.

> **This used to be decided by `ownership`.** The entity-service template hashed with bcrypt
> and the system-entity template with SHA-256, so the identical field declaration produced a
> lookupable digest on one entity and a salted one on another, and nothing failed loudly in
> either direction. Two apps in the fleet landed on opposite sides and each built a unique
> index on the hash field; one of those indexes can never match anything. The migration note
> below is for apps generated by v0.31.0 or earlier.

#### Verifying

`verifySecret(presented, stored, algo?)` and `hashSecret(plaintext, algo?)` live in
`@core/util/field-crypto` and are the same functions the generated services use. For the
SHA-256 default you will usually not call `verifySecret` at all — hash what was presented and
query the indexed hash field, which is the whole reason the digest is deterministic.

#### Migrating an app generated by v0.31.0 or earlier

If an entity had **no** `ownership` (or `user`/`none`), its `secretKey` fields were bcrypt and
are now SHA-256. Existing rows cannot be converted — the plaintext was deleted — so:

- If nothing verifies against the stored digest, do nothing. New rows will be SHA-256.
- If something does, either declare `hash: { algo: "bcrypt" }` to keep the old behaviour, or
  re-issue the credentials.

Entities with `ownership: "system"` were already SHA-256 and are unchanged.

**Options:**

| Property | Default | Description |
|----------|---------|-------------|
| `lastChars` | 4 | Number of trailing chars to store for display (0 to disable) |
| `hash.algo` | `sha256` | `sha256` (deterministic, indexable) or `bcrypt` (salted, not indexable) |

### `encryptedKey` — Two-Way AES-256 Encryption (Read/Write)

For API keys, webhook secrets, OAuth tokens, and credentials you need to retrieve for making API calls to external services.

```json
{
  "webhookSecret": {
    "type": "encryptedKey",
    "lastChars": 4
  }
}
```

**What the service does on create/update:**

1. Encrypts with AES-256-GCM → stores as `webhookSecretEncrypted`
2. Saves the last N characters → stores as `webhookSecretLastChars`
3. Deletes the original plaintext value

**Storage in MongoDB:**

```json
{
  "webhookSecretEncrypted": "v2.gcm.k1.<iv>.<tag>.<ciphertext>",
  "webhookSecretLastChars": "x9y0"
}
```

**Retrieving the original value:**

```typescript
const decrypted = await service.getDecryptedKey(entityId, 'webhookSecret');
```

**Encryption keys:** `radish init` generates a `RADISH_ENCRYPTION_KEY` into `.env` for you.
There is **no default and no placeholder** — a missing key is an error, never a silent
fallback.

For anything you intend to rotate, use the keyring instead:

```
RADISH_ENCRYPTION_KEYS=k2:<64-hex>,k1:<64-hex>
```

The first entry encrypts new values; all entries can decrypt, chosen by the key id stored
in each value. Rotate with `radish-cli rotate-keys` — online, idempotent, and safe to
interrupt. Keep the retired key listed until a re-run reports nothing left to rotate.

The stored format is self-describing (`v2.gcm.<keyId>.…`), so values written by older
versions still decrypt and are upgraded in place the next time they are written.

**Custody is pluggable.** Key resolution goes through a `KeyProvider`, so an application
can hold keys wherever it needs to without regenerating or forking anything:

```ts
import { setKeyProvider, type KeyProvider } from '@core/util/field-crypto';

const kms: KeyProvider = {
  async primary()        { /* …unwrap the current data key… */ },
  async resolve(keyId)   { /* …unwrap by the id stored in the value… */ }
};
setKeyProvider(kms);   // once, from server bootstrap
```

The default reads the environment keyring, so apps that need nothing else configure
nothing. The interface is async because every real alternative — KMS, Vault, a wrapped key
in the database — is IO.

`keyId` is **opaque**, so `k2`, `t:<orgId>:1`, `shard-eu:3` and a KMS ARN are all valid.
That is what lets a deployment move to per-tenant or per-shard keys without a format
change, a migration, or a change to `rotate-keys`.

Before reaching for per-tenant keys, be clear what they buy. An app process that serves
every tenant must be able to resolve every tenant's key, so they do **not** contain a
compromise of that process. They buy crypto-shredding (drop one key and that tenant's data
is irrecoverable), customer-held keys, and genuine blast-radius limits when the
*deployment* is partitioned too — sharded storage with per-shard compute.

**Options:**

| Property | Default | Description |
|----------|---------|-------------|
| `lastChars` | 4 | Number of trailing chars to store for display (0 to disable) |

### When to Use Which

| Use Case | Type | Why |
|----------|------|-----|
| User passwords | neither | `User.passwordHash` is builtin and bcrypt; a `secretKey` field is SHA-256 by default, which is wrong for a secret a human chose |
| API tokens, enrollment tokens, redemption codes | `secretKey` | Verified by looking up the deterministic digest |
| A human-chosen secret on your own entity | `secretKey` with `hash: { algo: "bcrypt" }` | Needs the work factor; gives up the lookup |
| Third-party API keys | `encryptedKey` | Need to send to external APIs |
| Webhook signing secrets | `encryptedKey` | Need to compute HMAC signatures |
| OAuth access/refresh tokens | `encryptedKey` | Need to make API calls |
| Database connection strings | `encryptedKey` | Need to connect at runtime |

### Security Notes

- Both field types are **excluded from default select queries** — they don't appear in `list()` or `get()` responses
- The `getDecryptedKey()` method requires authentication (service-level access control applies)
- In production, use a proper key management system (AWS KMS, HashiCorp Vault) and set `RADISH_ENCRYPTION_KEY` to a secure 32-byte value
- The `lastChars` display field is stored in plaintext — set to 0 for maximum security

### Settings Field-Level Encryption

The `encryptedKey` type also works on individual fields within **Setting** values via the `fieldSchema` property. This lets you store complex configuration objects where only sensitive fields are encrypted:

```typescript
await settingService.set('stripe-config', {
  publishableKey: 'pk_live_abc123',
  secretKey: 'sk_live_xyz789',
  webhookSecret: 'whsec_abc'
}, {
  dataType: 'object',
  fieldSchema: {
    publishableKey: 'string',
    secretKey: 'encryptedKey',
    webhookSecret: 'encryptedKey'
  }
});
```

Non-sensitive fields stay readable; encrypted fields use the same AES-256-GCM implementation and keyring as `encryptedKey` entity fields. See [Settings & Encryption](../datalayer/settings.md) for full documentation.

## Example Entity with Various Field Types

```json
{
  "entities": {
    "Product": {
      "fields": {
        "name": {
          "type": "string",
          "required": true,
          "label": "Product Name",
          "search": true
        },
        "sku": {
          "type": "string",
          "required": true,
          "label": "SKU"
        },
        "price": {
          "type": "float",
          "required": true,
          "label": "Price"
        },
        "stock": {
          "type": "int",
          "default": 0,
          "label": "Stock Count"
        },
        "category": {
          "type": "enum",
          "values": ["electronics", "clothing", "food", "other"],
          "default": "other",
          "label": "Category"
        },
        "vendorId": {
          "type": "objectId",
          "ref": "Vendor",
          "optional": true,
          "label": "Vendor"
        },
        "tags": {
          "type": "string[]",
          "default": [],
          "label": "Tags"
        },
        "imageUrls": {
          "type": "string[]",
          "default": [],
          "label": "Product Images"
        },
        "releaseDate": {
          "type": "isoDate",
          "optional": true,
          "label": "Release Date"
        },
        "specs": {
          "type": "object",
          "optional": true,
          "label": "Specifications"
        },
        "isActive": {
          "type": "boolean",
          "default": true,
          "label": "Active Status"
        }
      }
    }
  }
}
```

## Next Steps

- [Entity Definitions](./entities.md)
- [Roles & Permissions](./roles-permissions.md)
- [Blueprint Examples](./examples.md)

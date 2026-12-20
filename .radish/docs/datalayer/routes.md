---
sidebar_label: 'Routes'
sidebar_position: 5
---

# HTTP Routes & API Standards

Radish CLI generates complete REST API endpoints with standardized request validation and response formats for all entities.

## Overview

For each entity in your blueprint, Radish generates:

```
.radish/lib/datalayer/routes/api/v1/
├── products/
│   ├── +server.ts                    # GET (list), POST (create)
│   ├── [id]/
│   │   ├── +server.ts                # GET (one), PATCH (update), DELETE
│   │   ├── increment/+server.ts      # PATCH (atomic increment)
│   │   ├── versions/+server.ts       # GET (version history) - if versioning enabled
│   │   └── revert/[version]/+server.ts  # POST (revert) - if full versioning
│   ├── bulk/+server.ts               # POST (bulk create with validation)
│   └── count/+server.ts              # GET (count)
```

**Standard endpoints:**
- `GET /api/v1/{plural}` - List entities
- `POST /api/v1/{plural}` - Create entity
- `POST /api/v1/{plural}/bulk` - Bulk create with validation
- `GET /api/v1/{plural}/{id}` - Get entity by ID
- `PATCH /api/v1/{plural}/{id}` - Update entity (partial update)
- `DELETE /api/v1/{plural}/{id}` - Delete entity
- `PATCH /api/v1/{plural}/{id}/increment` - Atomic increment numeric fields
- `GET /api/v1/{plural}/count` - Count entities

> **Note:** The service layer provides `archive()`, `restore()`, and `listArchived()` methods, but these are not exposed as HTTP endpoints. Use them from server-side code via the service layer.

**Entities without PATCH (update):** ApiKey (write-once), Setting (uses `set()`), LogMessage (append-only), IdempotencyKey (system-managed). All other entities — business and system — support partial update via PATCH.

### Routes that are not per-entity

Three endpoints exist outside the per-entity scaffold above, because they are not CRUD on a
collection:

| Route | When | |
|---|---|---|
| `GET /api/v1/me` | every app | The principal this request resolved to — type, id, roles, effective permissions, tenants. Takes no input |
| `GET /api/v1/me/profile` | Profile entity exists | The caller's Profile row, which **may be `null`** |
| `POST /api/v1/jobs/run` | every app | Runs a registered job handler by key, inheriting the metadata of the real `ScheduledJob` for that handler. See [Scheduled Jobs](./scheduled-jobs.md) |
| `POST /api/v1/media` | `features.fileUploads` | Upload. Raw body typed as the file (API clients) or multipart (browsers) — the difference matters, because SvelteKit's CSRF guard refuses a cross-origin multipart POST in production and allows it in dev. Validates the type and size, writes through a storage driver, records a `MediaAsset`. See [File Uploads](./media.md#uploading) |
| `GET /media/[id]` | `features.fileUploads` | **Not under `/api/v1`.** Verifies a bound token and streams the bytes server-side, so the storage location never reaches the browser |

`MediaAsset` also gets the standard per-entity routes — `GET /api/v1/media-assets` and the
rest — which return the row's metadata. **They do not return the file**, and they do not
return a usable URL: `MediaAsset.url` is only ever set by the `url` driver, and rendering it
would bypass every access check. The bytes come from `/media/[id]` and nowhere else.

Note the two media paths are deliberately different: `/api/v1/media` is the ingest API and
`/media/[id]` is a byte stream carrying a token in its query string, which is what an
`<img src>` can request.

### Bulk Create Endpoint

```http
POST /api/v1/{plural}/bulk
Content-Type: application/json
Authorization: Bearer <token>

{
  "records": [
    { "title": "Product A", "price": 19.99 },
    { "title": "Product B", "price": 29.99 }
  ],
  "validate": true,
  "preserveIds": false,
  "onError": "collect"
}
```

**Parameters:**

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `records` | `array` | (required) | Array of entity records to create |
| `validate` | `boolean` | `true` | Apply Zod schema validation to each record |
| `preserveIds` | `boolean` | `false` | Keep existing `_id` fields (for restores/migrations) |
| `onError` | `string` | `"collect"` | `"throw"` stops on first error, `"collect"` continues and collects errors |

**Response:**

```json
{
  "data": {
    "inserted": [
      { "id": "abc123", "title": "Product A", "price": 19.99 },
      { "id": "def456", "title": "Product B", "price": 29.99 }
    ],
    "errors": []
  }
}
```

**Permissions Required:** `system:admin`

## Who am I: `GET /api/v1/me`

The first call most API clients make, and the one that makes a 401 or a 403 debuggable from
outside the app. Takes **no input** — the subject is whatever `verify.ts` resolved, so there
is no id parameter and no way to ask about another principal.

```json
{
  "data": {
    "principalType": "user",
    "id": "668f1a2b3c4d5e6f7a8b9c0d",
    "roles": ["ORG_ADMIN"],
    "permissions": ["delivery:view:all", "delivery:edit:all", "..."],
    "tenants": ["664aa…"],
    "tenantId": "664aa…",
    "email": "someone@example.com",
    "displayName": "Someone",
    "authProvider": "local",
    "isActive": true
  }
}
```

`permissions` is the **effective** set — an API key's own list unioned with everything its
roles resolve to — because that is what a client debugging a 403 needs. An `api` principal
also gets `apiKeyId`, `scopes` and the `userId` it acts for, which is `null` for an unlinked
key.

`tenants` is present only when the app declares a tenancy boundary, and **an empty array is
the answer to "why is everything refusing me"**.

This is not `/api/v1/me/profile`. That returns the Profile entity, which is `null` for a user
who has never saved one; this returns identity and authorisation, which always exist for an
authenticated caller. For most of this project's life only `/me/profile` existed, so the bare
path 404'd.

## How a refusal is reported

| | |
|---|---|
| `401` | no credential was sent, or it did not resolve to a principal |
| `403` | a principal was resolved and is not allowed |

**The distinction is load-bearing and was wrong until 0.31.0 on one path.** A tenant-
partitioned entity refused an unauthenticated read with `403 "This entity is partitioned by
"orgId" and you belong to no tenant"` — which reads as an organisation-membership problem
and sends the reader to their org setup rather than to the missing `Authorization` header.

The cause is worth knowing, because the fix is not where it looks. The tenant partition is
applied **before** the four access layers, deliberately: the `hasViewAll` early return would
otherwise hand an admin every tenant's rows, so the boundary has to confine before any layer
widens. That means an anonymous caller reaches the partition before `requireSignedIn()` ever
runs. The ordering is correct; the diagnosis was not.

### Log level

A refusal is **not** a fault, and is logged as `Service refused` at `info`. Only `5xx`
reaches `error`.

Every unsuccessful service call used to log at `ERROR`, so any client that forgot a header —
or any bot probing the API — filled the error log with the access layers working exactly as
designed. An error log that is mostly correct refusals is one nobody reads.

A failure carrying **no** status is still treated as a fault, because a layer that catches
everything cannot tell a bug from a refusal; filing those under `info` is how a real fault
goes unseen. Validation failures are the exception that had to be named explicitly: a
`ZodError` carries no status of its own and is by far the most common failure a service sees,
so it is classified as `400` where the exception is caught.

The request error rate on `/admin/health` has always counted only `status >= 500`, so it was
never affected by this.

## Request Validation

All API endpoints automatically validate input using Zod schemas before processing. This ensures type safety and provides clear error messages for invalid data.

### Service Method Validation

Each service method validates its input parameters:

```typescript
// List/Query operations
list(input: unknown) → productCriteriaSchema.parse(input)
count(input: unknown) → productCriteriaSchema.parse(input)

// CRUD operations
create(input: unknown) → createProductSchema.parse(input)
update(id: string, input: unknown) → updateProductSchema.parse(input)
```

### Query Parameters

Standard query parameters are validated through entity criteria schemas:

```typescript
// Example valid query parameters
{
  "q": "search term",           // Text search
  "limit": 25,                  // Results per page (1-200)
  "cursor": "cursor_token",     // Pagination cursor (incompatible with sort)
  "status": "ACTIVE",           // Enum field filter
  "tags": ["tag1", "tag2"],     // Array field filter
  "authorId": "507f1f77...",    // ObjectId field filter
  "populate": "authorId,categoryId", // Reference population
  "includeArchived": false,     // Include archived items (default: false)
  "dateFrom": "2026-01-01",    // Records from this date (ISO format)
  "dateTo": "2026-06-30",      // Records up to this date
  "dateMonth": "2026-03",      // Records in a specific month (shorthand for dateFrom+dateTo)
  "dateField": "publishedAt",  // Target date field (default: createdAt)
  "skip": 20,                  // Offset-based pagination (alternative to cursor)
  "offset": 20,                // Alias for skip
  "fields": "name,price,status", // Field projection (comma-separated)
  "sort": {                     // Sort results (incompatible with cursor)
    "field": "createdAt",
    "direction": "desc",
    "collation": {              // Optional MongoDB collation
      "locale": "en",
      "strength": 2,
      "numericOrdering": true
    }
  }
}
```

## Field Projection

The `fields` parameter selects which fields to return, reducing payload size when you only need specific data.

### Usage

```bash
# List with projection — returns only name and price
GET /api/v1/products?fields=name,price,status

# Single item with projection
GET /api/v1/products/123?fields=name,price

# Combine with other query params
GET /api/v1/products?fields=name,price&status=published&sort=-price&limit=50
```

**Response with projection:**
```json
{
  "data": {
    "items": [
      { "id": "abc123", "name": "Widget", "price": 29.99, "status": "published" },
      { "id": "def456", "name": "Gadget", "price": 49.99, "status": "published" }
    ],
    "totalCount": 42,
    "page": 1,
    "totalPages": 3
  }
}
```

The `id` field is always included. Projection works with `populate` — projected referenced fields still expand when populated.

### Service-Level Projection

The same `select` array is available directly in TypeScript:

```typescript
const result = await productService.list({
  select: ['name', 'price'],
  limit: 100
});
```

## Reference Population

The `populate` parameter allows you to expand referenced entities in the response, avoiding additional API calls. This works for any field defined with a `ref` in your blueprint.

### Basic Population

```bash
# Single field population
GET /api/v1/books?populate=authorId

# Multiple fields (comma-separated)
GET /api/v1/books?populate=authorId,categoryId

# Also works on individual items
GET /api/v1/books/123?populate=authorId
```

**Response with population:**
```json
{
  "data": {
    "items": [{
      "id": "507f1f77bcf86cd799439011",
      "title": "The Great Book",
      "authorId": {
        "id": "607f1f77bcf86cd799439012",
        "name": "John Doe",
        "email": "john@example.com",
        "bio": "Bestselling author"
      },
      "categoryId": {
        "id": "707f1f77bcf86cd799439013",
        "name": "Fiction",
        "description": "Fiction books"
      }
    }]
  }
}
```

### Nested Population

You can populate references within references using dot notation:

```bash
# Populate book's author and the author's department
GET /api/v1/books?populate=authorId.departmentId

# Multiple nested paths
GET /api/v1/books?populate=authorId.departmentId,reviewerId.teamId
```

**Response with nested population:**
```json
{
  "data": {
    "items": [{
      "id": "507f1f77bcf86cd799439011",
      "title": "The Great Book",
      "authorId": {
        "id": "607f1f77bcf86cd799439012",
        "name": "John Doe",
        "departmentId": {
          "id": "807f1f77bcf86cd799439014",
          "name": "Literature Department",
          "head": "Jane Smith"
        }
      }
    }]
  }
}
```

### Advanced Population Formats

The populate parameter accepts multiple formats:

```javascript
// 1. String format (comma-separated)
?populate=authorId,categoryId

// 2. Array format (for programmatic use)
{
  populate: ["authorId", "categoryId"]
}

// 3. Configuration object (with depth control)
{
  populate: {
    paths: ["authorId.departmentId", "categoryId"],
    depth: 2  // Maximum nesting depth (1-5)
  }
}
```

### Population Notes

- **Performance**: Population adds database queries, so use judiciously
- **Permissions**: Populated entities respect the user's permissions - fields they cannot view will be filtered out
- **Circular References**: The system prevents infinite loops in circular references
- **Non-existent References**: If a referenced entity doesn't exist (deleted, etc.), the field returns `null`
- **Array References**: Works with array fields like `tagIds: objectId[]` - each item in the array gets populated

## Sorting

The `sort` parameter allows you to control the order of results:

### Basic Sorting

```bash
# Sort by field (ascending by default)
GET /api/v1/books?sort[field]=title&sort[direction]=asc

# Sort descending
GET /api/v1/books?sort[field]=createdAt&sort[direction]=desc
```

**JSON format (for programmatic use):**
```json
{
  "sort": {
    "field": "title",
    "direction": "asc"
  }
}
```

### Advanced Sorting with Collation

MongoDB collation controls how text is compared and sorted:

```json
{
  "sort": {
    "field": "title",
    "direction": "asc",
    "collation": {
      "locale": "en",           // Language locale
      "strength": 2,            // Case-insensitive (1=strict, 2=case-insensitive)
      "numericOrdering": true   // Natural number sorting (1, 2, 10)
    }
  }
}
```

### String Shorthand

For simple sorting, pass a string prefixed with `-` for descending:

```
GET /api/v1/products?sort=-createdAt     # Newest first
GET /api/v1/products?sort=title           # A-Z by title
```

This is equivalent to `sort[field]=createdAt&sort[direction]=desc` but more concise.

### Sorting Notes

- **Cursor Pagination**: When using custom sorting with a cursor, the cursor is ignored and results start from the first page (this allows users to change sorting without breaking pagination)
- **Default Sorting**: Without `sort`, results are sorted by `_id` (creation order)
- **Field Validation**: Sort field must exist in the entity schema
- **Performance**: Indexed fields sort faster - all `ref` and `filter` fields are auto-indexed
- **Collation**: Each entity has sensible default collation (case-insensitive, natural number ordering)

## Rate Limiting

> ### Not currently applied to generated routes
>
> This section described a control that does not run, and the correction is more useful than
> the description was. `handleRateLimit()` is composed into `core/hooks/index.ts` together
> with the telemetry, idempotency and auth middleware — and **nothing imports that module**.
> Your app's `src/hooks.server.ts` builds its own handle chain and never reaches for it. So:
>
> - **no automatic rate limiting on `/api/` routes**, at any tier;
> - **no `x-ratelimit-*` headers** on any response, so a client written to read them reads
>   nothing;
> - **no correlation IDs either**, for the same reason — `telemetryHandle` is composed in the
>   same unreferenced module, so `locals.correlationId` is always undefined. Service
>   instrumentation, the structured logger and the health endpoint are unaffected — those are
>   called from inside the services.
>
> **Idempotency was in this list and no longer is.** It is wired, through
> `withRequestIdempotency` called from the app's own hooks after auth rather than through the
> composed handle — see [Idempotency](#idempotency) below. It was the one of the four whose
> blocker could be answered: it activates only on a header, so wiring it changes nothing for
> callers who do not send one, and its key-space hazard is closed by scoping to a principal
> the hook has already resolved. Rate limiting's blocker is the address, which is a
> deployment question.
>
> **Why it has not simply been switched on.** `@sveltejs/adapter-node` resolves
> `getClientAddress()` to the socket address unless `ADDRESS_HEADER` is set, and the generated
> skeleton does not set it. Behind a reverse proxy every unauthenticated caller therefore
> shares one address, and the `auth` tier becomes 20 logins per minute for everyone at once —
> a self-inflicted outage on the endpoint that can least afford one. Authenticated tiers are
> fine, since they key on the principal. Wiring it correctly means deciding the address
> question first, and reaching existing apps means it cannot live only in the skeleton
> template, which each app owns once it edits it.
>
> Reported by ladybug, which found it by looking for the middleware in its own
> `hooks.server.ts` and not finding it.

The three explicit helpers **do** work, because a route calls them directly rather than
through hooks — see [Auth](./auth.md#5-rate-limiting):

| | |
|---|---|
| `rateLimit(event, configOrTier)` | check inside a handler; returns a `429` `Response` or `null` |
| `registerTier(name, config)` | name a reusable tier |
| `withRateLimit(config, handler)` | wrap a handler |

The defaults those tiers carry, for when the middleware is wired:

| Tier | Limit | Scope |
|------|-------|-------|
| `auth` | 20 req/min | `/api/v1/auth/*` |
| `api` | 100 req/min | Authenticated requests (per principal) |
| `public` | 60 req/min | Unauthenticated requests (per address) |

When a helper limits a request it returns `429 Too Many Requests` with a `retry-after`
header.

## Idempotency

A mutating request to an `/api/` route that carries an `Idempotency-Key` header is
deduplicated automatically. A duplicate within the TTL replays the original response with
`x-idempotent-replayed: true` instead of re-executing.

**Keyed to the principal.** Two callers presenting the same header with the same body get
separate entries, and an **anonymous caller is skipped entirely** — with no principal there is
nothing to scope the key to, and an unscoped entry is the hazard the scope exists to close.
Falling back to the address would not help, because behind a reverse proxy every anonymous
caller *is* one address.

### Wiring, and what an existing app has to do

One line in `src/hooks.server.ts`, **after `event.locals.auth` is set**:

```ts
import { withRequestIdempotency } from '@core/middleware/idempotency';
// ...
return withRequestIdempotency(event, resolve);   // was: return resolve(event)
```

A newly generated app has it. **An existing app does not**, because `src/hooks.server.ts` is
yours once you have edited it — regenerating the data layer gives you the function, and the
call is the one thing you add. `radish doctor` reports a hook that is missing it.

It has to be called after auth and not from a handle composed upstream: the generated
`core/hooks/index.ts` puts an idempotency handle *ahead* of auth, where there is no principal
to key on, which would leave every entry in one global key space. (Nothing imports that
module in any generated app, which is the only reason that never shipped.)

Costs nothing for traffic that does not use it — no header, a non-mutating method, or a path
outside `/api/` and it returns before reading a body or touching the database.

### From a custom route

A route outside `/api/` that authenticates its own callers invokes it directly, and **must
pass a scope**:

```ts
import { withIdempotency } from '@core/middleware/idempotency';

export const POST: RequestHandler = async (event) => {
  const client = await authenticateClientKey(event);   // your own auth, FIRST
  return withIdempotency(event, { scope: client.id }, async () => {
    const report = await createReport(event, client);
    return json({ data: report }, { status: 201 });
  });
};
```

| | |
|---|---|
| `withIdempotency(event, { scope }, handler)` | check, run, cache. `scope` is required |
| `handleIdempotency(event, { scope?, anyPath? })` | the check alone, for a route that caches by hand. `anyPath` skips the `/api/` guard |
| `cacheIdempotencyResponse(event, response)` | the other half, through **the same `event`** |

**Why `scope` is required in the wrapper and optional in the hook.** The stored key used to
be the raw header value in one global space, so a caller presenting no credential who sent
the same `Idempotency-Key` with an identical body got the first caller's cached 2xx replayed
— created record id and URL included. The hook can omit a scope because it runs behind
`authHandle`; a route doing its own auth runs *before* anything has been established, so the
key must carry the principal it just verified. Pass a client key id, a user id, a tenant id —
whatever your route authenticated.

`method` and `path` are folded into the stored key too. They were recorded on the row from the
beginning and matched on by nothing, so the same key sent to a different endpoint with a
matching body replayed the first endpoint's response.

**Pass the same `event` to both calls.** `handleIdempotency` stashes the composed key on it
and `cacheIdempotencyResponse` reads it back; a second event caches nothing and leaves a
`processing` row that answers `409` to every retry until it expires. `withIdempotency` exists
so that cannot be got wrong.

The protocol is unchanged: `409` while a duplicate is in flight (including one whose body
differs — the request is genuinely still running), `422` once it has completed and the same
key arrives with a different body, `x-idempotent-replayed: true` on a replay, and only a 2xx
is cached — a failure deletes the row so the key can be retried.

`IdempotencyKeyService.list({ key })` works now; the criteria schema had no `key` filter, so
reading a key back meant going to the model.

### Rate limiting the same way

`rateLimit(event, tier, { key })` and
`withRateLimit(tier, handler, { key: (event) => … })` take an explicit bucket, for a route
that limits per client key rather than per principal or per address. The wrapper's is a
function because it is built once at module scope and the identifier belongs to the request.

Without it, a route whose callers all arrive through one reverse proxy shares a single bucket
and looks correct until it is busy.

## Public Origin

What the app believes its own public URL is. `core/util/public-url.ts` owns it, and it has
**two readers that behave differently on purpose**:

| | behaviour | for |
|---|---|---|
| `absoluteUrl(path)` | reads the environment and **throws** rather than guess | a link built with no request to trust — a password reset mail |
| `linkOrigin(url)` | prefers the environment, **falls back to the request** in hand | a link built during an authenticated request — an invitation |

`ORIGIN` is the name to set. `PUBLIC_URL` and `APP_URL` are still honoured, because deployed
apps already set them, and `configuredOriginSource()` reports which one answered.

### Why the reset link may not trust the request

`@sveltejs/adapter-node` derives a request's origin from the request itself when `ORIGIN` is
unset, so behind a TLS-terminating proxy the app concludes it is served over `http://` on
whatever host the hop presented.

A password reset request is **unauthenticated**, so its `Host` header is chosen by whoever
sent it. A link built from that header mails an attacker's domain to the victim's inbox with
a live reset token on the end. So `absoluteUrl()` throws when nothing is configured, and
nothing is sent — a refused mail is a far better outcome than a poisoned one.

An invitation is the opposite case: reaching that code path means being the authenticated
inviter, host poisoning buys nothing, and the request fallback is what makes the link work
in development where the dev server's port moves.

> **Set `ORIGIN` in production.** Without it, password reset mails fail rather than send.

## Correlation IDs

Every API response includes an `x-correlation-id` header — a UUID that traces the request through middleware, services, and telemetry. If the inbound request already has an `x-correlation-id` header (e.g., from an API gateway or load balancer), it is preserved.

Use correlation IDs for:
- Tracing a request across service boundaries
- Filtering logs for a specific request
- Debugging errors reported by end users

## Response Envelopes

All API responses use standardized envelope formats for consistency and better error handling.

### Success Responses

All successful responses are wrapped in a `data` envelope:

```json
{
  "data": {
    // Actual response content here
  }
}
```

**Examples:**

```json
// Single item
{
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "title": "Example Product",
    "status": "ACTIVE",
    "createdAt": "2024-01-15T10:30:00Z"
  }
}

// List response
{
  "data": {
    "items": [
      { "id": "507f...", "title": "Item 1" },
      { "id": "608a...", "title": "Item 2" }
    ],
    "nextCursor": "eyJpZCI6IjYwOGE..."
  }
}

// Count response
{
  "data": 42
}
```

### Error Responses

All error responses follow a consistent structure:

```json
{
  "error": {
    "message": "Human-readable error description",
    "code": "MACHINE_READABLE_ERROR_CODE",
    "details": {
      // Optional additional error details
    }
  }
}
```

## Error Codes Reference

### Client Errors (4xx)

| Code | HTTP Status | Description | Example |
|------|-------------|-------------|---------|
| `VALIDATION_ERROR` | 400 | Input validation failed | Invalid email format, missing required field |
| `BUSINESS_RULE_VIOLATION` | 400 | Business logic constraint violated | Cannot delete system role |
| `OWNER_REQUIRED` | 400 | Owner ID required for operation | Admin creating entity without ownerId |
| `INVALID_OPERATION` | 400 | Operation not allowed in current state | Cannot archive already archived item |
| `UNAUTHORIZED` | 401 | Authentication required | Missing or invalid auth token |
| `FORBIDDEN` | 403 | Access denied | Insufficient permissions for operation |
| `NOT_FOUND` | 404 | Resource not found | Entity ID doesn't exist |
| `CONFLICT` | 409 | Resource conflict | Unique constraint violation |
| `RATE_LIMITED` | 429 | Too many requests | Rate limit exceeded |
| `UNPROCESSABLE_ENTITY` | 422 | Valid data but unprocessable | External service dependency failed |

### Server Errors (5xx)

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `INTERNAL_ERROR` | 500 | Internal server error |
| `SERVICE_UNAVAILABLE` | 503 | Service temporarily unavailable |

## Error Response Examples

### Validation Error

```json
{
  "error": {
    "message": "Validation failed",
    "code": "VALIDATION_ERROR",
    "details": {
      "fieldErrors": {
        "email": ["Invalid email format"],
        "age": ["Expected number, received string"]
      },
      "formErrors": []
    }
  }
}
```

### Permission Error

```json
{
  "error": {
    "message": "Access denied",
    "code": "FORBIDDEN"
  }
}
```

### Business Rule Violation

```json
{
  "error": {
    "message": "Cannot delete system role",
    "code": "BUSINESS_RULE_VIOLATION",
    "details": {
      "roleKey": "ADMIN",
      "isSystem": true
    }
  }
}
```

### Not Found Error

```json
{
  "error": {
    "message": "Resource not found",
    "code": "NOT_FOUND"
  }
}
```

## Generated Error Utilities

Radish generates error utilities for consistent error handling:

```typescript
import { createError, ErrorCodes, isAppError } from '@generated/datalayer/core/util/errors';

// Create specific errors
throw createError.validation('Invalid email format', {
  fieldErrors: { email: ['Invalid format'] }
});

throw createError.forbidden('Access denied');
throw createError.notFound('Product not found');
throw createError.businessRule('Cannot delete system role', { roleKey: 'ADMIN' });

// Check error types
if (isAppError(error)) {
  console.log(error.code); // ErrorCodes.FORBIDDEN
  console.log(error.status); // 403
  console.log(error.details); // Additional details
}
```

## Client Integration

### TypeScript Client

```typescript
import type { Product, CreateProduct, ProductCriteria } from '@generated/datalayer/contracts';

// Define response types
interface ApiResponse<T> {
  data: T;
}

interface ApiError {
  error: {
    message: string;
    code: string;
    details?: any;
  };
}

type ProductListResponse = ApiResponse<{
  items: Product[];
  nextCursor?: string;
}>;

type ProductResponse = ApiResponse<Product>;

// API client
async function listProducts(
  criteria: ProductCriteria
): Promise<{ items: Product[]; nextCursor?: string }> {
  const params = new URLSearchParams();

  if (criteria.q) params.append('q', criteria.q);
  if (criteria.limit) params.append('limit', String(criteria.limit));
  if (criteria.cursor) params.append('cursor', criteria.cursor);
  if (criteria.populate) params.append('populate', criteria.populate);

  const response = await fetch(`/api/v1/products?${params}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });

  if (!response.ok) {
    const { error } = await response.json() as ApiError;
    throw new Error(error.message);
  }

  const { data } = await response.json() as ProductListResponse;
  return data;
}

async function createProduct(input: CreateProduct): Promise<Product> {
  const response = await fetch('/api/v1/products', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(input)
  });

  if (!response.ok) {
    const { error } = await response.json() as ApiError;
    throw new Error(error.message);
  }

  const { data } = await response.json() as ProductResponse;
  return data;
}
```

### Error Handling Pattern

```typescript
async function handleApiCall<T>(
  request: () => Promise<Response>
): Promise<T> {
  try {
    const response = await request();
    const data = await response.json();

    if (!response.ok) {
      const error = data.error;

      switch (error.code) {
        case 'VALIDATION_ERROR':
          // Show field-level validation errors
          showValidationErrors(error.details.fieldErrors);
          break;

        case 'UNAUTHORIZED':
          // Redirect to login
          redirectToLogin();
          break;

        case 'FORBIDDEN':
          // Show access denied message
          showAccessDenied();
          break;

        case 'NOT_FOUND':
          // Show 404 page or message
          show404();
          break;

        default:
          // Show generic error message
          showError(error.message);
      }

      throw new Error(error.message);
    }

    // Success - unwrap data envelope
    return data.data;
  } catch (error) {
    console.error('API call failed:', error);
    throw error;
  }
}

// Usage
const products = await handleApiCall<{ items: Product[]; nextCursor?: string }>(
  () => fetch('/api/v1/products', {
    headers: { 'Authorization': `Bearer ${token}` }
  })
);
```

### React Hook Example

```typescript
import { useState, useEffect } from 'react';
import type { Product, ProductCriteria } from '@generated/datalayer/contracts';

function useProducts(criteria: ProductCriteria) {
  const [data, setData] = useState<{ items: Product[]; nextCursor?: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    async function fetchProducts() {
      try {
        setLoading(true);
        const params = new URLSearchParams();

        if (criteria.q) params.append('q', criteria.q);
        if (criteria.limit) params.append('limit', String(criteria.limit));

        const response = await fetch(`/api/v1/products?${params}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) {
          const { error } = await response.json();
          throw new Error(error.message);
        }

        const { data } = await response.json();
        setData(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, [criteria.q, criteria.limit]);

  return { data, loading, error };
}

// Component usage
function ProductList() {
  const { data, loading, error } = useProducts({ limit: 20 });

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <ul>
      {data?.items.map(product => (
        <li key={product.id}>{product.title}</li>
      ))}
    </ul>
  );
}
```

## SvelteKit Integration

```typescript
// src/routes/products/+page.server.ts
import { ProductService } from '@generated/datalayer/services';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
  const service = new ProductService(locals.auth);

  const result = await service.list({
    q: url.searchParams.get('q') || undefined,
    limit: 20,
    populate: 'categoryId'
  });

  return {
    products: result.items,
    nextCursor: result.nextCursor
  };
};
```

## Fastify Integration

```typescript
import Fastify from 'fastify';
import { productRoutes } from '.radish/lib/datalayer/routes/api/v1/products';

const fastify = Fastify();

// Register generated routes
fastify.register(productRoutes, { prefix: '/api/v1' });

await fastify.listen({ port: 3000 });
```

## Troubleshooting

### 400 VALIDATION_ERROR

**Cause:** Input data doesn't match the schema.

**Solution:**
- Check `error.details.fieldErrors` for specific field issues
- Verify required fields are provided
- Ensure field types match (string, number, etc.)
- Use Schema suffix imports: `createProductSchema.parse(input)`

### 401 UNAUTHORIZED

**Cause:** Missing or invalid authentication token.

**Solution:**
- Include `Authorization: Bearer <token>` header
- Verify token hasn't expired
- Check token was obtained from `/api/v1/auth/login`

### 403 FORBIDDEN

**Cause:** User lacks required permissions.

**Solution:**
- Check user's roles: `GET /api/v1/auth/me`
- Verify user has appropriate permissions for the operation
- Review role definitions in `{app}.roles.json`

### 404 NOT_FOUND

**Cause:** Entity with given ID doesn't exist.

**Solution:**
- Verify the ID is correct
- Check if entity was deleted or archived
- Use `includeArchived=true` if searching for archived items

## Best Practices

### 1. Always Use Type-Safe Contracts

```typescript
// ✅ Good - Type-safe with validation
import { createProductSchema } from '@generated/datalayer/contracts';
import type { CreateProduct } from '@generated/datalayer/contracts';

const input: CreateProduct = { ... };
const validated = createProductSchema.parse(input);

// ❌ Bad - No type safety
const input = { ... };
fetch('/api/v1/products', { body: JSON.stringify(input) });
```

### 2. Handle Errors Consistently

```typescript
// ✅ Good - Comprehensive error handling
try {
  const { data } = await response.json();
  return data;
} catch (error) {
  if (error.code === 'VALIDATION_ERROR') {
    // Show field errors
  } else if (error.code === 'FORBIDDEN') {
    // Handle permission denied
  }
}
```

### 3. Use Pagination

```typescript
// ✅ Good - Paginated requests
const result = await service.list({ limit: 20, cursor: nextCursor });

// ❌ Bad - Fetching all data
const result = await service.list({ limit: 999999 });
```

### 4. Populate Sparingly

```typescript
// ✅ Good - Only populate what you need
?populate=authorId

// ❌ Bad - Over-populating
?populate=authorId.departmentId.managerId.officeId
```

## Next Steps

- [API Integration Guide](../guides/api-integration.md) - External client setup, API keys, querying examples
- [Contracts](./contracts.md) - Schema definitions for validation
- [Services](./services.md) - Service layer API
- [Authentication](../datalayer/auth.md) - Auth & permissions
- [Metadata](./metadata.md) - Runtime schema introspection

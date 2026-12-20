# File Uploads and Gated Media

Enabled by `features.fileUploads` in `app.json` — or by `features.cms`, which implies it.

```json
{ "features": { "fileUploads": true } }
```

That emits the `MediaAsset` entity, `core/media/store.ts`, `core/media/access.ts`,
`core/media/publish.ts`, `POST /api/v1/media` and `GET /media/[id]`.

## The shape in one paragraph

An upload goes to `POST /api/v1/media`, which validates it, writes the bytes through a
**storage driver** and records a `MediaAsset` row. Nothing ever renders `asset.url`. A page
that has legitimately read a record calls `mediaHref()` to mint a short-lived, bound token
and renders `/media/<id>?t=…`; that route verifies the token and streams the bytes
server-side, so the storage location never reaches the browser.

## Why `asset.url` must not be rendered

While the storage location is directly fetchable, **every access check upstream is
decorative** — it decides who learns the link, never who can read the bytes. Stripping a
restricted field from a read response hides the reference and protects nothing: an
attachment on a private record, fetched by its stored URL with no credentials, returns the
file. This was verified in a production app by downloading a private post's attachment with
no session at all.

So `MediaAsset.url` carries that warning in its own field description, which the contract
generator turns into JSDoc, and the generated route is the only reader.

## Storage drivers

| Driver | Bytes live | Status |
|---|---|---|
| `local` | `MEDIA_ROOT`, default `./var/media` | **default** |
| `url` | wherever the row's `url` points | read-only |
| `s3` | an object store | **declared, not implemented** |

`url` is not a special case — it is the driver for every row written before the storage
port existed, which carries a `url` and no `storageKey`. Keeping it as a driver is what
lets one route serve both.

`s3` currently refuses with a message naming `/admin/integrations`, loudly rather than
falling back to `local`. A silent fallback would write an app's uploads to a container
filesystem while its operator believed they were in a bucket, and the difference only
becomes visible when the container is replaced and the files are gone.

### The media root is deliberately not under `static/`

`static/` is a **build-time** directory: `node build` serves a snapshot taken at build, so
a file written there afterwards is not served by the static handler at all. Every app that
wrote its own upload endpoint discovered this and wrote a `/uploads/[...path]` route to
read the files back.

More importantly, in **development** Vite does serve `static/`, so uploads kept there are
readable at `/uploads/...` with no token on a developer's machine and gated in production.
A security control that is absent in dev and present in prod is one nobody exercises.

The generated `Dockerfile` creates `var/media` and `docker-compose.yml` mounts the
`app_media` volume at it. **Check this on an existing deployment**: of six apps surveyed
before this landed, none mounted a volume where its uploads were written, so every
uploaded file was lost when the container was replaced.

### Size limits come in pairs

`MEDIA_MAX_BYTES` defaults to 10MB, which is deliberately the same number the generated
`docker-compose.yml` sets for `BODY_SIZE_LIMIT`.

**`@sveltejs/adapter-node` defaults to 512KB** and rejects a larger body before any handler
runs. Raising one and not the other means uploads fail at a size neither number explains —
one app shipped exactly that and recorded the result as "uploads over 512KB were silently
rejected". Raising `MEDIA_MAX_BYTES` above `BODY_SIZE_LIMIT` achieves nothing.

## Uploading

Two request shapes, and **which one you want depends on whether you are a browser.**

### From an API client — raw body, typed as the file

```
POST /api/v1/media?filename=diagram.png&alt=Architecture%20diagram
Authorization: Bearer rk_...
Content-Type: image/png

<the bytes>
```

```bash
curl -X POST "$APP/api/v1/media?filename=diagram.png&alt=Architecture" \
  -H "Authorization: Bearer rk_..." \
  -H "Content-Type: image/png" \
  --data-binary @diagram.png
```

`filename`, `alt`, `entityType`, `entityId` and `field` go in the query string. The
`Content-Type` is the file's own type — the same claim a multipart part makes — and it is
what the allow-list is checked against and what the stored extension comes from.

### From a browser — multipart

```
POST /api/v1/media
Content-Type: multipart/form-data

file        required   the bytes
alt         optional   alt text (translatable on the row)
entityType  optional   the record this asset is attached to, e.g. "Note"
entityId    optional
field       optional   the field on that record holding it
```

This is what the admin media library's form action posts and what a
`<form enctype="multipart/form-data">` on one of this app's own pages posts. A browser sends
`Origin` automatically, so it is the shape that just works there.

### Why a multipart upload from `curl` returns 403 in production and 201 in dev

SvelteKit refuses any **cross-origin** `POST` whose content type is a form type, and
`multipart/form-data` is one:

```
403  Cross-site POST form submissions are forbidden
```

Three things make this expensive to diagnose:

- The check runs in `respond.js` **before routing and before `handle`**, so no route, hook
  or per-endpoint setting can intervene.
- The whole block is wrapped in `if (!__SVELTEKIT_DEV__)`. **A dev server accepts the exact
  request a production build refuses**, so every local check of a multipart upload is
  structurally incapable of seeing the failure.
- The message names form submissions to a caller that sent an API request, and names nothing
  it can act on. Adding `-H "Origin: https://yourapp.example"` turns the same request into a
  `201`, which is why this looks like a client bug for a while.

The guard is right about browsers and wrong about this caller. It exists for **ambient**
credentials: any page on any origin can submit a form to any other origin and the browser
attaches the cookies. A bearer token is not ambient — a cross-site page cannot set
`Authorization` — so for that caller the check blocks the legitimate request and protects
nothing in it.

**The raw-body shape is not a bypass.** An HTML form can only ever send
`application/x-www-form-urlencoded`, `multipart/form-data`, `text/plain` or SvelteKit's own
`application/x-sveltekit-formdata`; anything else requires `fetch`/XHR and a CORS preflight
this app does not answer. The CSRF surface *is* that list, and a body typed `image/png` is
outside it by construction. `text/plain` is the one accepted type that is on it, so a
plain-text upload has to come as multipart.

**Do not set `csrf.trustedOrigins: ['*']`** (formerly `checkOrigin: false`) to fix this. It
removes the protection from every cookie-authed form POST in the app — which is most of them
— to accommodate callers the guard was never about. The generated skeleton leaves `csrf`
unset deliberately.

### The response

Returns `201` with the standard `data` envelope:

```json
{
  "data": {
    "id": "668f1a2b3c4d5e6f7a8b9c0e",
    "href": "/media/668f1a2b3c4d5e6f7a8b9c0e?t=...",
    "filename": "diagram.png",
    "mimeType": "image/png",
    "size": 48213,
    "checksum": "…",
    "category": "image"
  }
}
```

The `href` is ready to render and is **bound to the uploader** — it is not a permanent link
and there is no permanent link. Content that others will read needs its own href minted
when *they* read the owning record.

**Who may upload is decided by `MediaAssetService.create()`** — that is, by the app's own
`mediaasset:create` permission in `roles.json`. There is no rule invented in the endpoint.
An app whose users upload their own images grants that permission to the role those users
hold:

```json
{ "USER": { "permissions": ["mediaasset:create"] } }
```

### Who may read, and the one permission that still does not do what it looks like

`MediaAsset` is declared **`ownership: "user"`**. It is an ordinary owned entity: every asset
carries an `ownerId`, stamped by `MediaAssetService` from the principal that uploaded it, and
the ownership layer works on it exactly as it does on your own entities.

**So `mediaasset:view:own` gives a signed-in caller their own library.** Grant
`["mediaasset:create", "mediaasset:view:own"]` and that is what you get — the pair this page
recommended for a long time while it was inert, because `MediaAsset` used to be
`ownership: "system"` and the system-entity service has no ownership layer at all. If you are
reading a note from before v0.33.0 saying `view:own` confers nothing, that was true and is
not any more.

| Grant | What the caller gets |
|---|---|
| `mediaasset:create` | can upload; owns what they upload |
| `mediaasset:view:own` | lists and reads their own assets. **This is the personal library** |
| `mediaasset:edit:own` | can change `alt` on their own assets, and nothing else (see below) |
| `mediaasset:delete:own` | can delete their own assets, bytes included |
| `mediaasset:view:all` | reads every asset in the app — see the tenancy warning below |

**`alt` is the only field an update can change.** Everything else — `storageKey`,
`storageDriver`, `url`, `mimeType`, `filename`, `size`, `checksum`, `category` — is
`expose: { create: true, update: false }`, set at ingest from the validated upload, as are
`entityType`/`entityId`/`field`. This is not tidiness. A PATCH that repointed `storageKey`
would leave the row describing bytes it does not account for, and `/media/<id>` would then
serve those bytes under the caller's own ownership: an arbitrary-read primitive out of a
field that looks like bookkeeping. `ownerId` is a *system* field, so it is absent from the
create and update contracts by construction — there is no way to PATCH an asset into somebody
else's library, and no exclusion list anyone has to remember to maintain.

**`mediaasset:view:all` is not scoped to a tenant.** `MediaAsset` carries no reference to the
tenancy boundary, so `MediaAssetService` does not override `getTenantField()` and
`applyTenantPartition()` is a no-op on it. In a multi-tenant app the list is **global**, and
`/api/v1/mediaAssets` is a generated route, so it is reachable over HTTP.

> Read "admins manage media" as `mediaasset:*:all` on an organisation-admin role and **every
> org admin can read every other organisation's uploads.** Nothing in the generated output
> says so. This is the one to get right.

Per-user ownership does not help with this: it is narrower than per-tenant, so it gives a
personal library and says nothing about `:all`. Partitioning `MediaAsset` is not implemented —
it needs the boundary reference on the row and existing assets carry none, so it has to behave
as `tenancy: "optional"` first. Until then, treat `mediaasset:view:all` as an app-wide grant
and scope media reads in your own code if you need a per-organisation library.

#### What a personal library shows

**It shows assets attached to records the caller can no longer edit.** That is the deliberate
reading: the library answers "files I uploaded", and losing access to a note does not
un-upload the file you put in it. The *bytes* are a separate gate — `/media/[id]` wants a
token minted where the record was read. If you need "visible only while you can still see the
record", that is an app-level check against `entityType`/`entityId`, not something the
ownership layer will give you.

#### Deleting

`remove()` is the hard delete and removes the bytes with the row. It is gated on
`mediaasset:delete:all`, or `delete:own` plus ownership.

> **Upgrading from before v0.33.0:** this used to require `system:admin`, because
> `MediaAsset` was a system entity. An app whose administrators hold platform authority but
> not the media permissions will need `mediaasset:delete:all` added in `roles.json`.

#### Upgrading an app that already has assets

`MediaAsset` was `ownership: "system"` with a per-user `scope` on `uploadedBy` before v0.33.0.
Three things to do, in this order.

**1. Back-fill the owner.** Existing rows carry `uploadedBy` and no `ownerId`. They read and
update fine without it — `required` is enforced on insert, and the repo updates through
`findOneAndUpdate`, which does not run validators — but they belong to nobody, so `view:own`
will not return them. Write `migrations/backfill-media-owner.json`:

```json
{
  "version": "backfill-media-owner",
  "description": "MediaAsset.uploadedBy -> ownerId",
  "changes": [
    {
      "action": "backfill",
      "entity": "MediaAsset",
      "autoMigratable": true,
      "description": "Copy uploadedBy into ownerId for assets uploaded before v0.33.0",
      "operation": {
        "collection": "mediaassets",
        "type": "updateMany",
        "filter": { "ownerId": { "$exists": false }, "uploadedBy": { "$ne": null } },
        "update": [{ "$set": { "ownerId": { "$toString": "$uploadedBy" } } }]
      }
    }
  ]
}
```

`$toString`, because `ownerId` is a `String` on the model and `uploadedBy` was an `objectId` —
copying it raw leaves a BSON ObjectId where the ownership layer compares strings, which
matches nothing and looks exactly like the back-fill not having run. Then `radish migrate up`.

Assets uploaded with no `uploadedBy` at all stay ownerless. Decide deliberately whether those
belong to an administrator or to nobody; there is no right default.

**2. Grant the permissions.** Under the scope, `mediaasset:create` alone gave a caller their
own library — Layer 3 filtered with no `view:` permission involved. The ownership layer is
RBAC-gated, so add `mediaasset:view:own` to any role that should see its own uploads, and
`mediaasset:delete:all` to any role that administers media and previously relied on
`system:admin`.

**3. Drop `uploadedBy` from your own blueprint.** If your app extends `MediaAsset` and
restates `uploadedBy` — which the recipe in this file used to require — remove it. Leaving it
keeps an ordinary blueprint field in the update contract, which is the hole the ownership
model closes: a caller holding `edit:own` can PATCH it. `extends` needs at least one field, so
replace it with something your app actually adds, or drop the extension entirely.

#### Filtering by owner in app code

`ownerId` is in the criteria schema and indexed:

```ts
const mine = await new MediaAssetService(auth).list({ ownerId: callerId });
```

Note what that does and does not buy: the filter is a convention in your code, not a boundary
— a role holding `view:all` can simply drop it, and `view:all` reads every tenant's uploads.
Prefer `view:own`, which is the boundary.

See [Access Control](./access-control.md#builtin-entities-and-tenancy) for why builtins are
not partitioned, The open design question — giving system entities an ownership
layer keyed on a declared owner field — is registered in the generator's own issue log, not
here.

### Accepted types

| | |
|---|---|
| Images | JPEG, PNG, GIF, WebP, AVIF — served `inline` |
| Documents | PDF — served `inline` |
| Data payloads | `text/plain`, `text/csv`, `text/markdown`, `application/json` — served `attachment` |

`MEDIA_ALLOWED_TYPES` overrides the list, comma-separated.

**`Content-Disposition` is decided from the validated MIME type**, in `dispositionFor()`,
not from the request — so no call site can ask for a text payload to be rendered inline.

#### Why HTML and SVG are excluded and the text types are not

The line that matters is **whether the browser will execute the content**, and it is *not*
the same line as "author-supplied". Conflating the two is what kept the data payload types
off this list at first.

`text/html`, `image/svg+xml` and friends run script in this app's origin. They are not
storable and not servable, and **`Content-Disposition: attachment` is not a substitute** —
it takes one future code path serving the same bytes inline to undo it. A separate origin
is the only real answer for those.

`text/csv`, `text/markdown`, `application/json` and `text/plain` execute nothing. Served
with `X-Content-Type-Options: nosniff`, which this route sets unconditionally, a browser
cannot reinterpret them as HTML either. They are safe from this origin, and `attachment` is
sent because it is the behaviour a reader wants from a data payload — not because it is
load-bearing.

### The stored extension never comes from the filename

The extension is derived from the **validated MIME type**. Taking it from the uploader's
name lets a caller send `Content-Type: image/png`, which passes any allow-list, with a name
of `pwn.svg` — the file is written as `.svg` and served back as `image/svg+xml`, which is
script execution on your origin.

`MediaAsset.filename` keeps the uploader's name as a **display label only**. The real name
is `storageKey`.

## Rendering: tokens are minted where the record is read

```ts
import { mediaHref } from '@core/media/access';

export const load = async ({ locals, params }) => {
  const auth = requireUser(locals);
  const post = await new PostService(auth).get(params.id);   // access decided HERE
  const viewerId = locals.auth.principal.id;
  return { post, coverHref: post.coverId ? mediaHref(post.coverId, viewerId) : null };
};
```

The token is minted at the point of an **authorised read**, not re-derived at fetch time,
for two reasons:

- Re-deriving would mean a reverse search over every media-referencing field on every
  entity, per image, to answer "may this viewer see the record this belongs to". One app
  measured that at 19 fields across 11 entities.
- **Field granularity falls out for free.** A field stripped by access control yields no
  asset id, so no token is ever minted — and the record-level question never has to be
  asked. That is the right granularity: a conversation readable by all its participants may
  still carry an attachment only its owner should see.

The `/media/[id]` route makes **no access decision of its own**. It cannot: it knows an
asset id and nothing about what the asset belongs to. Every verification failure returns
the same 403, because distinguishing expired from wrong-viewer from bad-signature tells an
attacker which half of a guess was right.

### Two bindings

```ts
mediaHref(assetId, viewerId)                              // viewer-bound (default)
mediaHref(assetId, recordBinding('Note', note.id))        // record-bound
```

**Viewer-bound** is the default and the stronger of the two: the token works for one
principal and nobody else, so pasting the URL into a group chat gives the recipient a 403
rather than the file.

**Record-bound** exists for one concrete situation: content rendered inside a sandboxed
iframe. A frame with `sandbox` and no `allow-same-origin` has an **opaque origin**, so its
subresource requests are third-party for cookie purposes and the session cookie is not
sent. Every image inside such a frame resolves to an anonymous viewer, *including the
author's own*. Viewer binding cannot work there, and minting an anonymous-bound token for a
private record's image is strictly worse, because it then works for everybody.

A record-bound token is **a short-lived bearer capability, and calling it anything else
would be dishonest**. The route cannot tie it to the requester — inside that frame there is
no requester identity to tie it to — so anyone holding the URL can fetch that one asset
until it expires. What it does guarantee:

- whoever has the URL got it from a record they were allowed to read,
- it covers that one asset and no other,
- forwarding it is bounded by the TTL rather than being permanent,
- and the route checks the asset's own `entityType`/`entityId` against the binding, so a
  token minted for one record cannot cover an asset belonging to another.

That is a far smaller exposure than the stored storage URL, which never expires and covers
everything. Use viewer binding anywhere a principal can be established.

### A third case: an asset that is public because its record is

Viewer binding needs a viewer and record binding expires, so **neither fits a public share
tier** — a page anyone can open with no account, which is the tier people actually use to
send something to a fabricator or a relative. An `anonymous`-bound token is worse than
useless there: it works for everybody *and* still expires, so a link handed out three weeks
ago is dead. Minted long-lived to survive that, the HMAC stops meaning anything and only
implies a gate that is not there.

What a public share needs is **stable, revocable and unguessable**, and an HMAC token is
none of those by construction — it is derived, so revoking one means rotating the secret
for every asset at once, and it is time-bounded on purpose.

So a published asset carries a **stored capability** instead:

```ts
import { publishMedia, unpublishMedia, unpublishMediaFor } from '@core/media/publish';

// When the record becomes public:
const href = await publishMedia(asset.id);     // → /media/<id>?k=<32 random bytes>

// When it stops being public:
await unpublishMedia(asset.id);
await unpublishMediaFor('Note', note.id);      // every asset attached to the record
```

`MediaAsset.publicKey` holds the capability. Its **presence is the public state** — there is
no second `visibility` field that could disagree with it. The field is `internal`, so it is
loaded by server code with `.select('+publicKey')` and never appears in a read response:
handing the capability to anyone who can read the row would defeat storing one.

`publishMedia()` is **idempotent** — an already-published asset keeps its key, so editing a
record does not break links already in circulation.

#### Why a key, rather than serving `/media/<id>` ungated

Because a public share tier is usually an **unguessable link**, not a listed page. Serving
the bytes off a bare id would make the asset weaker than the record carrying it: ids are
semi-guessable and often already known, so anyone enumerating them could pull images out of
unlisted records without ever holding the share link. The key makes the asset exactly as
guessable as the record, which is the right relationship.

#### What publishing does not do

- **It makes no access decision.** Like `mediaHref()`, it is called by code that has already
  decided — "may these bytes be public" is a question about the record, and this module
  knows an asset id.
- **Nothing cascades.** Making a record private does not make its assets private; the port
  cannot know what any given entity means by "published". `unpublishMediaFor(entityType,
  entityId)` is the call to make from that code path, and the `(entityType, entityId)` index
  exists for it.
- **Revocation is immediate at the origin and not instant everywhere.** A `?k=` read is
  `Cache-Control: public, max-age=3600`, because the capability is in the URL and a shared
  cache keyed on the full URL can only return it to someone who already holds the key. A
  longer `immutable` would be correct about the bytes — the key is random and the content
  never changes — and wrong about revocation, since `unpublishMedia()` cannot reach a copy a
  CDN is already holding. An hour is the compromise.

| | viewer-bound | record-bound | published |
|---|---|---|---|
| URL | `?t=` | `?t=` | `?k=` |
| needs a principal | yes | no | no |
| expires | 15 min | 15 min | never |
| stable across reads | no | no | **yes** |
| revocable | n/a (short) | n/a (short) | **yes, by clearing the key** |
| shared-cacheable | no | no | **yes** |

### Attaching assets to a record

`entityType`, `entityId` and `field` are what a record-bound token is checked against, and
what lets a record ask for the assets attached to it — which is what a gallery or carousel
needs:

```ts
const assets = await new MediaAssetService(auth).listAll({
  entityType: 'Note',
  entityId: note.id,
  category: 'image'
});
```

There is an index on `(entityType, entityId)` for exactly this.

## Deleting

Removing a `MediaAsset` row does not remove the bytes. `removeMediaBytes()` does both halves
of the storage side — it picks the driver off the row, skips the `url` driver, and reports
rather than throws:

```ts
import { removeMediaBytes } from '@core/media/ingest';

// The row first: it is what names the driver and the key, so read it before deleting, and
// delete it before the bytes — a refused delete must not leave a row pointing at nothing.
const asset = await new MediaAssetService(auth).get(id);
await new MediaAssetService(auth).remove(id);
const outcome = await removeMediaBytes(asset);   // 'removed' | 'skipped' | 'failed'
```

`'failed'` means the row is gone and the file is now an orphan, which is worth telling
somebody rather than swallowing.

Keys are random rather than content-addressed, deliberately. Content addressing would
de-duplicate for free and would also make one blob the storage for several rows, so
deleting an asset could not simply delete its bytes without first proving no other row
points at them. `MediaAsset.checksum` records identity without taking on that question.

## The admin library — `/admin/media`

Generated whenever `MediaAsset` is in the schema, which means `features.fileUploads` or
`features.cms`. It appears in the admin sidebar as **Media**.

| Page | |
|---|---|
| `/admin/media` | upload (drag or pick, several at once), search by filename, filter by category, previews, and per-asset publish / unpublish / delete |
| `/admin/media/[id]` | the preview, the alt text, the storage driver and key, the checksum, what the asset is attached to, and the public link when there is one |

Three things about it are worth knowing before you change it.

**It uploads through the same code as the API.** `POST /api/v1/media` and the library's
upload action both call `ingestMedia()` in `@core/media/ingest` — the allow-list, the size
checks, the extension derivation, the driver write and the cleanup after a refused `create`
live there, and each caller supplies only the HTTP or form shape around it. A second copy of
an allow-list is the defect that produced the four divergent hand-written endpoints this
document is mostly about.

**Publishing is gated on `isPlatformAdmin` and the rest is not.** Uploading, listing and
deleting all go through `MediaAssetService`, so the four access layers decide and the page
adds nothing by re-checking. `publishMedia()` is different in the same way
`scheduler.triggerJob()` is: it reaches the model directly and makes no access decision, by
design, because "may these bytes be public" is a question about the *record* carrying them.
A form action does not run the layout's load either, so with nothing checked in the action,
anyone who could reach the route could make any asset readable by the whole internet.

**Deleting removes the bytes.** `removeMediaBytes()` runs after the row is deleted — row
first, so a refused delete cannot leave a row pointing at nothing. If the file cannot be
removed the operator is told it is now an orphan rather than told the delete failed. The
`url` driver is skipped, since those bytes are hosted elsewhere.

Previews are rendered from `mediaHref()`, bound to the operator reading the page, and never
from `asset.url` — for the same reason as everywhere else. The **public** link is kept in a
separate field and is the only thing the copy button copies: the operator's own token works
for nobody else, so copying it and mailing it looks like it worked and does not.

## What is not here yet

Stated plainly, because a feature described in a document that ships inside every app
reaches further than working code does — this project has shipped that mistake before.

- **No S3 driver.** The enum value and the refusal message exist; the implementation does
  not, and there is no integrations page for its credentials.
- **No `file` or `image` field type in the blueprint.** `AutoForm` maps `url` to
  `<input type="url">`, so the generated admin forms offer a text box to paste a URL into,
  not an uploader.
- **No image processing.** No resizing, no thumbnails, no EXIF stripping. An uploaded JPEG
  is served as uploaded, orientation metadata and GPS coordinates included.
- **No orphan sweep.** A row deleted without its bytes leaves them on disk forever, and
  nothing reports it. The admin library deletes both, and a storage failure there is
  reported to the operator — but nothing goes looking for what earlier deletes left behind.
- **No cascade from a record's visibility to its assets.** `unpublishMediaFor()` exists; the
  app has to call it. Deriving it would mean the port knowing what each entity means by
  "published", which is the same reverse-search problem that keeps token minting upstream.
- **No separate origin for executable content.** HTML and SVG are refused rather than
  served from somewhere safe, which is the correct default and not a complete answer.

## See also

- [Access Control](./access-control.md) — the four layers the upload goes through
- [Builtin Entities](./builtin-entities.md) — `MediaAsset`'s fields
- [Localization](./locale.md) — `alt` is translatable; the file is not

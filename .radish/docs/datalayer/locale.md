---
sidebar_label: 'Localization'
sidebar_position: 13
---

# Localization

Mark a field `localized` and Radish generates translation storage for it, a resolver that
walks a fallback chain, per-field provenance, a staleness report and an admin board.

The field itself keeps holding the value for your **source locale**. Nothing about the
entity's keying changes — a unique natural key stays unique, existing rows and indexes
keep working — so turning this on needs no data migration.

```json title="blueprints/app.json"
{
  "locales": {
    "source": "en",
    "supported": ["en", "de", "de-AT", "zh-Hant", "zh-Hant-HK"],
    "fallback": { "zh-Hant": [] }
  }
}
```

```json title="blueprints/types.json"
{
  "entities": {
    "Notice": {
      "fields": {
        "slug":     { "type": "string", "required": true, "unique": true },
        "headline": { "type": "string", "required": true, "localized": true },
        "body":     { "type": "string", "localized": true },
        "leaflet":  { "type": "url",    "localized": true }
      }
    }
  }
}
```

```ts
const { record, locales } = await noticeService.inLocale(id, 'de-AT');

record.headline              // the de-AT text, or the de text, or the English
locales.headline.locale      // 'de' — where it actually came from
locales.headline.authored    // false: inherited, not written for de-AT
locales.headline.stale       // true if the English has changed since translating
```

## Two declarations, and you need both

| Declaration | Where | Says |
|---|---|---|
| `locales` | app blueprint | **whether** this app translates, and into what |
| `localized: true` | a field | **which** fields are translatable |

A field marked `localized` in an app that publishes one locale generates **nothing** — no
collection, no service, no routes — and behaves exactly as a plain field. That is
deliberate: a translation sidecar for a single-language app is storage nothing can fill.
Generation warns about the combination rather than leaving it silent.

Allowed on `string` and `url` only. There is no German reading of an integer.

`required` keeps meaning **required in the source locale**. A missing translation is a
coverage gap, not a validation failure — otherwise no record could be saved until every
language was written.

## Fallback chains

A chain is built by dropping subtags and then ending at the source locale:

```
chainFor('de-AT')   →  ['de-AT', 'de', 'en']
chainFor('de')      →  ['de', 'en']
chainFor('pt-BR')   →  ['pt-BR', 'pt', 'en']      // unpublished, still resolves
```

That is what CLDR does and it is right for most locales. `fallback` is the override table
for the cases where it is wrong:

```json
"fallback": {
  "en-AU":   ["en-GB"],   // British before American English
  "zh-Hant": []           // stop, rather than truncating to `zh`
}
```

- An entry **replaces** the truncation step for the tag it **names** — and the locales it
  lists are then expanded normally. So `{"zh-Hant-HK": ["zh-Hant"]}` changes nothing:
  `zh-Hant-HK` truncates to `zh-Hant` by itself, and `zh-Hant` still truncates on to `zh`.
  The entry that does the work is the one on `zh-Hant`.
- A declared **empty array** is a deliberate full stop — straight to the source. This is
  how a script-bearing tag avoids truncating into a different script: `zh` is Simplified,
  so it is a different language to a reader, not a broader audience.
- The source locale is appended whether you declare it or not, so **a chain can never run
  out without producing a value**.

```
chainFor('zh-Hant-HK')  →  ['zh-Hant-HK', 'zh-Hant', 'en']    // with  "zh-Hant": []
chainFor('zh-Hant-HK')  →  ['zh-Hant-HK', 'zh-Hant', 'zh', 'en']   // without it
```

Tags are BCP 47 in canonical case: language lowercase, script Title, region UPPER. A
blueprint using `de-at` is **refused** rather than normalized, because `de-at` and `de-AT`
would otherwise key two different sets of translations while looking identical in a diff.
A tag arriving at runtime — from `Accept-Language`, a cookie, a query string — *is*
normalized, because there the case is the caller's choice.

Reads never fail on an unsupported locale: they resolve to the source language, which is
the only useful answer. Writes are refused, because a translation stored under a locale
nothing resolves is invisible work.

## What gets generated

For each entity with localized fields, when `locales.supported` has more than one entry:

```
.radish/lib/datalayer/
├── core/locale/index.ts                       # SOURCE_LOCALE, chainFor(), sourceDigest()
├── core/models/notice-translation.model.ts
├── core/repos/notice-translation.repo.ts
├── contracts/notice-translation.ts
├── services/notice-translation.service.ts
└── routes/api/v1/notices/
    ├── [id]/translations/+server.ts            # GET: rows, or ?locale= to resolve
    ├── [id]/translations/[field]/+server.ts    # PUT / DELETE one translation
    └── translations/coverage/+server.ts        # GET ?locale= — the board
```

Plus, in the admin panel, `/admin/data/notices/translations` (coverage) and
`/admin/data/notices/[id]/translations` (the switcher and editor).

### The storage grain is (record, locale, field)

One row per field, not per record. One field translated while its neighbour is not is the
**normal** state of a translation workflow, not an edge case — and a row per (record,
locale) would need a map of values plus a parallel map of timestamps saying when each was
written, two structures that can disagree.

The translation table never holds the source locale. That value is on the record, and
writing it here is refused:

```ts
await svc.setTranslation(id, 'headline', { locale: 'en', value: '…' });
// → "en" is the source locale, and its values live on the record itself.
//   Use NoticeService.update(id, { … }) to change them.
```

### Why not a `locale` field on the entity

Because a row per locale duplicates every **non**-localized field per language, and those
copies drift. `MediaAsset` is the clearest case: only `alt` reads differently in German —
the file, its size and its mime type do not — so row-per-locale would store the asset five
times to translate one string, and a reference to an asset would have to pick a language.
It would also force a data migration on every app that already has content.

## Staleness

A translation is **stale** when the source text has changed since it was written. It is
still served — stale copy beats no copy — and the flag is what lets a UI say which.

Staleness is a **digest** of the source value recorded on the translation, not a timestamp
comparison. A record has one `updatedAt` for all of its fields, so comparing timestamps
reports every translation stale the moment any unrelated field is touched, which makes a
coverage board useless rather than wrong:

```ts
await svc.update(id, { position: 7 });      // unrelated
(await svc.inLocale(id, 'de')).locales.headline.stale   // false, correctly

await svc.update(id, { headline: 'URGENT recall' });
(await svc.inLocale(id, 'de')).locales.headline.stale   // true
```

It also means there is exactly **one** copy of the source value — on the record. Mirroring
it into the translation table would have given per-field timestamps too, at the cost of two
copies that can disagree. A side effect worth knowing: an edit and its undo leave no trace,
because the digest compares values rather than clocks.

## Draft translations

A translation carries its own `publishStatus`, defaulting to `published` — so an app that
does not want a second review gate behaves as if there were none.

A `draft` translation is **skipped and the chain continues**, so unreviewed German falls
back to English rather than leaving a hole. Pass `includeDrafts` to preview:

```ts
await svc.inLocale(id, 'de');                          // published only
await svc.inLocale(id, 'de', { includeDrafts: true }); // what a reviewer sees
```

## Coverage

```ts
const report = await noticeTranslationService.coverage('de', { limit: 200 });

report.totals     // { present, missing, stale, draft }
report.complete   // present / (records × fields) — stale and draft do NOT count
report.records    // [{ id, fields: { headline: 'present', body: 'stale', … } }]
```

Built from a `list()` through the entity service, so the four access layers and the tenant
filter apply exactly as they do on the list page. The sidecar rows carry no tenant and no
owner of their own — they inherit both from the record they belong to — so a board built
the other way round would report across every tenant in the database. For the same reason
the translation repo has no criteria-taking read at all.

Coverage of the source locale is 100% by construction, and is reported rather than refused
so a board can offer every locale.

## Authorization

**Whoever may edit the record may translate it.** Reads go through the entity service's
`getById()`, writes through its `requireEditAccess()`, so the full four-layer check (RBAC →
Ownership → Scoped → Grants) and the tenant filter apply. No weaker copy of those layers
exists in the translation service.

Field-level `access.write` applies on top. A translation **is** a write of that field, in
another language, so a field only a `SAFETY_APPROVER` may write is a field only a
`SAFETY_APPROVER` may translate — otherwise field write access would be bypassable by
translating instead of editing.

```json
"approvedCopy": { "type": "string", "localized": true,
                  "access": { "write": ["SAFETY_APPROVER"] } }
```

## Deleting

Hard-deleting a record removes its translations. Unlike audit history, which is kept on
purpose as a record of what happened, a translation of a deleted record is an orphan:
nothing can read it and nothing can reach it to clean it up later.

Removing a single translation reverts that locale to its fallback. It does **not** blank
the field.

## CMS entities

`ContentBlock.title`, `ContentBlock.body` and `MediaAsset.alt` ship `localized`, so
`features.cms` plus a `locales` block is all a multi-locale content app needs. `slotKey`
stays the plain unique natural key, which is what makes this free for the CMS apps that
already exist — they generate exactly what they generated before until they declare
locales.

`MediaAsset.alt` is the case that justifies the design: alt text is read aloud, so it is
locale-dependent even though the file it describes is not.

:::note
The generated admin panel has no ContentBlock editor — content blocks are excluded from
generic CRUD and `/admin/content` is a read-only feed. So content-block translations are
reachable through the REST routes and the services, but not yet through an admin form.
That gap predates localization: there is no content-block editor in any language.
:::

## Search

Search indexes the **source locale** only. A `localized` field marked `search: true` is
indexed from the record's own value, because the search index is keyed by record and the
translations live elsewhere. Searching in a translated language is not generated.

## Reference

| Call | Does |
|---|---|
| `inLocale(id, locale, opts?)` | one record resolved, with per-field provenance |
| `listInLocale(criteria, locale, opts?)` | a page resolved, one extra query for the page |
| `listTranslations(id)` | the raw rows, every locale — for an editor |
| `setTranslation(id, field, { locale, value, publishStatus? })` | write one |
| `removeTranslation(id, field, locale)` | revert that locale to its fallback |
| `coverage(locale, criteria?)` | present / missing / stale / draft |

`inLocale` and `setTranslation` are also on the entity service as delegates, so a caller
need not know a second service exists.

```ts
import { SOURCE_LOCALE, SUPPORTED_LOCALES, chainFor, normalizeLocale } from '@core/locale';
```

`@core/locale` has **no imports**, so a Svelte component rendering a locale switcher can
use it. Keep it that way: one `import crypto from 'crypto'` there breaks the client bundle.

## See also

- [Access Control](./access-control.md) — the four layers translation writes borrow
- [Builtin Entities](./builtin-entities.md) — ContentBlock and MediaAsset
- [Metadata](./metadata.md) — `localized` on a field, and `AppLocales`

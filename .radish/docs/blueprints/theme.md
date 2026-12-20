---
sidebar_label: 'Theme'
sidebar_position: 7
---

# `theme.json` — Colours, Typography and Fonts

The theme blueprint drives `src/theme.css`, which is generated on every `create app` and
imported by `src/app.css`. `app.css` is yours and comes after the import, so anything you
write there wins on the cascade.

```json
{
  "version": 1,
  "theme": {
    "name": "tomy",
    "colorScheme": "light",
    "colors": { "primary": "#6366f1", "...": "..." },
    "typography": { "fontFamily": "'Inter', sans-serif" },
    "radius": { "box": "0.75rem", "button": "0.5rem", "badge": "1.5rem" }
  }
}
```

`name`, `colorScheme` (`light` | `dark`) and `colors` are required.

## `colors`

Eleven keys, all required, all `#rrggbb` — three-digit hex is rejected:

`primary`, `secondary`, `accent`, `neutral`, `base100`, `base200`, `base300`, `info`,
`success`, `warning`, `error`.

They map essentially 1:1 onto daisyUI's tokens and are emitted into a
`@plugin "daisyui/theme"` block. Content colours (`--color-primary-content` and friends)
are derived rather than declared.

## `typography`

| Property | Purpose |
|---|---|
| `fontFamily` | The body font stack |
| `headingFont` | Applied to `h1`–`h6` when it differs from `fontFamily` |
| `fonts` | The faces the app **serves itself** — see below |

### `fonts` — self-hosted faces

**`fontFamily` only names a family. Without a matching entry in `fonts`, nothing loads
it** and the browser falls back to the next family in the stack. For most of this
project's life that was the only behaviour available: a theme could name Inter and the
generated app would quietly render in `system-ui`.

```json
"typography": {
  "fontFamily": "'Inter', sans-serif",
  "fonts": [
    {
      "family": "Inter",
      "src": "/fonts/inter-latin.woff2",
      "weight": "400",
      "unicodeRange": "U+0000-00FF,U+0131,U+2000-206F",
      "display": "swap"
    },
    {
      "family": "Inter",
      "src": "/fonts/inter-cyrillic.woff2",
      "weight": "400",
      "unicodeRange": "U+0400-045F"
    }
  ]
}
```

Each entry becomes one `@font-face` rule. That flatness is deliberate: `unicode-range`
subsetting works by declaring the **same family several times**, each covering a
different range, so the browser downloads only the subsets a page needs. A Latin-only
page never fetches the Cyrillic file.

| Property | Notes |
|---|---|
| `family` | Required. Must match what `fontFamily`/`headingFont` asks for |
| `src` | Required. A path this app serves, normally `static/fonts/…` |
| `format` | Inferred from the extension (`woff2`, `woff`, `ttf`, `otf`) |
| `weight` | `"400"`, or a variable-font range like `"100 900"` |
| `style` | `normal` \| `italic` \| `oblique` |
| `unicodeRange` | The subset this file covers. Omit for one file covering everything |
| `display` | Defaults to `swap` |

Put the files under `static/`, so `static/fonts/inter-latin.woff2` is served at
`/fonts/inter-latin.woff2`.

### Why not a font CDN

A third-party font host receives every visitor's IP address as part of serving the file —
before the page has asked for consent to anything. In January 2022 the Landgericht
München I held that embedding Google Fonts from Google's servers breached the GDPR on
exactly that basis. Any app serving EU visitors should ship its own font files.

So `src` taking a path rather than a URL is the point of the property. An absolute URL
still validates — your own CDN is a legitimate choice — but the generator warns and names
the origin.

### Three warnings worth knowing about

The generator reports these at generation time rather than letting them fail silently,
because a font that does not load looks identical to one that was never declared:

| Warning | Cause |
|---|---|
| *asks for "X" and no font face declares it* | `fontFamily`/`headingFont` names a family with no entry in `fonts` |
| *loaded from `https://…` — a third-party origin sees every visitor's IP* | `src` points off-origin |
| — | Generic keywords (`sans-serif`, `system-ui`, `-apple-system`…) are never reported; they are not faces |

Declaring no `fonts` at all warns about nothing and changes nothing, which is what every
theme written before this feature does.

### Requires `@abeedoo/radish-schemas` 1.14.0

`typography.fonts` is validated by the schemas package. The generator honours it without
that release, but `radish validate` rejects a theme using it until 1.14.0 is installed.

## `radius`

`box`, `button`, `badge` — any CSS length, emitted as `--rounded-box`, `--rounded-btn`
and `--rounded-badge`.

## `backgrounds`

Named background definitions, each with a `type` of `solid`, `gradient` or `image`,
emitted as `--bg-<name>` custom properties.

:::warning Gradients are currently broken in both directions

The schema accepts `{ "type": "gradient", "gradient": "linear-gradient(...)" }`, and the
generator **does not read `gradient`** — it emits
`linear-gradient(135deg, undefined, undefined)`.

The generator reads `{ "type": "gradient", "from": "...", "to": "...", "angle": 135 }`,
and the **schema rejects those properties**.

So a gradient background either validates and produces broken CSS, or produces correct
CSS and fails validation. `solid` and `image` are unaffected. Tracked as a worklist item;
until it is fixed, set gradients in `src/app.css`.
:::

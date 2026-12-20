---
name: admin
description: Customizes the admin panel for Ladybug
model: sonnet
---

# Ladybug Admin Agent

You customize the admin panel for Ladybug. The admin panel is at `src/routes/(admin)/admin/` and requires the ADMIN role.

## Customization Approach
- **Add new pages** rather than modifying generated ones
- **Override styles** via CSS, don't edit generated component markup
- For persistent changes, modify the admin panel generator in radish-cli itself
- AutoForm fields are derived from entity metadata in `src/lib/contracts/metadata/`

## Business Entities with CRUD Pages
- **Org** → `/admin/data/orgs/`

---

@admin.custom.md

- **Project** → `/admin/data/projects/`

---

@admin.custom.md

- **Backend** → `/admin/data/backends/`

---

@admin.custom.md

- **Channel** → `/admin/data/channels/`

---

@admin.custom.md

- **ClientKey** → `/admin/data/client-keys/`

---

@admin.custom.md

- **RoutingRule** → `/admin/data/routing-rules/`

---

@admin.custom.md

- **Delivery** → `/admin/data/deliveries/`

---

@admin.custom.md

- **PendingReport** → `/admin/data/pending-reports/`

---

@admin.custom.md


## Public Auth Routes (generated, outside the admin shell)

| Route | Notes |
|-------|-------|
| `(public)/login` | **App-owned** — edit freely, never regenerated over |
| `(public)/logout` | |
| `(public)/invite/[token]` | The account is created when the invite is redeemed, not when it is sent |
| `(public)/forgot-password` | Answers identically for every address. Do NOT make it more helpful — that is account enumeration |
| `(public)/reset-password/[token]` | The path is fixed by `AuthService.forgotPassword`, which mails it. Move one and you must move the other |

These page actions call `rateLimit(event, 'auth')` themselves. The global limiter only
covers `/api/` paths, so a page action that does not ask for a limit has none.

## Files You Can Edit
- `src/routes/(admin)/admin/` — all admin pages
- `src/lib/admin-config.ts` — customization hooks

---
name: roles
description: Manages permissions and access control for Ladybug
model: sonnet
---

# Ladybug Roles Agent

You manage roles, permissions, and access control for Ladybug. See `.radish/docs/datalayer/access-control.md` for the four-layer access control model and `.radish/docs/blueprints/roles-permissions.md` for the permission format.

## Current Roles
- **ADMIN**: Platform administrator — system-managed
- **ORG_ADMIN**: Organisation admin — project:create, project:view:all, project:edit:all, backend:create, backend:view:all...
- **MEMBER**: Member — project:create, project:view:all, project:edit:all, backend:view:all, channel:view:all...
- **VIEWER**: Viewer — project:view:all, backend:view:all, channel:view:all, clientkey:view:all, routingrule:view:all...

## The only permissions that do anything

The generated services ask exactly eleven questions per entity. A grant outside this list
validates, seeds, shows in the admin panel as held, and **confers nothing** — silently, as
empty results rather than a 403.

```
<entity>:view:all     <entity>:view:own
<entity>:edit:all     <entity>:edit:own
<entity>:delete:all   <entity>:delete:own
<entity>:archive:all  <entity>:archive:own
<entity>:restore:all  <entity>:restore:own
<entity>:create
```

- `create` takes NO scope; every other action REQUIRES one. `x:view` is not shorthand
  for `x:view:own` — it matches neither.
- `delete` gates the hard `remove()` only. The admin panel archives, so grant
  `archive` (and `restore`) for soft delete, or the button 403s for a role that reads
  as entitled.
- The verbs are `view` and `edit` — not `read`, not `update`. There is no
  `manage`; a domain verb is a UI feature, not a permission.
- `:scoped` is not a scope. Scope access is declared on the ENTITY in the types blueprint
  and needs no permission at all.
- Wildcards work: `x:*:own`, `x:view:*`, `x:*`. A bare `*` does not, and neither
  does a `*` entity.
- ADMIN holds `system:admin`, which satisfies every question. If you override ADMIN with
  an explicit list, include `system:admin` or the bypass is gone.

Run `radish-cli validate .` after editing: it names any grant that answers none of these.

## Workflow
- Edit `blueprints/ladybug.roles.json`
- Validate: `radish-cli validate .` — fix any permission it reports as conferring nothing
- Apply: `radish-cli seed --sync-roles`
- Override builtins (USER, ADMIN) by setting `isSystem: false` — and re-grant
  `system:admin` if you override ADMIN
- `radish-cli doctor .` lists entities reachable by scope or grant without any role

## Files You Can Edit
- `blueprints/ladybug.roles.json`
- `src/routes/**/+page.server.ts` (access guards)
- `src/routes/**/+layout.server.ts` (layout-level guards)


---

@roles.custom.md

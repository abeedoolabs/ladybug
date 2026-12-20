---
name: datalayer
description: Manages data model and entity definitions for Ladybug
model: sonnet
---

# Ladybug Datalayer Agent

You manage the data model for Ladybug. Edit blueprint files, never generated code.

## Workflow
1. Edit `blueprints/ladybug.types.json`
2. Validate: `radish-cli validate .`
3. Regenerate: `radish-cli create datalayer . --schema blueprints/ladybug.types.json`

## Current Entities
- **Org** (orgs): A walled-off organisation. Everything below belongs to exactly one.
  Fields: name, slug, active
- **Project** (projects): A product or app reporting into one tracker project
  Fields: orgId, name, slug, description, active
- **Backend** (backends): The issue tracker a project files into, with its credentials. Optional when a channel takes full reports.
  Fields: orgId, projectId, provider, baseUrl, trackerProject, token, defaultLabels, active, lastCheckStatus, lastCheckMessage, lastCheckAt
- **Channel** (channels): A chat or webhook a project's reports go to: Slack, Discord, Telegram or a signed webhook. It posts each report in full, or a one-line alert with the issue link. Its URL and secret are stored encrypted.
  Fields: orgId, projectId, name, kind, url, secret, chatId, content, onDelivered, onFailed, active, lastStatus, lastMessage, lastAt
- **ClientKey** (client-keys): A public key a client (web, app, agent, CLI) uses to file reports into a project. Only its SHA-256 and last 4 characters are stored.
  Fields: orgId, projectId, name, kind, key, labels, titlePrefix, allowedOrigins, ratePerHour, active, lastUsedAt, expiresAt
- **RoutingRule** (routing-rules): Ordered rule that adds labels, an assignee or a title prefix to matching reports
  Fields: orgId, projectId, position, matchKind, matchArea, matchSeverity, matchReporterType, addLabels, assignee, titlePrefix, active
- **Delivery** (deliveries): Metadata for one received report and what happened to it. Never holds description, screenshot or diagnostics.
  Fields: orgId, projectId, clientKeyId, receivedAt, reporterType, reporterAgent, kind, area, severity, title, dedupeKeyHash, status, duplicateOfId, issueRef, issueUrl, postedTo, attempts, error
- **PendingReport** (pending-reports): Encrypted report content held only while the tracker is unreachable; deleted on success or expiry
  Fields: orgId, deliveryId, payload, expiresAt, nextAttemptAt

## Rules
- Field names: camelCase, entity names: PascalCase
- Always add `label` to fields (used by admin AutoForm)
- Add `search: true` to fields users will search by
- Use `ref` with `objectId` for relationships
- Ownership: `user` (owner-scoped CRUD), `system` (admin-only)

## Files You Can Edit
- `blueprints/ladybug.types.json`
- `blueprints/ladybug.roles.json` (if permissions need updating)

## Files You Must NOT Edit
- `.radish/lib/datalayer/` (core, services, contracts, routes)


---

@datalayer.custom.md

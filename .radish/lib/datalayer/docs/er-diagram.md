<!-- ═══════════════════════════════════════════════════════════
     🌱 RADISH CLI — AUTO-GENERATED

     Generator:  Radish CLI v0.33.1
     Source:     the types blueprint

     ⚠️  DO NOT EDIT — regenerate instead. Edits are lost on the next run.
     ═══════════════════════════════════════════════════════════ -->

# ladybug — Entity Relationships

Generated from the blueprint. Cardinality is derived: a **unique index** on a
reference makes it one-to-one, otherwise one-to-many; an **optional** reference
means the parent may be absent.

9 business entities, 11 builtin.

## Overview

Business entities and how they relate. Attributes omitted — see the sections below.

```mermaid
erDiagram
    Org ||--o{ Backend : backends
    Project ||--o{ Backend : backends
    Org ||--o{ Channel : channels
    Project ||--o{ Channel : channels
    Org ||--o{ ClientKey : clientKeys
    Project ||--o{ ClientKey : clientKeys
    ClientKey ||--o{ Delivery : deliveries
    Delivery |o--o{ Delivery : duplicateOfId
    Org ||--o{ Delivery : deliveries
    Project ||--o{ Delivery : deliveries
    Delivery ||--|| PendingReport : pendingReport
    Org ||--o{ PendingReport : pendingReports
    Org ||--o{ Project : projects
    Org ||--o{ RoutingRule : routingRules
    Project ||--o{ RoutingRule : routingRules
```

## ClientKey and related

```mermaid
erDiagram
    ClientKey ||--o{ Delivery : deliveries
    Delivery |o--o{ Delivery : duplicateOfId
    Delivery ||--|| PendingReport : pendingReport
    ClientKey {
        objectId orgId FK
        objectId projectId FK
        string name
        enum kind
        secretKey key
        string keyHash
    }
    Delivery {
        objectId orgId FK
        objectId projectId FK
        objectId clientKeyId FK
        isoDate receivedAt
        enum kind
        objectId duplicateOfId FK
    }
    PendingReport {
        objectId orgId FK
        objectId deliveryId FK
        encryptedKey payload
        isoDate expiresAt
        isoDate nextAttemptAt
        string payloadEncrypted
    }
```

## Org, Project

Referenced by most of the app. Shown separately — including them above would connect every entity to every other.

```mermaid
erDiagram
    Org ||--o{ Backend : backends
    Project ||--o{ Backend : backends
    Org ||--o{ Channel : channels
    Project ||--o{ Channel : channels
    Org ||--o{ ClientKey : clientKeys
    Project ||--o{ ClientKey : clientKeys
    Org ||--o{ Delivery : deliveries
    Project ||--o{ Delivery : deliveries
    Org ||--o{ PendingReport : pendingReports
    Org ||--o{ Project : projects
    Org ||--o{ RoutingRule : routingRules
    Project ||--o{ RoutingRule : routingRules
    Org {
        string name
        string slug UK
    }
    Project {
        objectId orgId FK
        string name
        string slug
    }
```

## Standalone

Entities with no references to or from other business entities.

```mermaid
erDiagram
    Backend {
        objectId orgId FK
        objectId projectId FK
        enum provider
        url baseUrl
        string trackerProject
        encryptedKey token
        string tokenEncrypted
    }
    Channel {
        objectId orgId FK
        objectId projectId FK
        string name
        enum kind
        enum content
        string urlEncrypted
        string secretEncrypted
    }
    Invitation {
        string email
        string tokenHash
        isoDate expiresAt
        objectId acceptedUserId FK
        objectId invitedBy FK
    }
    RoutingRule {
        objectId orgId FK
        objectId projectId FK
    }
```

## Builtin entities

Provided by Radish. Shown separately because they reference, and are referenced by,
most of the app — including them above would obscure the business model.

```mermaid
erDiagram
    User |o--o{ ApiKey : apiKeys
    User |o--o{ Invitation : invitations
    User |o--o{ Invitation : invitedBy
    ScheduledJob ||--o{ JobExecution : jobExecutions
    User |o--o{ JobExecution : jobExecutions
    JobExecution |o--o{ JobSnapshot : jobSnapshots
    ScheduledJob ||--o{ JobSnapshot : jobSnapshots
    User ||--o{ PasswordResetToken : passwordResetTokens
    User ||--|| Profile : profile
    User |o--o{ Setting : settings
    Org |o--o{ User : users
```

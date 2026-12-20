# Ladybug - Type Definitions

TypeScript type definitions and Zod schemas.

## Entity Types

### User

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `orgIds` | `objectId[]` | No |

### Profile

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `userId` | `objectId` | Yes |
| `firstName` | `string` | No |
| `lastName` | `string` | No |
| `avatarUrl` | `url` | No |
| `bio` | `string` | No |
| `street` | `string` | No |
| `city` | `string` | No |
| `region` | `string` | No |
| `postal` | `string` | No |
| `country` | `string` | No |
| `timezone` | `string` | No |
| `locale` | `string` | No |
| `phone` | `string` | No |
| `website` | `url` | No |

### Role

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `key` | `string` | Yes |
| `label` | `string` | No |
| `description` | `string` | No |
| `permissions` | `string[]` | No |
| `isSystem` | `boolean` | No |

### ApiKey

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `ownerId` | `string` | Yes |
| `name` | `string` | Yes |
| `tokenHash` | `string` | Yes |
| `lastEight` | `string` | No |
| `userId` | `objectId` | No |
| `scopes` | `string[]` | No |
| `lastUsedAt` | `isoDate` | No |
| `expiresAt` | `isoDate` | No |
| `revoked` | `boolean` | No |
| `note` | `string` | No |
| `tenantId` | `string` | No |
| `allTenants` | `boolean` | No |
| `permissions` | `string[]` | No |

### PasswordResetToken

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `userId` | `objectId` | Yes |
| `tokenHash` | `string` | Yes |
| `expiresAt` | `isoDate` | Yes |
| `usedAt` | `isoDate` | No |

### Invitation

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `email` | `string` | Yes |
| `roles` | `string[]` | No |
| `tenantIds` | `string[]` | No |
| `tokenHash` | `string` | Yes |
| `expiresAt` | `isoDate` | Yes |
| `acceptedAt` | `isoDate` | No |
| `acceptedUserId` | `objectId` | No |
| `invitedBy` | `objectId` | No |
| `revokedAt` | `isoDate` | No |

### Setting

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `key` | `string` | Yes |
| `value` | `string` | Yes |
| `category` | `string` | No |
| `dataType` | `string` | No |
| `encrypted` | `boolean` | No |
| `fieldSchema` | `any` | No |
| `description` | `string` | No |
| `scope` | `enum` | No |
| `tenantId` | `string` | No |
| `userId` | `objectId` | No |

### LogMessage

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `level` | `enum` | Yes |
| `message` | `string` | Yes |
| `source` | `string` | Yes |
| `userId` | `objectId` | No |
| `sessionId` | `string` | No |
| `metadata` | `any` | No |
| `stackTrace` | `string` | No |
| `timestamp` | `isoDate` | Yes |

### ScheduledJob

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `name` | `string` | Yes |
| `description` | `string` | No |
| `handler` | `string` | Yes |
| `scheduleType` | `enum` | Yes |
| `schedules` | `string[]` | Yes |
| `timezone` | `string` | No |
| `enabled` | `boolean` | No |
| `timeout` | `int` | No |
| `lastRunAt` | `isoDate` | No |
| `nextRunAt` | `isoDate` | No |
| `lastStatus` | `enum` | No |
| `failureCount` | `int` | No |
| `lastError` | `string` | No |
| `metadata` | `any` | No |
| `lockedUntil` | `isoDate` | No |
| `lockedBy` | `string` | No |

### JobExecution

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `jobId` | `objectId` | Yes |
| `jobName` | `string` | Yes |
| `handler` | `string` | Yes |
| `status` | `enum` | No |
| `startedAt` | `isoDate` | Yes |
| `completedAt` | `isoDate` | No |
| `duration` | `int` | No |
| `output` | `string` | No |
| `error` | `string` | No |
| `triggeredBy` | `enum` | No |
| `triggeredByUserId` | `objectId` | No |

### JobSnapshot

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `jobId` | `objectId` | Yes |
| `handler` | `string` | Yes |
| `jobExecutionId` | `objectId` | No |
| `bucket` | `string` | Yes |
| `bucketGrain` | `enum` | Yes |
| `dimensions` | `any` | Yes |
| `dimensionHash` | `string` | Yes |
| `metrics` | `any` | Yes |
| `capturedAt` | `isoDate` | Yes |

### IdempotencyKey

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `key` | `string` | Yes |
| `method` | `string` | Yes |
| `path` | `string` | Yes |
| `requestHash` | `string` | Yes |
| `statusCode` | `int` | No |
| `responseBody` | `string` | No |
| `status` | `enum` | No |
| `expiresAt` | `isoDate` | Yes |

### Org

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `name` | `string` | Yes |
| `slug` | `string` | Yes |
| `active` | `boolean` | No |

### Project

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `orgId` | `objectId` | Yes |
| `name` | `string` | Yes |
| `slug` | `string` | Yes |
| `description` | `string` | No |
| `active` | `boolean` | No |

### Backend

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `orgId` | `objectId` | Yes |
| `projectId` | `objectId` | Yes |
| `provider` | `enum` | Yes |
| `baseUrl` | `url` | Yes |
| `trackerProject` | `string` | Yes |
| `token` | `encryptedKey` | Yes |
| `defaultLabels` | `string[]` | No |
| `active` | `boolean` | No |
| `lastCheckStatus` | `enum` | No |
| `lastCheckMessage` | `string` | No |
| `lastCheckAt` | `isoDate` | No |
| `tokenEncrypted` | `string` | Yes |
| `tokenLastChars` | `string` | No |

### Channel

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `orgId` | `objectId` | Yes |
| `projectId` | `objectId` | Yes |
| `name` | `string` | Yes |
| `kind` | `enum` | Yes |
| `url` | `encryptedKey` | No |
| `secret` | `encryptedKey` | No |
| `chatId` | `string` | No |
| `content` | `enum` | Yes |
| `onDelivered` | `boolean` | No |
| `onFailed` | `boolean` | No |
| `active` | `boolean` | No |
| `lastStatus` | `enum` | No |
| `lastMessage` | `string` | No |
| `lastAt` | `isoDate` | No |
| `urlEncrypted` | `string` | Yes |
| `urlLastChars` | `string` | No |
| `secretEncrypted` | `string` | Yes |
| `secretLastChars` | `string` | No |

### ClientKey

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `orgId` | `objectId` | Yes |
| `projectId` | `objectId` | Yes |
| `name` | `string` | Yes |
| `kind` | `enum` | Yes |
| `key` | `secretKey` | Yes |
| `labels` | `string[]` | No |
| `titlePrefix` | `string` | No |
| `allowedOrigins` | `string[]` | No |
| `ratePerHour` | `int` | No |
| `active` | `boolean` | No |
| `lastUsedAt` | `isoDate` | No |
| `expiresAt` | `isoDate` | No |
| `keyHash` | `string` | Yes |
| `keyLastChars` | `string` | No |

### RoutingRule

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `orgId` | `objectId` | Yes |
| `projectId` | `objectId` | Yes |
| `position` | `int` | No |
| `matchKind` | `enum` | No |
| `matchArea` | `string` | No |
| `matchSeverity` | `enum` | No |
| `matchReporterType` | `enum` | No |
| `addLabels` | `string[]` | No |
| `assignee` | `string` | No |
| `titlePrefix` | `string` | No |
| `active` | `boolean` | No |

### Delivery

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `orgId` | `objectId` | Yes |
| `projectId` | `objectId` | Yes |
| `clientKeyId` | `objectId` | Yes |
| `receivedAt` | `isoDate` | Yes |
| `reporterType` | `enum` | No |
| `reporterAgent` | `string` | No |
| `kind` | `enum` | Yes |
| `area` | `string` | No |
| `severity` | `enum` | No |
| `title` | `string` | No |
| `dedupeKeyHash` | `string` | No |
| `status` | `enum` | No |
| `duplicateOfId` | `objectId` | No |
| `issueRef` | `string` | No |
| `issueUrl` | `url` | No |
| `postedTo` | `string[]` | No |
| `attempts` | `int` | No |
| `error` | `string` | No |

### PendingReport

**Fields:**

| Field | Type | Required |
|-------|------|----------|
| `orgId` | `objectId` | Yes |
| `deliveryId` | `objectId` | Yes |
| `payload` | `encryptedKey` | Yes |
| `expiresAt` | `isoDate` | Yes |
| `nextAttemptAt` | `isoDate` | Yes |
| `payloadEncrypted` | `string` | Yes |
| `payloadLastChars` | `string` | No |


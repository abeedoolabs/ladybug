# Ladybug - Service Layer

Business logic and service documentation.

## Overview

All services extend `ContentService<T>` and provide type-safe CRUD operations with:
- ✅ **Automatic validation** (Zod schemas)
- ✅ **Permission checks** (role-based)
- ✅ **Ownership filtering** (user-scoped data)
- ✅ **Audit logging** (if enabled)

## Request Context

All service methods require a `ReqContext`:

```typescript
interface ReqContext {
  auth: {
    userId: string;          // Current user ID
    roles: string[];         // User roles
    permissions: string[];   // Computed permissions
  };
  request?: Request;         // Optional HTTP request
}
```

## Base Service Methods

All services inherit these methods from `ContentService<T>`:

### `list(ctx, options?)`

Retrieve paginated list of items.

```typescript
async list(
  ctx: ReqContext,
  criteria?: ListCriteria
): Promise<{
  items: T[];
  totalCount: number;
  page: number;
  totalPages: number;
  limit: number;
  nextCursor?: string;
}>
```

**ListCriteria options:**
- `page` (integer, default: 1) — Page number (1-indexed)
- `limit` (integer, default: 20, max: 200) — Items per page
- `sort` (string) — Sort field — prefix with `-` for descending (e.g. `-createdAt`)
- `sortBy` (string) — Sort field (flat param, alias for sort)
- `sortDir` (string) — Sort direction (used with sortBy)
- `fields` (string) — Comma-separated field projection — return only listed fields (plus `id`) (alias: `select`)
- `q` (string) — Full-text search across searchable fields
- `populate` (string) — Comma-separated ref fields to populate
- `dateFrom` (string) — Filter from date (ISO 8601, inclusive)
- `dateTo` (string) — Filter to date (ISO 8601, inclusive)
- `dateMonth` (string) — Filter by month shorthand
- `dateField` (string, default: createdAt) — Target field for date filters
- Any entity field name as a filter (e.g. `{ status: 'active' }`)

### `getById(ctx, id)`

Retrieve single item by ID.

```typescript
async getById(ctx: ReqContext, id: string): Promise<T>
```

**Throws:** `NotFoundError` if item doesn't exist or user lacks permission.

### `create(ctx, data)`

Create new item.

```typescript
async create(ctx: ReqContext, data: CreateInput): Promise<T>
```

**Validates:** Input against Zod schema  
**Checks:** `{entity}:create` permission

### `update(ctx, id, data)`

Update existing item.

```typescript
async update(ctx: ReqContext, id: string, data: Partial<CreateInput>): Promise<T>
```

**Checks:** `{entity}:edit:all` or `{entity}:edit:own` permission

### `delete(ctx, id)`

Delete item.

```typescript
async delete(ctx: ReqContext, id: string): Promise<void>
```

**Checks:** `{entity}:delete:all` or `{entity}:delete:own` permission

### Bulk Operations

```typescript
// Bulk create
async bulkCreate(ctx: ReqContext, items: CreateInput[]): Promise<T[]>

// Bulk update
async bulkUpdate(ctx: ReqContext, updates: Array<{ id: string; data: Partial<CreateInput> }>): Promise<T[]>

// Bulk delete
async bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>
```

## Entity Services

### UserService

**Import:**
```typescript
import { UserService } from '@generated/datalayer/services/user.service';
```

**Type:**
```typescript
class UserService extends ContentService<User> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List users
const result = await UserService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await UserService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await UserService.create(ctx, { /* data */ });

// Update
const updated = await UserService.update(ctx, id, { /* changes */ });

// Delete
await UserService.delete(ctx, id);
```

---

### ProfileService

User profile with personal information and preferences

**Import:**
```typescript
import { ProfileService } from '@generated/datalayer/services/profile.service';
```

**Type:**
```typescript
class ProfileService extends ContentService<Profile> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List profiles
const result = await ProfileService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await ProfileService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await ProfileService.create(ctx, { /* data */ });

// Update
const updated = await ProfileService.update(ctx, id, { /* changes */ });

// Delete
await ProfileService.delete(ctx, id);
```

---

### RoleService

Role definition with permission assignments

**Import:**
```typescript
import { RoleService } from '@generated/datalayer/services/role.service';
```

**Type:**
```typescript
class RoleService extends ContentService<Role> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List roles
const result = await RoleService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await RoleService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await RoleService.create(ctx, { /* data */ });

// Update
const updated = await RoleService.update(ctx, id, { /* changes */ });

// Delete
await RoleService.delete(ctx, id);
```

---

### ApiKeyService

Personal API keys for users/integrations; store token hash only

**Import:**
```typescript
import { ApiKeyService } from '@generated/datalayer/services/apikey.service';
```

**Type:**
```typescript
class ApiKeyService extends ContentService<ApiKey> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List apiKeys
const result = await ApiKeyService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await ApiKeyService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await ApiKeyService.create(ctx, { /* data */ });

// Update
const updated = await ApiKeyService.update(ctx, id, { /* changes */ });

// Delete
await ApiKeyService.delete(ctx, id);
```

---

### PasswordResetTokenService

Single-use tokens for self-service password reset. Plaintext is never stored — only the SHA-256 hash. TTL auto-cleans expired records.

**Import:**
```typescript
import { PasswordResetTokenService } from '@generated/datalayer/services/passwordresettoken.service';
```

**Type:**
```typescript
class PasswordResetTokenService extends ContentService<PasswordResetToken> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List passwordResetTokens
const result = await PasswordResetTokenService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await PasswordResetTokenService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await PasswordResetTokenService.create(ctx, { /* data */ });

// Update
const updated = await PasswordResetTokenService.update(ctx, id, { /* changes */ });

// Delete
await PasswordResetTokenService.delete(ctx, id);
```

---

### InvitationService

A pending invitation to join. Plaintext tokens are never stored — only the SHA-256 hash, the same shape as PasswordResetToken. Single-use via acceptedAt, and TTL auto-cleans expired records.

**Import:**
```typescript
import { InvitationService } from '@generated/datalayer/services/invitation.service';
```

**Type:**
```typescript
class InvitationService extends ContentService<Invitation> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List invitations
const result = await InvitationService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await InvitationService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await InvitationService.create(ctx, { /* data */ });

// Update
const updated = await InvitationService.update(ctx, id, { /* changes */ });

// Delete
await InvitationService.delete(ctx, id);
```

---

### SettingService

Key-value configuration storage with scope and type support. Supports system-wide, tenant-scoped, and user-scoped settings with cascade resolution (user → tenant → system).

**Import:**
```typescript
import { SettingService } from '@generated/datalayer/services/setting.service';
```

**Type:**
```typescript
class SettingService extends ContentService<Setting> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List settings
const result = await SettingService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await SettingService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await SettingService.create(ctx, { /* data */ });

// Update
const updated = await SettingService.update(ctx, id, { /* changes */ });

// Delete
await SettingService.delete(ctx, id);
```

---

### LogMessageService

System and application logging messages

**Import:**
```typescript
import { LogMessageService } from '@generated/datalayer/services/logmessage.service';
```

**Type:**
```typescript
class LogMessageService extends ContentService<LogMessage> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List logMessages
const result = await LogMessageService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await LogMessageService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await LogMessageService.create(ctx, { /* data */ });

// Update
const updated = await LogMessageService.update(ctx, id, { /* changes */ });

// Delete
await LogMessageService.delete(ctx, id);
```

---

### ScheduledJobService

System-managed background tasks with scheduling configuration

**Import:**
```typescript
import { ScheduledJobService } from '@generated/datalayer/services/scheduledjob.service';
```

**Type:**
```typescript
class ScheduledJobService extends ContentService<ScheduledJob> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List scheduledJobs
const result = await ScheduledJobService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await ScheduledJobService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await ScheduledJobService.create(ctx, { /* data */ });

// Update
const updated = await ScheduledJobService.update(ctx, id, { /* changes */ });

// Delete
await ScheduledJobService.delete(ctx, id);
```

---

### JobExecutionService

Individual execution records for scheduled jobs

**Import:**
```typescript
import { JobExecutionService } from '@generated/datalayer/services/jobexecution.service';
```

**Type:**
```typescript
class JobExecutionService extends ContentService<JobExecution> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List jobExecutions
const result = await JobExecutionService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await JobExecutionService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await JobExecutionService.create(ctx, { /* data */ });

// Update
const updated = await JobExecutionService.update(ctx, id, { /* changes */ });

// Delete
await JobExecutionService.delete(ctx, id);
```

---

### JobSnapshotService

Point-in-time metric snapshots recorded by scheduled jobs

**Import:**
```typescript
import { JobSnapshotService } from '@generated/datalayer/services/jobsnapshot.service';
```

**Type:**
```typescript
class JobSnapshotService extends ContentService<JobSnapshot> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List jobSnapshots
const result = await JobSnapshotService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await JobSnapshotService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await JobSnapshotService.create(ctx, { /* data */ });

// Update
const updated = await JobSnapshotService.update(ctx, id, { /* changes */ });

// Delete
await JobSnapshotService.delete(ctx, id);
```

---

### IdempotencyKeyService

Prevents duplicate processing of API requests. Stores the key, request fingerprint, and cached response.

**Import:**
```typescript
import { IdempotencyKeyService } from '@generated/datalayer/services/idempotencykey.service';
```

**Type:**
```typescript
class IdempotencyKeyService extends ContentService<IdempotencyKey> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List idempotencyKeys
const result = await IdempotencyKeyService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await IdempotencyKeyService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await IdempotencyKeyService.create(ctx, { /* data */ });

// Update
const updated = await IdempotencyKeyService.update(ctx, id, { /* changes */ });

// Delete
await IdempotencyKeyService.delete(ctx, id);
```

---

### OrgService

A walled-off organisation. Everything below belongs to exactly one.

**Import:**
```typescript
import { OrgService } from '@generated/datalayer/services/org.service';
```

**Type:**
```typescript
class OrgService extends ContentService<Org> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List orgs
const result = await OrgService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await OrgService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await OrgService.create(ctx, { /* data */ });

// Update
const updated = await OrgService.update(ctx, id, { /* changes */ });

// Delete
await OrgService.delete(ctx, id);
```

---

### ProjectService

A product or app reporting into one tracker project

**Import:**
```typescript
import { ProjectService } from '@generated/datalayer/services/project.service';
```

**Type:**
```typescript
class ProjectService extends ContentService<Project> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List projects
const result = await ProjectService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await ProjectService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await ProjectService.create(ctx, { /* data */ });

// Update
const updated = await ProjectService.update(ctx, id, { /* changes */ });

// Delete
await ProjectService.delete(ctx, id);
```

---

### BackendService

The issue tracker a project files into, with its credentials. Optional when a channel takes full reports.

**Import:**
```typescript
import { BackendService } from '@generated/datalayer/services/backend.service';
```

**Type:**
```typescript
class BackendService extends ContentService<Backend> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List backends
const result = await BackendService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await BackendService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await BackendService.create(ctx, { /* data */ });

// Update
const updated = await BackendService.update(ctx, id, { /* changes */ });

// Delete
await BackendService.delete(ctx, id);
```

---

### ChannelService

A chat or webhook a project's reports go to: Slack, Discord, Telegram or a signed webhook. It posts each report in full, or a one-line alert with the issue link. Its URL and secret are stored encrypted.

**Import:**
```typescript
import { ChannelService } from '@generated/datalayer/services/channel.service';
```

**Type:**
```typescript
class ChannelService extends ContentService<Channel> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List channels
const result = await ChannelService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await ChannelService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await ChannelService.create(ctx, { /* data */ });

// Update
const updated = await ChannelService.update(ctx, id, { /* changes */ });

// Delete
await ChannelService.delete(ctx, id);
```

---

### ClientKeyService

A public key a client (web, app, agent, CLI) uses to file reports into a project. Only its SHA-256 and last 4 characters are stored.

**Import:**
```typescript
import { ClientKeyService } from '@generated/datalayer/services/clientkey.service';
```

**Type:**
```typescript
class ClientKeyService extends ContentService<ClientKey> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List client-keys
const result = await ClientKeyService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await ClientKeyService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await ClientKeyService.create(ctx, { /* data */ });

// Update
const updated = await ClientKeyService.update(ctx, id, { /* changes */ });

// Delete
await ClientKeyService.delete(ctx, id);
```

---

### RoutingRuleService

Ordered rule that adds labels, an assignee or a title prefix to matching reports

**Import:**
```typescript
import { RoutingRuleService } from '@generated/datalayer/services/routingrule.service';
```

**Type:**
```typescript
class RoutingRuleService extends ContentService<RoutingRule> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List routing-rules
const result = await RoutingRuleService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await RoutingRuleService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await RoutingRuleService.create(ctx, { /* data */ });

// Update
const updated = await RoutingRuleService.update(ctx, id, { /* changes */ });

// Delete
await RoutingRuleService.delete(ctx, id);
```

---

### DeliveryService

Metadata for one received report and what happened to it. Never holds description, screenshot or diagnostics.

**Import:**
```typescript
import { DeliveryService } from '@generated/datalayer/services/delivery.service';
```

**Type:**
```typescript
class DeliveryService extends ContentService<Delivery> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List deliveries
const result = await DeliveryService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await DeliveryService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await DeliveryService.create(ctx, { /* data */ });

// Update
const updated = await DeliveryService.update(ctx, id, { /* changes */ });

// Delete
await DeliveryService.delete(ctx, id);
```

---

### PendingReportService

Encrypted report content held only while the tracker is unreachable; deleted on success or expiry

**Import:**
```typescript
import { PendingReportService } from '@generated/datalayer/services/pendingreport.service';
```

**Type:**
```typescript
class PendingReportService extends ContentService<PendingReport> {
  // Inherits all base methods
}
```

**Usage Example:**
```typescript
// List pending-reports
const result = await PendingReportService.list(ctx, { page: 1, limit: 20 });

// Get by ID
const item = await PendingReportService.getById(ctx, '507f1f77bcf86cd799439011');

// Create
const newItem = await PendingReportService.create(ctx, { /* data */ });

// Update
const updated = await PendingReportService.update(ctx, id, { /* changes */ });

// Delete
await PendingReportService.delete(ctx, id);
```

---

## Error Handling

Services throw typed errors:

```typescript
try {
  await UserService.getById(ctx, 'invalid-id');
} catch (error) {
  if (error instanceof NotFoundError) {
    // Handle not found
  } else if (error instanceof UnauthorizedError) {
    // Handle permission denied
  } else if (error instanceof ValidationError) {
    // Handle validation failure
  }
}
```

## Extending Services

Add custom business logic by extending generated services:

```typescript
// src/services/custom-user.service.ts
import { UserService } from '@generated/datalayer/services/user.service';

export class CustomUserService extends UserService {
  async sendWelcomeEmail(ctx: ReqContext, userId: string) {
    const user = await this.getById(ctx, userId);
    // Send email...
  }

  async activateUser(ctx: ReqContext, userId: string) {
    return this.update(ctx, userId, { isActive: true });
  }
}
```

See [code-reference.md](./code-reference.md) for complete API documentation.

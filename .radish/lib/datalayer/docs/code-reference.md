# Ladybug - Code Reference

Complete reference documentation for generated code.

## Table of Contents

- [Services](#services)
- [Repositories](#repositories)
- [Models](#models)
- [Contracts (Schemas)](#contracts)
- [Metadata](#metadata)
- [HTTP Handlers](#http-handlers)

## Services

Location: `@generated/datalayer/services/`

### `UserService`

**File:** `@generated/datalayer/services/user.service.ts`

**Class Definition:**
```typescript
export class UserService extends ContentService<User> {
  constructor(
    repo: UserRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<User>>;
  getById(ctx: ReqContext, id: string): Promise<User>;
  create(ctx: ReqContext, data: CreateUserInput): Promise<User>;
  update(ctx: ReqContext, id: string, data: Partial<CreateUserInput>): Promise<User>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreateUserInput[]): Promise<User[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<User[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `ProfileService`

**File:** `@generated/datalayer/services/profile.service.ts`

**Description:** User profile with personal information and preferences

**Class Definition:**
```typescript
export class ProfileService extends ContentService<Profile> {
  constructor(
    repo: ProfileRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<Profile>>;
  getById(ctx: ReqContext, id: string): Promise<Profile>;
  create(ctx: ReqContext, data: CreateProfileInput): Promise<Profile>;
  update(ctx: ReqContext, id: string, data: Partial<CreateProfileInput>): Promise<Profile>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreateProfileInput[]): Promise<Profile[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<Profile[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `RoleService`

**File:** `@generated/datalayer/services/role.service.ts`

**Description:** Role definition with permission assignments

**Class Definition:**
```typescript
export class RoleService extends ContentService<Role> {
  constructor(
    repo: RoleRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<Role>>;
  getById(ctx: ReqContext, id: string): Promise<Role>;
  create(ctx: ReqContext, data: CreateRoleInput): Promise<Role>;
  update(ctx: ReqContext, id: string, data: Partial<CreateRoleInput>): Promise<Role>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreateRoleInput[]): Promise<Role[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<Role[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `ApiKeyService`

**File:** `@generated/datalayer/services/apikey.service.ts`

**Description:** Personal API keys for users/integrations; store token hash only

**Class Definition:**
```typescript
export class ApiKeyService extends ContentService<ApiKey> {
  constructor(
    repo: ApiKeyRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<ApiKey>>;
  getById(ctx: ReqContext, id: string): Promise<ApiKey>;
  create(ctx: ReqContext, data: CreateApiKeyInput): Promise<ApiKey>;
  update(ctx: ReqContext, id: string, data: Partial<CreateApiKeyInput>): Promise<ApiKey>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreateApiKeyInput[]): Promise<ApiKey[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<ApiKey[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `PasswordResetTokenService`

**File:** `@generated/datalayer/services/passwordresettoken.service.ts`

**Description:** Single-use tokens for self-service password reset. Plaintext is never stored — only the SHA-256 hash. TTL auto-cleans expired records.

**Class Definition:**
```typescript
export class PasswordResetTokenService extends ContentService<PasswordResetToken> {
  constructor(
    repo: PasswordResetTokenRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<PasswordResetToken>>;
  getById(ctx: ReqContext, id: string): Promise<PasswordResetToken>;
  create(ctx: ReqContext, data: CreatePasswordResetTokenInput): Promise<PasswordResetToken>;
  update(ctx: ReqContext, id: string, data: Partial<CreatePasswordResetTokenInput>): Promise<PasswordResetToken>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreatePasswordResetTokenInput[]): Promise<PasswordResetToken[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<PasswordResetToken[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `InvitationService`

**File:** `@generated/datalayer/services/invitation.service.ts`

**Description:** A pending invitation to join. Plaintext tokens are never stored — only the SHA-256 hash, the same shape as PasswordResetToken. Single-use via acceptedAt, and TTL auto-cleans expired records.

**Class Definition:**
```typescript
export class InvitationService extends ContentService<Invitation> {
  constructor(
    repo: InvitationRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<Invitation>>;
  getById(ctx: ReqContext, id: string): Promise<Invitation>;
  create(ctx: ReqContext, data: CreateInvitationInput): Promise<Invitation>;
  update(ctx: ReqContext, id: string, data: Partial<CreateInvitationInput>): Promise<Invitation>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreateInvitationInput[]): Promise<Invitation[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<Invitation[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `SettingService`

**File:** `@generated/datalayer/services/setting.service.ts`

**Description:** Key-value configuration storage with scope and type support. Supports system-wide, tenant-scoped, and user-scoped settings with cascade resolution (user → tenant → system).

**Class Definition:**
```typescript
export class SettingService extends ContentService<Setting> {
  constructor(
    repo: SettingRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<Setting>>;
  getById(ctx: ReqContext, id: string): Promise<Setting>;
  create(ctx: ReqContext, data: CreateSettingInput): Promise<Setting>;
  update(ctx: ReqContext, id: string, data: Partial<CreateSettingInput>): Promise<Setting>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreateSettingInput[]): Promise<Setting[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<Setting[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `LogMessageService`

**File:** `@generated/datalayer/services/logmessage.service.ts`

**Description:** System and application logging messages

**Class Definition:**
```typescript
export class LogMessageService extends ContentService<LogMessage> {
  constructor(
    repo: LogMessageRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<LogMessage>>;
  getById(ctx: ReqContext, id: string): Promise<LogMessage>;
  create(ctx: ReqContext, data: CreateLogMessageInput): Promise<LogMessage>;
  update(ctx: ReqContext, id: string, data: Partial<CreateLogMessageInput>): Promise<LogMessage>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreateLogMessageInput[]): Promise<LogMessage[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<LogMessage[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `ScheduledJobService`

**File:** `@generated/datalayer/services/scheduledjob.service.ts`

**Description:** System-managed background tasks with scheduling configuration

**Class Definition:**
```typescript
export class ScheduledJobService extends ContentService<ScheduledJob> {
  constructor(
    repo: ScheduledJobRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<ScheduledJob>>;
  getById(ctx: ReqContext, id: string): Promise<ScheduledJob>;
  create(ctx: ReqContext, data: CreateScheduledJobInput): Promise<ScheduledJob>;
  update(ctx: ReqContext, id: string, data: Partial<CreateScheduledJobInput>): Promise<ScheduledJob>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreateScheduledJobInput[]): Promise<ScheduledJob[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<ScheduledJob[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `JobExecutionService`

**File:** `@generated/datalayer/services/jobexecution.service.ts`

**Description:** Individual execution records for scheduled jobs

**Class Definition:**
```typescript
export class JobExecutionService extends ContentService<JobExecution> {
  constructor(
    repo: JobExecutionRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<JobExecution>>;
  getById(ctx: ReqContext, id: string): Promise<JobExecution>;
  create(ctx: ReqContext, data: CreateJobExecutionInput): Promise<JobExecution>;
  update(ctx: ReqContext, id: string, data: Partial<CreateJobExecutionInput>): Promise<JobExecution>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreateJobExecutionInput[]): Promise<JobExecution[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<JobExecution[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `JobSnapshotService`

**File:** `@generated/datalayer/services/jobsnapshot.service.ts`

**Description:** Point-in-time metric snapshots recorded by scheduled jobs

**Class Definition:**
```typescript
export class JobSnapshotService extends ContentService<JobSnapshot> {
  constructor(
    repo: JobSnapshotRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<JobSnapshot>>;
  getById(ctx: ReqContext, id: string): Promise<JobSnapshot>;
  create(ctx: ReqContext, data: CreateJobSnapshotInput): Promise<JobSnapshot>;
  update(ctx: ReqContext, id: string, data: Partial<CreateJobSnapshotInput>): Promise<JobSnapshot>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreateJobSnapshotInput[]): Promise<JobSnapshot[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<JobSnapshot[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `IdempotencyKeyService`

**File:** `@generated/datalayer/services/idempotencykey.service.ts`

**Description:** Prevents duplicate processing of API requests. Stores the key, request fingerprint, and cached response.

**Class Definition:**
```typescript
export class IdempotencyKeyService extends ContentService<IdempotencyKey> {
  constructor(
    repo: IdempotencyKeyRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<IdempotencyKey>>;
  getById(ctx: ReqContext, id: string): Promise<IdempotencyKey>;
  create(ctx: ReqContext, data: CreateIdempotencyKeyInput): Promise<IdempotencyKey>;
  update(ctx: ReqContext, id: string, data: Partial<CreateIdempotencyKeyInput>): Promise<IdempotencyKey>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreateIdempotencyKeyInput[]): Promise<IdempotencyKey[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<IdempotencyKey[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `OrgService`

**File:** `@generated/datalayer/services/org.service.ts`

**Description:** A walled-off organisation. Everything below belongs to exactly one.

**Class Definition:**
```typescript
export class OrgService extends ContentService<Org> {
  constructor(
    repo: OrgRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<Org>>;
  getById(ctx: ReqContext, id: string): Promise<Org>;
  create(ctx: ReqContext, data: CreateOrgInput): Promise<Org>;
  update(ctx: ReqContext, id: string, data: Partial<CreateOrgInput>): Promise<Org>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreateOrgInput[]): Promise<Org[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<Org[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `ProjectService`

**File:** `@generated/datalayer/services/project.service.ts`

**Description:** A product or app reporting into one tracker project

**Class Definition:**
```typescript
export class ProjectService extends ContentService<Project> {
  constructor(
    repo: ProjectRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<Project>>;
  getById(ctx: ReqContext, id: string): Promise<Project>;
  create(ctx: ReqContext, data: CreateProjectInput): Promise<Project>;
  update(ctx: ReqContext, id: string, data: Partial<CreateProjectInput>): Promise<Project>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreateProjectInput[]): Promise<Project[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<Project[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `BackendService`

**File:** `@generated/datalayer/services/backend.service.ts`

**Description:** The issue tracker a project files into, with its credentials. Optional when a channel takes full reports.

**Class Definition:**
```typescript
export class BackendService extends ContentService<Backend> {
  constructor(
    repo: BackendRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<Backend>>;
  getById(ctx: ReqContext, id: string): Promise<Backend>;
  create(ctx: ReqContext, data: CreateBackendInput): Promise<Backend>;
  update(ctx: ReqContext, id: string, data: Partial<CreateBackendInput>): Promise<Backend>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreateBackendInput[]): Promise<Backend[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<Backend[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `ChannelService`

**File:** `@generated/datalayer/services/channel.service.ts`

**Description:** A chat or webhook a project's reports go to: Slack, Discord, Telegram or a signed webhook. It posts each report in full, or a one-line alert with the issue link. Its URL and secret are stored encrypted.

**Class Definition:**
```typescript
export class ChannelService extends ContentService<Channel> {
  constructor(
    repo: ChannelRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<Channel>>;
  getById(ctx: ReqContext, id: string): Promise<Channel>;
  create(ctx: ReqContext, data: CreateChannelInput): Promise<Channel>;
  update(ctx: ReqContext, id: string, data: Partial<CreateChannelInput>): Promise<Channel>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreateChannelInput[]): Promise<Channel[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<Channel[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `ClientKeyService`

**File:** `@generated/datalayer/services/clientkey.service.ts`

**Description:** A public key a client (web, app, agent, CLI) uses to file reports into a project. Only its SHA-256 and last 4 characters are stored.

**Class Definition:**
```typescript
export class ClientKeyService extends ContentService<ClientKey> {
  constructor(
    repo: ClientKeyRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<ClientKey>>;
  getById(ctx: ReqContext, id: string): Promise<ClientKey>;
  create(ctx: ReqContext, data: CreateClientKeyInput): Promise<ClientKey>;
  update(ctx: ReqContext, id: string, data: Partial<CreateClientKeyInput>): Promise<ClientKey>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreateClientKeyInput[]): Promise<ClientKey[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<ClientKey[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `RoutingRuleService`

**File:** `@generated/datalayer/services/routingrule.service.ts`

**Description:** Ordered rule that adds labels, an assignee or a title prefix to matching reports

**Class Definition:**
```typescript
export class RoutingRuleService extends ContentService<RoutingRule> {
  constructor(
    repo: RoutingRuleRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<RoutingRule>>;
  getById(ctx: ReqContext, id: string): Promise<RoutingRule>;
  create(ctx: ReqContext, data: CreateRoutingRuleInput): Promise<RoutingRule>;
  update(ctx: ReqContext, id: string, data: Partial<CreateRoutingRuleInput>): Promise<RoutingRule>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreateRoutingRuleInput[]): Promise<RoutingRule[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<RoutingRule[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `DeliveryService`

**File:** `@generated/datalayer/services/delivery.service.ts`

**Description:** Metadata for one received report and what happened to it. Never holds description, screenshot or diagnostics.

**Class Definition:**
```typescript
export class DeliveryService extends ContentService<Delivery> {
  constructor(
    repo: DeliveryRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<Delivery>>;
  getById(ctx: ReqContext, id: string): Promise<Delivery>;
  create(ctx: ReqContext, data: CreateDeliveryInput): Promise<Delivery>;
  update(ctx: ReqContext, id: string, data: Partial<CreateDeliveryInput>): Promise<Delivery>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreateDeliveryInput[]): Promise<Delivery[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<Delivery[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

### `PendingReportService`

**File:** `@generated/datalayer/services/pendingreport.service.ts`

**Description:** Encrypted report content held only while the tracker is unreachable; deleted on success or expiry

**Class Definition:**
```typescript
export class PendingReportService extends ContentService<PendingReport> {
  constructor(
    repo: PendingReportRepo,
    entityMetadata: EntityMetadata
  );

  // Inherited methods
  list(ctx: ReqContext, options?: ListOptions): Promise<ListResult<PendingReport>>;
  getById(ctx: ReqContext, id: string): Promise<PendingReport>;
  create(ctx: ReqContext, data: CreatePendingReportInput): Promise<PendingReport>;
  update(ctx: ReqContext, id: string, data: Partial<CreatePendingReportInput>): Promise<PendingReport>;
  delete(ctx: ReqContext, id: string): Promise<void>;
  bulkCreate(ctx: ReqContext, items: CreatePendingReportInput[]): Promise<PendingReport[]>;
  bulkUpdate(ctx: ReqContext, updates: BulkUpdateInput[]): Promise<PendingReport[]>;
  bulkDelete(ctx: ReqContext, ids: string[]): Promise<void>;
}
```

## Repositories

Location: `@core/repos/`

Repositories provide data access layer with MongoDB operations.

### `UserRepo`

**File:** `@core/repos/user.repo.ts`

**Class Definition:**
```typescript
export class UserRepo extends BaseRepo<User> {
  constructor(model: Model<User>);

  // CRUD operations
  async find(filter: FilterQuery<User>): Promise<User[]>;
  async findOne(filter: FilterQuery<User>): Promise<User | null>;
  async findById(id: string): Promise<User | null>;
  async create(data: Partial<User>): Promise<User>;
  async update(id: string, data: Partial<User>): Promise<User | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<User>>;
}
```

### `ProfileRepo`

**File:** `@core/repos/profile.repo.ts`

**Class Definition:**
```typescript
export class ProfileRepo extends BaseRepo<Profile> {
  constructor(model: Model<Profile>);

  // CRUD operations
  async find(filter: FilterQuery<Profile>): Promise<Profile[]>;
  async findOne(filter: FilterQuery<Profile>): Promise<Profile | null>;
  async findById(id: string): Promise<Profile | null>;
  async create(data: Partial<Profile>): Promise<Profile>;
  async update(id: string, data: Partial<Profile>): Promise<Profile | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<Profile>>;
}
```

### `RoleRepo`

**File:** `@core/repos/role.repo.ts`

**Class Definition:**
```typescript
export class RoleRepo extends BaseRepo<Role> {
  constructor(model: Model<Role>);

  // CRUD operations
  async find(filter: FilterQuery<Role>): Promise<Role[]>;
  async findOne(filter: FilterQuery<Role>): Promise<Role | null>;
  async findById(id: string): Promise<Role | null>;
  async create(data: Partial<Role>): Promise<Role>;
  async update(id: string, data: Partial<Role>): Promise<Role | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<Role>>;
}
```

### `ApiKeyRepo`

**File:** `@core/repos/apikey.repo.ts`

**Class Definition:**
```typescript
export class ApiKeyRepo extends BaseRepo<ApiKey> {
  constructor(model: Model<ApiKey>);

  // CRUD operations
  async find(filter: FilterQuery<ApiKey>): Promise<ApiKey[]>;
  async findOne(filter: FilterQuery<ApiKey>): Promise<ApiKey | null>;
  async findById(id: string): Promise<ApiKey | null>;
  async create(data: Partial<ApiKey>): Promise<ApiKey>;
  async update(id: string, data: Partial<ApiKey>): Promise<ApiKey | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<ApiKey>>;
}
```

### `PasswordResetTokenRepo`

**File:** `@core/repos/passwordresettoken.repo.ts`

**Class Definition:**
```typescript
export class PasswordResetTokenRepo extends BaseRepo<PasswordResetToken> {
  constructor(model: Model<PasswordResetToken>);

  // CRUD operations
  async find(filter: FilterQuery<PasswordResetToken>): Promise<PasswordResetToken[]>;
  async findOne(filter: FilterQuery<PasswordResetToken>): Promise<PasswordResetToken | null>;
  async findById(id: string): Promise<PasswordResetToken | null>;
  async create(data: Partial<PasswordResetToken>): Promise<PasswordResetToken>;
  async update(id: string, data: Partial<PasswordResetToken>): Promise<PasswordResetToken | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<PasswordResetToken>>;
}
```

### `InvitationRepo`

**File:** `@core/repos/invitation.repo.ts`

**Class Definition:**
```typescript
export class InvitationRepo extends BaseRepo<Invitation> {
  constructor(model: Model<Invitation>);

  // CRUD operations
  async find(filter: FilterQuery<Invitation>): Promise<Invitation[]>;
  async findOne(filter: FilterQuery<Invitation>): Promise<Invitation | null>;
  async findById(id: string): Promise<Invitation | null>;
  async create(data: Partial<Invitation>): Promise<Invitation>;
  async update(id: string, data: Partial<Invitation>): Promise<Invitation | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<Invitation>>;
}
```

### `SettingRepo`

**File:** `@core/repos/setting.repo.ts`

**Class Definition:**
```typescript
export class SettingRepo extends BaseRepo<Setting> {
  constructor(model: Model<Setting>);

  // CRUD operations
  async find(filter: FilterQuery<Setting>): Promise<Setting[]>;
  async findOne(filter: FilterQuery<Setting>): Promise<Setting | null>;
  async findById(id: string): Promise<Setting | null>;
  async create(data: Partial<Setting>): Promise<Setting>;
  async update(id: string, data: Partial<Setting>): Promise<Setting | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<Setting>>;
}
```

### `LogMessageRepo`

**File:** `@core/repos/logmessage.repo.ts`

**Class Definition:**
```typescript
export class LogMessageRepo extends BaseRepo<LogMessage> {
  constructor(model: Model<LogMessage>);

  // CRUD operations
  async find(filter: FilterQuery<LogMessage>): Promise<LogMessage[]>;
  async findOne(filter: FilterQuery<LogMessage>): Promise<LogMessage | null>;
  async findById(id: string): Promise<LogMessage | null>;
  async create(data: Partial<LogMessage>): Promise<LogMessage>;
  async update(id: string, data: Partial<LogMessage>): Promise<LogMessage | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<LogMessage>>;
}
```

### `ScheduledJobRepo`

**File:** `@core/repos/scheduledjob.repo.ts`

**Class Definition:**
```typescript
export class ScheduledJobRepo extends BaseRepo<ScheduledJob> {
  constructor(model: Model<ScheduledJob>);

  // CRUD operations
  async find(filter: FilterQuery<ScheduledJob>): Promise<ScheduledJob[]>;
  async findOne(filter: FilterQuery<ScheduledJob>): Promise<ScheduledJob | null>;
  async findById(id: string): Promise<ScheduledJob | null>;
  async create(data: Partial<ScheduledJob>): Promise<ScheduledJob>;
  async update(id: string, data: Partial<ScheduledJob>): Promise<ScheduledJob | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<ScheduledJob>>;
}
```

### `JobExecutionRepo`

**File:** `@core/repos/jobexecution.repo.ts`

**Class Definition:**
```typescript
export class JobExecutionRepo extends BaseRepo<JobExecution> {
  constructor(model: Model<JobExecution>);

  // CRUD operations
  async find(filter: FilterQuery<JobExecution>): Promise<JobExecution[]>;
  async findOne(filter: FilterQuery<JobExecution>): Promise<JobExecution | null>;
  async findById(id: string): Promise<JobExecution | null>;
  async create(data: Partial<JobExecution>): Promise<JobExecution>;
  async update(id: string, data: Partial<JobExecution>): Promise<JobExecution | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<JobExecution>>;
}
```

### `JobSnapshotRepo`

**File:** `@core/repos/jobsnapshot.repo.ts`

**Class Definition:**
```typescript
export class JobSnapshotRepo extends BaseRepo<JobSnapshot> {
  constructor(model: Model<JobSnapshot>);

  // CRUD operations
  async find(filter: FilterQuery<JobSnapshot>): Promise<JobSnapshot[]>;
  async findOne(filter: FilterQuery<JobSnapshot>): Promise<JobSnapshot | null>;
  async findById(id: string): Promise<JobSnapshot | null>;
  async create(data: Partial<JobSnapshot>): Promise<JobSnapshot>;
  async update(id: string, data: Partial<JobSnapshot>): Promise<JobSnapshot | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<JobSnapshot>>;
}
```

### `IdempotencyKeyRepo`

**File:** `@core/repos/idempotencykey.repo.ts`

**Class Definition:**
```typescript
export class IdempotencyKeyRepo extends BaseRepo<IdempotencyKey> {
  constructor(model: Model<IdempotencyKey>);

  // CRUD operations
  async find(filter: FilterQuery<IdempotencyKey>): Promise<IdempotencyKey[]>;
  async findOne(filter: FilterQuery<IdempotencyKey>): Promise<IdempotencyKey | null>;
  async findById(id: string): Promise<IdempotencyKey | null>;
  async create(data: Partial<IdempotencyKey>): Promise<IdempotencyKey>;
  async update(id: string, data: Partial<IdempotencyKey>): Promise<IdempotencyKey | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<IdempotencyKey>>;
}
```

### `OrgRepo`

**File:** `@core/repos/org.repo.ts`

**Class Definition:**
```typescript
export class OrgRepo extends BaseRepo<Org> {
  constructor(model: Model<Org>);

  // CRUD operations
  async find(filter: FilterQuery<Org>): Promise<Org[]>;
  async findOne(filter: FilterQuery<Org>): Promise<Org | null>;
  async findById(id: string): Promise<Org | null>;
  async create(data: Partial<Org>): Promise<Org>;
  async update(id: string, data: Partial<Org>): Promise<Org | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<Org>>;
}
```

### `ProjectRepo`

**File:** `@core/repos/project.repo.ts`

**Class Definition:**
```typescript
export class ProjectRepo extends BaseRepo<Project> {
  constructor(model: Model<Project>);

  // CRUD operations
  async find(filter: FilterQuery<Project>): Promise<Project[]>;
  async findOne(filter: FilterQuery<Project>): Promise<Project | null>;
  async findById(id: string): Promise<Project | null>;
  async create(data: Partial<Project>): Promise<Project>;
  async update(id: string, data: Partial<Project>): Promise<Project | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<Project>>;
}
```

### `BackendRepo`

**File:** `@core/repos/backend.repo.ts`

**Class Definition:**
```typescript
export class BackendRepo extends BaseRepo<Backend> {
  constructor(model: Model<Backend>);

  // CRUD operations
  async find(filter: FilterQuery<Backend>): Promise<Backend[]>;
  async findOne(filter: FilterQuery<Backend>): Promise<Backend | null>;
  async findById(id: string): Promise<Backend | null>;
  async create(data: Partial<Backend>): Promise<Backend>;
  async update(id: string, data: Partial<Backend>): Promise<Backend | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<Backend>>;
}
```

### `ChannelRepo`

**File:** `@core/repos/channel.repo.ts`

**Class Definition:**
```typescript
export class ChannelRepo extends BaseRepo<Channel> {
  constructor(model: Model<Channel>);

  // CRUD operations
  async find(filter: FilterQuery<Channel>): Promise<Channel[]>;
  async findOne(filter: FilterQuery<Channel>): Promise<Channel | null>;
  async findById(id: string): Promise<Channel | null>;
  async create(data: Partial<Channel>): Promise<Channel>;
  async update(id: string, data: Partial<Channel>): Promise<Channel | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<Channel>>;
}
```

### `ClientKeyRepo`

**File:** `@core/repos/clientkey.repo.ts`

**Class Definition:**
```typescript
export class ClientKeyRepo extends BaseRepo<ClientKey> {
  constructor(model: Model<ClientKey>);

  // CRUD operations
  async find(filter: FilterQuery<ClientKey>): Promise<ClientKey[]>;
  async findOne(filter: FilterQuery<ClientKey>): Promise<ClientKey | null>;
  async findById(id: string): Promise<ClientKey | null>;
  async create(data: Partial<ClientKey>): Promise<ClientKey>;
  async update(id: string, data: Partial<ClientKey>): Promise<ClientKey | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<ClientKey>>;
}
```

### `RoutingRuleRepo`

**File:** `@core/repos/routingrule.repo.ts`

**Class Definition:**
```typescript
export class RoutingRuleRepo extends BaseRepo<RoutingRule> {
  constructor(model: Model<RoutingRule>);

  // CRUD operations
  async find(filter: FilterQuery<RoutingRule>): Promise<RoutingRule[]>;
  async findOne(filter: FilterQuery<RoutingRule>): Promise<RoutingRule | null>;
  async findById(id: string): Promise<RoutingRule | null>;
  async create(data: Partial<RoutingRule>): Promise<RoutingRule>;
  async update(id: string, data: Partial<RoutingRule>): Promise<RoutingRule | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<RoutingRule>>;
}
```

### `DeliveryRepo`

**File:** `@core/repos/delivery.repo.ts`

**Class Definition:**
```typescript
export class DeliveryRepo extends BaseRepo<Delivery> {
  constructor(model: Model<Delivery>);

  // CRUD operations
  async find(filter: FilterQuery<Delivery>): Promise<Delivery[]>;
  async findOne(filter: FilterQuery<Delivery>): Promise<Delivery | null>;
  async findById(id: string): Promise<Delivery | null>;
  async create(data: Partial<Delivery>): Promise<Delivery>;
  async update(id: string, data: Partial<Delivery>): Promise<Delivery | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<Delivery>>;
}
```

### `PendingReportRepo`

**File:** `@core/repos/pendingreport.repo.ts`

**Class Definition:**
```typescript
export class PendingReportRepo extends BaseRepo<PendingReport> {
  constructor(model: Model<PendingReport>);

  // CRUD operations
  async find(filter: FilterQuery<PendingReport>): Promise<PendingReport[]>;
  async findOne(filter: FilterQuery<PendingReport>): Promise<PendingReport | null>;
  async findById(id: string): Promise<PendingReport | null>;
  async create(data: Partial<PendingReport>): Promise<PendingReport>;
  async update(id: string, data: Partial<PendingReport>): Promise<PendingReport | null>;
  async delete(id: string): Promise<boolean>;

  // Pagination
  async paginate(options: PaginateOptions): Promise<PaginateResult<PendingReport>>;
}
```

## Models

Location: `@core/models/`

Mongoose models with schema definitions.

### `UserModel`

**File:** `@core/models/user.model.ts`

**Export:**
```typescript
export const UserModel: Model<User>;
```

**Schema Fields:**
- `orgIds`: `objectId[]`

### `ProfileModel`

**File:** `@core/models/profile.model.ts`

**Export:**
```typescript
export const ProfileModel: Model<Profile>;
```

**Schema Fields:**
- `userId`: `objectId` (required)
- `firstName`: `string`
- `lastName`: `string`
- `avatarUrl`: `url`
- `bio`: `string`
- `street`: `string`
- `city`: `string`
- `region`: `string`
- `postal`: `string`
- `country`: `string`
- `timezone`: `string`
- `locale`: `string`
- `phone`: `string`
- `website`: `url`

### `RoleModel`

**File:** `@core/models/role.model.ts`

**Export:**
```typescript
export const RoleModel: Model<Role>;
```

**Schema Fields:**
- `key`: `string` (required)
- `label`: `string`
- `description`: `string`
- `permissions`: `string[]`
- `isSystem`: `boolean`

### `ApiKeyModel`

**File:** `@core/models/apikey.model.ts`

**Export:**
```typescript
export const ApiKeyModel: Model<ApiKey>;
```

**Schema Fields:**
- `ownerId`: `string` (required)
- `name`: `string` (required)
- `lastEight`: `string`
- `userId`: `objectId`
- `scopes`: `string[]`
- `lastUsedAt`: `isoDate`
- `expiresAt`: `isoDate`
- `revoked`: `boolean`
- `note`: `string`
- `tenantId`: `string`
- `allTenants`: `boolean`
- `permissions`: `string[]`

### `PasswordResetTokenModel`

**File:** `@core/models/passwordresettoken.model.ts`

**Export:**
```typescript
export const PasswordResetTokenModel: Model<PasswordResetToken>;
```

**Schema Fields:**
- `userId`: `objectId` (required)
- `expiresAt`: `isoDate` (required)
- `usedAt`: `isoDate`

### `InvitationModel`

**File:** `@core/models/invitation.model.ts`

**Export:**
```typescript
export const InvitationModel: Model<Invitation>;
```

**Schema Fields:**
- `email`: `string` (required)
- `roles`: `string[]`
- `tenantIds`: `string[]`
- `expiresAt`: `isoDate` (required)
- `acceptedAt`: `isoDate`
- `acceptedUserId`: `objectId`
- `invitedBy`: `objectId`
- `revokedAt`: `isoDate`

### `SettingModel`

**File:** `@core/models/setting.model.ts`

**Export:**
```typescript
export const SettingModel: Model<Setting>;
```

**Schema Fields:**
- `key`: `string` (required)
- `value`: `string` (required)
- `category`: `string`
- `dataType`: `string`
- `encrypted`: `boolean`
- `fieldSchema`: `any`
- `description`: `string`
- `scope`: `enum`
- `tenantId`: `string`
- `userId`: `objectId`

### `LogMessageModel`

**File:** `@core/models/logmessage.model.ts`

**Export:**
```typescript
export const LogMessageModel: Model<LogMessage>;
```

**Schema Fields:**
- `level`: `enum` (required)
- `message`: `string` (required)
- `source`: `string` (required)
- `userId`: `objectId`
- `sessionId`: `string`
- `metadata`: `any`
- `stackTrace`: `string`
- `timestamp`: `isoDate` (required)

### `ScheduledJobModel`

**File:** `@core/models/scheduledjob.model.ts`

**Export:**
```typescript
export const ScheduledJobModel: Model<ScheduledJob>;
```

**Schema Fields:**
- `name`: `string` (required)
- `description`: `string`
- `handler`: `string` (required)
- `scheduleType`: `enum` (required)
- `schedules`: `string[]` (required)
- `timezone`: `string`
- `enabled`: `boolean`
- `timeout`: `int`
- `lastRunAt`: `isoDate`
- `nextRunAt`: `isoDate`
- `lastStatus`: `enum`
- `failureCount`: `int`
- `lastError`: `string`
- `metadata`: `any`
- `lockedUntil`: `isoDate`
- `lockedBy`: `string`

### `JobExecutionModel`

**File:** `@core/models/jobexecution.model.ts`

**Export:**
```typescript
export const JobExecutionModel: Model<JobExecution>;
```

**Schema Fields:**
- `jobId`: `objectId` (required)
- `jobName`: `string` (required)
- `handler`: `string` (required)
- `status`: `enum`
- `startedAt`: `isoDate` (required)
- `completedAt`: `isoDate`
- `duration`: `int`
- `output`: `string`
- `error`: `string`
- `triggeredBy`: `enum`
- `triggeredByUserId`: `objectId`

### `JobSnapshotModel`

**File:** `@core/models/jobsnapshot.model.ts`

**Export:**
```typescript
export const JobSnapshotModel: Model<JobSnapshot>;
```

**Schema Fields:**
- `jobId`: `objectId` (required)
- `handler`: `string` (required)
- `jobExecutionId`: `objectId`
- `bucket`: `string` (required)
- `bucketGrain`: `enum` (required)
- `dimensions`: `any` (required)
- `dimensionHash`: `string` (required)
- `metrics`: `any` (required)
- `capturedAt`: `isoDate` (required)

### `IdempotencyKeyModel`

**File:** `@core/models/idempotencykey.model.ts`

**Export:**
```typescript
export const IdempotencyKeyModel: Model<IdempotencyKey>;
```

**Schema Fields:**
- `key`: `string` (required)
- `method`: `string` (required)
- `path`: `string` (required)
- `requestHash`: `string` (required)
- `statusCode`: `int`
- `responseBody`: `string`
- `status`: `enum`
- `expiresAt`: `isoDate` (required)

### `OrgModel`

**File:** `@core/models/org.model.ts`

**Export:**
```typescript
export const OrgModel: Model<Org>;
```

**Schema Fields:**
- `name`: `string` (required)
- `slug`: `string` (required)
- `active`: `boolean`

### `ProjectModel`

**File:** `@core/models/project.model.ts`

**Export:**
```typescript
export const ProjectModel: Model<Project>;
```

**Schema Fields:**
- `orgId`: `objectId` (required)
- `name`: `string` (required)
- `slug`: `string` (required)
- `description`: `string`
- `active`: `boolean`

### `BackendModel`

**File:** `@core/models/backend.model.ts`

**Export:**
```typescript
export const BackendModel: Model<Backend>;
```

**Schema Fields:**
- `orgId`: `objectId` (required)
- `projectId`: `objectId` (required)
- `provider`: `enum` (required)
- `baseUrl`: `url` (required)
- `trackerProject`: `string` (required)
- `defaultLabels`: `string[]`
- `active`: `boolean`
- `lastCheckStatus`: `enum`
- `lastCheckMessage`: `string`
- `lastCheckAt`: `isoDate`
- `tokenLastChars`: `string`

### `ChannelModel`

**File:** `@core/models/channel.model.ts`

**Export:**
```typescript
export const ChannelModel: Model<Channel>;
```

**Schema Fields:**
- `orgId`: `objectId` (required)
- `projectId`: `objectId` (required)
- `name`: `string` (required)
- `kind`: `enum` (required)
- `chatId`: `string`
- `content`: `enum` (required)
- `onDelivered`: `boolean`
- `onFailed`: `boolean`
- `active`: `boolean`
- `lastStatus`: `enum`
- `lastMessage`: `string`
- `lastAt`: `isoDate`
- `urlLastChars`: `string`
- `secretLastChars`: `string`

### `ClientKeyModel`

**File:** `@core/models/clientkey.model.ts`

**Export:**
```typescript
export const ClientKeyModel: Model<ClientKey>;
```

**Schema Fields:**
- `orgId`: `objectId` (required)
- `projectId`: `objectId` (required)
- `name`: `string` (required)
- `kind`: `enum` (required)
- `labels`: `string[]`
- `titlePrefix`: `string`
- `allowedOrigins`: `string[]`
- `ratePerHour`: `int`
- `active`: `boolean`
- `lastUsedAt`: `isoDate`
- `expiresAt`: `isoDate`
- `keyLastChars`: `string`

### `RoutingRuleModel`

**File:** `@core/models/routingrule.model.ts`

**Export:**
```typescript
export const RoutingRuleModel: Model<RoutingRule>;
```

**Schema Fields:**
- `orgId`: `objectId` (required)
- `projectId`: `objectId` (required)
- `position`: `int`
- `matchKind`: `enum`
- `matchArea`: `string`
- `matchSeverity`: `enum`
- `matchReporterType`: `enum`
- `addLabels`: `string[]`
- `assignee`: `string`
- `titlePrefix`: `string`
- `active`: `boolean`

### `DeliveryModel`

**File:** `@core/models/delivery.model.ts`

**Export:**
```typescript
export const DeliveryModel: Model<Delivery>;
```

**Schema Fields:**
- `orgId`: `objectId` (required)
- `projectId`: `objectId` (required)
- `clientKeyId`: `objectId` (required)
- `receivedAt`: `isoDate` (required)
- `reporterType`: `enum`
- `reporterAgent`: `string`
- `kind`: `enum` (required)
- `area`: `string`
- `severity`: `enum`
- `title`: `string`
- `dedupeKeyHash`: `string`
- `status`: `enum`
- `duplicateOfId`: `objectId`
- `issueRef`: `string`
- `issueUrl`: `url`
- `postedTo`: `string[]`
- `attempts`: `int`
- `error`: `string`

### `PendingReportModel`

**File:** `@core/models/pendingreport.model.ts`

**Export:**
```typescript
export const PendingReportModel: Model<PendingReport>;
```

**Schema Fields:**
- `orgId`: `objectId` (required)
- `deliveryId`: `objectId` (required)
- `expiresAt`: `isoDate` (required)
- `nextAttemptAt`: `isoDate` (required)
- `payloadLastChars`: `string`

## Contracts

Location: `@generated/contracts/`

TypeScript types and Zod validation schemas.

### `User`

**File:** `@generated/contracts/user.ts`

**Type Definition:**
```typescript
export interface User {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  orgIds?: any;
}
```

**Zod Schema:**
```typescript
export const userSchema: z.ZodObject<...>;
```

### `Profile`

**File:** `@generated/contracts/profile.ts`

**Type Definition:**
```typescript
export interface Profile {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
  firstName?: string;
  lastName?: string;
  avatarUrl?: string;
  bio?: string;
  street?: string;
  city?: string;
  region?: string;
  postal?: string;
  country?: string;
  timezone?: string;
  locale?: string;
  phone?: string;
  website?: string;
}
```

**Zod Schema:**
```typescript
export const profileSchema: z.ZodObject<...>;
```

### `Role`

**File:** `@generated/contracts/role.ts`

**Type Definition:**
```typescript
export interface Role {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  key: string;
  label?: string;
  description?: string;
  permissions?: any;
  isSystem?: boolean;
}
```

**Zod Schema:**
```typescript
export const roleSchema: z.ZodObject<...>;
```

### `ApiKey`

**File:** `@generated/contracts/apikey.ts`

**Type Definition:**
```typescript
export interface ApiKey {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  ownerId: string;
  name: string;
  lastEight?: string;
  userId?: string;
  scopes?: any;
  lastUsedAt?: any;
  expiresAt?: any;
  revoked?: boolean;
  note?: string;
  tenantId?: string;
  allTenants?: boolean;
  permissions?: any;
}
```

**Zod Schema:**
```typescript
export const apikeySchema: z.ZodObject<...>;
```

### `PasswordResetToken`

**File:** `@generated/contracts/passwordresettoken.ts`

**Type Definition:**
```typescript
export interface PasswordResetToken {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
  expiresAt: any;
  usedAt?: any;
}
```

**Zod Schema:**
```typescript
export const passwordresettokenSchema: z.ZodObject<...>;
```

### `Invitation`

**File:** `@generated/contracts/invitation.ts`

**Type Definition:**
```typescript
export interface Invitation {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  email: string;
  roles?: any;
  tenantIds?: any;
  expiresAt: any;
  acceptedAt?: any;
  acceptedUserId?: string;
  invitedBy?: string;
  revokedAt?: any;
}
```

**Zod Schema:**
```typescript
export const invitationSchema: z.ZodObject<...>;
```

### `Setting`

**File:** `@generated/contracts/setting.ts`

**Type Definition:**
```typescript
export interface Setting {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  key: string;
  value: string;
  category?: string;
  dataType?: string;
  encrypted?: boolean;
  fieldSchema?: any;
  description?: string;
  scope?: any;
  tenantId?: string;
  userId?: string;
}
```

**Zod Schema:**
```typescript
export const settingSchema: z.ZodObject<...>;
```

### `LogMessage`

**File:** `@generated/contracts/logmessage.ts`

**Type Definition:**
```typescript
export interface LogMessage {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  level: any;
  message: string;
  source: string;
  userId?: string;
  sessionId?: string;
  metadata?: any;
  stackTrace?: string;
  timestamp: any;
}
```

**Zod Schema:**
```typescript
export const logmessageSchema: z.ZodObject<...>;
```

### `ScheduledJob`

**File:** `@generated/contracts/scheduledjob.ts`

**Type Definition:**
```typescript
export interface ScheduledJob {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  name: string;
  description?: string;
  handler: string;
  scheduleType: any;
  schedules: any;
  timezone?: string;
  enabled?: boolean;
  timeout?: any;
  lastRunAt?: any;
  nextRunAt?: any;
  lastStatus?: any;
  failureCount?: any;
  lastError?: string;
  metadata?: any;
  lockedUntil?: any;
  lockedBy?: string;
}
```

**Zod Schema:**
```typescript
export const scheduledjobSchema: z.ZodObject<...>;
```

### `JobExecution`

**File:** `@generated/contracts/jobexecution.ts`

**Type Definition:**
```typescript
export interface JobExecution {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  jobId: string;
  jobName: string;
  handler: string;
  status?: any;
  startedAt: any;
  completedAt?: any;
  duration?: any;
  output?: string;
  error?: string;
  triggeredBy?: any;
  triggeredByUserId?: string;
}
```

**Zod Schema:**
```typescript
export const jobexecutionSchema: z.ZodObject<...>;
```

### `JobSnapshot`

**File:** `@generated/contracts/jobsnapshot.ts`

**Type Definition:**
```typescript
export interface JobSnapshot {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  jobId: string;
  handler: string;
  jobExecutionId?: string;
  bucket: string;
  bucketGrain: any;
  dimensions: any;
  dimensionHash: string;
  metrics: any;
  capturedAt: any;
}
```

**Zod Schema:**
```typescript
export const jobsnapshotSchema: z.ZodObject<...>;
```

### `IdempotencyKey`

**File:** `@generated/contracts/idempotencykey.ts`

**Type Definition:**
```typescript
export interface IdempotencyKey {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  key: string;
  method: string;
  path: string;
  requestHash: string;
  statusCode?: any;
  responseBody?: string;
  status?: any;
  expiresAt: any;
}
```

**Zod Schema:**
```typescript
export const idempotencykeySchema: z.ZodObject<...>;
```

### `Org`

**File:** `@generated/contracts/org.ts`

**Type Definition:**
```typescript
export interface Org {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  name: string;
  slug: string;
  active?: boolean;
}
```

**Zod Schema:**
```typescript
export const orgSchema: z.ZodObject<...>;
```

### `Project`

**File:** `@generated/contracts/project.ts`

**Type Definition:**
```typescript
export interface Project {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  orgId: string;
  name: string;
  slug: string;
  description?: string;
  active?: boolean;
}
```

**Zod Schema:**
```typescript
export const projectSchema: z.ZodObject<...>;
```

### `Backend`

**File:** `@generated/contracts/backend.ts`

**Type Definition:**
```typescript
export interface Backend {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  orgId: string;
  projectId: string;
  provider: any;
  baseUrl: string;
  trackerProject: string;
  defaultLabels?: any;
  active?: boolean;
  lastCheckStatus?: any;
  lastCheckMessage?: string;
  lastCheckAt?: any;
  tokenLastChars?: string;
}
```

**Zod Schema:**
```typescript
export const backendSchema: z.ZodObject<...>;
```

### `Channel`

**File:** `@generated/contracts/channel.ts`

**Type Definition:**
```typescript
export interface Channel {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  orgId: string;
  projectId: string;
  name: string;
  kind: any;
  chatId?: string;
  content: any;
  onDelivered?: boolean;
  onFailed?: boolean;
  active?: boolean;
  lastStatus?: any;
  lastMessage?: string;
  lastAt?: any;
  urlLastChars?: string;
  secretLastChars?: string;
}
```

**Zod Schema:**
```typescript
export const channelSchema: z.ZodObject<...>;
```

### `ClientKey`

**File:** `@generated/contracts/clientkey.ts`

**Type Definition:**
```typescript
export interface ClientKey {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  orgId: string;
  projectId: string;
  name: string;
  kind: any;
  labels?: any;
  titlePrefix?: string;
  allowedOrigins?: any;
  ratePerHour?: any;
  active?: boolean;
  lastUsedAt?: any;
  expiresAt?: any;
  keyLastChars?: string;
}
```

**Zod Schema:**
```typescript
export const clientkeySchema: z.ZodObject<...>;
```

### `RoutingRule`

**File:** `@generated/contracts/routingrule.ts`

**Type Definition:**
```typescript
export interface RoutingRule {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  orgId: string;
  projectId: string;
  position?: any;
  matchKind?: any;
  matchArea?: string;
  matchSeverity?: any;
  matchReporterType?: any;
  addLabels?: any;
  assignee?: string;
  titlePrefix?: string;
  active?: boolean;
}
```

**Zod Schema:**
```typescript
export const routingruleSchema: z.ZodObject<...>;
```

### `Delivery`

**File:** `@generated/contracts/delivery.ts`

**Type Definition:**
```typescript
export interface Delivery {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  orgId: string;
  projectId: string;
  clientKeyId: string;
  receivedAt: any;
  reporterType?: any;
  reporterAgent?: string;
  kind: any;
  area?: string;
  severity?: any;
  title?: string;
  dedupeKeyHash?: string;
  status?: any;
  duplicateOfId?: string;
  issueRef?: string;
  issueUrl?: string;
  postedTo?: any;
  attempts?: any;
  error?: string;
}
```

**Zod Schema:**
```typescript
export const deliverySchema: z.ZodObject<...>;
```

### `PendingReport`

**File:** `@generated/contracts/pendingreport.ts`

**Type Definition:**
```typescript
export interface PendingReport {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  orgId: string;
  deliveryId: string;
  expiresAt: any;
  nextAttemptAt: any;
  payloadLastChars?: string;
}
```

**Zod Schema:**
```typescript
export const pendingreportSchema: z.ZodObject<...>;
```

## Metadata

Location: `@generated/contracts/metadata/`

Field metadata for dynamic UI generation and validation.

**Usage:**
```typescript
import { userMetadata } from '@generated/contracts/metadata/user.metadata';

// Access field info
const fields = userMetadata.fields;
const filters = userMetadata.filters;
const indexes = userMetadata.indexes;
```

## HTTP Handlers

Location: `@core/http/core/`

Request handlers for HTTP endpoints.

### `userHandlers`

**File:** `@core/http/core/user-handlers.ts`

**Exports:**
```typescript
export const userHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `profileHandlers`

**File:** `@core/http/core/profile-handlers.ts`

**Exports:**
```typescript
export const profileHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `roleHandlers`

**File:** `@core/http/core/role-handlers.ts`

**Exports:**
```typescript
export const roleHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `apikeyHandlers`

**File:** `@core/http/core/apikey-handlers.ts`

**Exports:**
```typescript
export const apikeyHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `passwordresettokenHandlers`

**File:** `@core/http/core/passwordresettoken-handlers.ts`

**Exports:**
```typescript
export const passwordresettokenHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `invitationHandlers`

**File:** `@core/http/core/invitation-handlers.ts`

**Exports:**
```typescript
export const invitationHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `settingHandlers`

**File:** `@core/http/core/setting-handlers.ts`

**Exports:**
```typescript
export const settingHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `logmessageHandlers`

**File:** `@core/http/core/logmessage-handlers.ts`

**Exports:**
```typescript
export const logmessageHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `scheduledjobHandlers`

**File:** `@core/http/core/scheduledjob-handlers.ts`

**Exports:**
```typescript
export const scheduledjobHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `jobexecutionHandlers`

**File:** `@core/http/core/jobexecution-handlers.ts`

**Exports:**
```typescript
export const jobexecutionHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `jobsnapshotHandlers`

**File:** `@core/http/core/jobsnapshot-handlers.ts`

**Exports:**
```typescript
export const jobsnapshotHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `idempotencykeyHandlers`

**File:** `@core/http/core/idempotencykey-handlers.ts`

**Exports:**
```typescript
export const idempotencykeyHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `orgHandlers`

**File:** `@core/http/core/org-handlers.ts`

**Exports:**
```typescript
export const orgHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `projectHandlers`

**File:** `@core/http/core/project-handlers.ts`

**Exports:**
```typescript
export const projectHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `backendHandlers`

**File:** `@core/http/core/backend-handlers.ts`

**Exports:**
```typescript
export const backendHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `channelHandlers`

**File:** `@core/http/core/channel-handlers.ts`

**Exports:**
```typescript
export const channelHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `clientkeyHandlers`

**File:** `@core/http/core/clientkey-handlers.ts`

**Exports:**
```typescript
export const clientkeyHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `routingruleHandlers`

**File:** `@core/http/core/routingrule-handlers.ts`

**Exports:**
```typescript
export const routingruleHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `deliveryHandlers`

**File:** `@core/http/core/delivery-handlers.ts`

**Exports:**
```typescript
export const deliveryHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```

### `pendingreportHandlers`

**File:** `@core/http/core/pendingreport-handlers.ts`

**Exports:**
```typescript
export const pendingreportHandlers = {
  list: async (request: Request) => Response,
  getById: async (request: Request) => Response,
  create: async (request: Request) => Response,
  update: async (request: Request) => Response,
  delete: async (request: Request) => Response
};
```


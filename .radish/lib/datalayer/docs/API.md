# Ladybug - API Reference

Complete REST API endpoint documentation.

## OpenAPI Specification

This API is documented using OpenAPI 3.0:
- **JSON**: [openapi.json](./openapi.json)
- **YAML**: [openapi.yaml](./openapi.yaml)

Import `openapi.json` into:
- [Swagger Editor](https://editor.swagger.io/) - Interactive documentation
- [Postman](https://www.postman.com/) - API testing
- [Insomnia](https://insomnia.rest/) - API client

## Base URL

Every path below is relative to:

```
<ORIGIN>/api/v1
```

where `<ORIGIN>` is this app's public URL — `http://localhost:5173` under `npm run dev`, and the `ORIGIN` environment variable in any deployed environment.

## Authentication

All endpoints require authentication. Use one of:

**Bearer Token (JWT):**
```
Authorization: Bearer <token>
```

**API Key:**
```
X-API-Key: <api-key>
```

## Standard Response Format

### Success Response
```json
{
  "data": { ... },        // Single object
  "items": [ ... ],       // Array (list endpoints)
  "totalCount": 100,      // Total matching records
  "page": 1,              // Current page (1-indexed)
  "totalPages": 5,        // Total pages
  "limit": 20,            // Items per page (max 200)
  "nextCursor": "abc..."  // Cursor for next page (optional)
}
```

### Error Response
```json
{
  "error": {
    "message": "Validation failed",
    "code": "VALIDATION_ERROR",
    "details": { ... }
  }
}
```

## Endpoints

### User

#### List users
```
GET /api/v1/users
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get User by ID
```
GET /api/v1/users/:id
```

**Response:** 200 OK | 404 Not Found

#### Create User
```
POST /api/v1/users
```

**Request Body:**
```json
{
}
```

**Response:** 201 Created | 400 Validation Error

#### Update User
```
PATCH /api/v1/users/:id
```

**Request Body:** Partial User object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete User
```
DELETE /api/v1/users/:id
```

**Response:** 204 No Content | 404 Not Found

---

### Profile

User profile with personal information and preferences

#### List profiles
```
GET /api/v1/profiles
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get Profile by ID
```
GET /api/v1/profiles/:id
```

**Response:** 200 OK | 404 Not Found

#### Create Profile
```
POST /api/v1/profiles
```

**Request Body:**
```json
{
  "userId": "" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update Profile
```
PATCH /api/v1/profiles/:id
```

**Request Body:** Partial Profile object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete Profile
```
DELETE /api/v1/profiles/:id
```

**Response:** 204 No Content | 404 Not Found

---

### Role

Role definition with permission assignments

#### List roles
```
GET /api/v1/roles
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get Role by ID
```
GET /api/v1/roles/:id
```

**Response:** 200 OK | 404 Not Found

#### Create Role
```
POST /api/v1/roles
```

**Request Body:**
```json
{
  "key": "example" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update Role
```
PATCH /api/v1/roles/:id
```

**Request Body:** Partial Role object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete Role
```
DELETE /api/v1/roles/:id
```

**Response:** 204 No Content | 404 Not Found

---

### ApiKey

Personal API keys for users/integrations; store token hash only

#### List apiKeys
```
GET /api/v1/apikeys
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get ApiKey by ID
```
GET /api/v1/apikeys/:id
```

**Response:** 200 OK | 404 Not Found

#### Create ApiKey
```
POST /api/v1/apikeys
```

**Request Body:**
```json
{
  "ownerId": "example" // required
  "name": "example" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update ApiKey
```
PATCH /api/v1/apikeys/:id
```

**Request Body:** Partial ApiKey object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete ApiKey
```
DELETE /api/v1/apikeys/:id
```

**Response:** 204 No Content | 404 Not Found

---

### PasswordResetToken

Single-use tokens for self-service password reset. Plaintext is never stored — only the SHA-256 hash. TTL auto-cleans expired records.

#### List passwordResetTokens
```
GET /api/v1/passwordresettokens
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get PasswordResetToken by ID
```
GET /api/v1/passwordresettokens/:id
```

**Response:** 200 OK | 404 Not Found

#### Create PasswordResetToken
```
POST /api/v1/passwordresettokens
```

**Request Body:**
```json
{
  "userId": "" // required
  "expiresAt": "" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update PasswordResetToken
```
PATCH /api/v1/passwordresettokens/:id
```

**Request Body:** Partial PasswordResetToken object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete PasswordResetToken
```
DELETE /api/v1/passwordresettokens/:id
```

**Response:** 204 No Content | 404 Not Found

---

### Invitation

A pending invitation to join. Plaintext tokens are never stored — only the SHA-256 hash, the same shape as PasswordResetToken. Single-use via acceptedAt, and TTL auto-cleans expired records.

#### List invitations
```
GET /api/v1/invitations
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get Invitation by ID
```
GET /api/v1/invitations/:id
```

**Response:** 200 OK | 404 Not Found

#### Create Invitation
```
POST /api/v1/invitations
```

**Request Body:**
```json
{
  "email": "example" // required
  "expiresAt": "" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update Invitation
```
PATCH /api/v1/invitations/:id
```

**Request Body:** Partial Invitation object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete Invitation
```
DELETE /api/v1/invitations/:id
```

**Response:** 204 No Content | 404 Not Found

---

### Setting

Key-value configuration storage with scope and type support. Supports system-wide, tenant-scoped, and user-scoped settings with cascade resolution (user → tenant → system).

#### List settings
```
GET /api/v1/settings
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get Setting by ID
```
GET /api/v1/settings/:id
```

**Response:** 200 OK | 404 Not Found

#### Create Setting
```
POST /api/v1/settings
```

**Request Body:**
```json
{
  "key": "example" // required
  "value": "example" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update Setting
```
PATCH /api/v1/settings/:id
```

**Request Body:** Partial Setting object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete Setting
```
DELETE /api/v1/settings/:id
```

**Response:** 204 No Content | 404 Not Found

---

### LogMessage

System and application logging messages

#### List logMessages
```
GET /api/v1/logmessages
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get LogMessage by ID
```
GET /api/v1/logmessages/:id
```

**Response:** 200 OK | 404 Not Found

#### Create LogMessage
```
POST /api/v1/logmessages
```

**Request Body:**
```json
{
  "level": "" // required
  "message": "example" // required
  "source": "example" // required
  "timestamp": "" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update LogMessage
```
PATCH /api/v1/logmessages/:id
```

**Request Body:** Partial LogMessage object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete LogMessage
```
DELETE /api/v1/logmessages/:id
```

**Response:** 204 No Content | 404 Not Found

---

### ScheduledJob

System-managed background tasks with scheduling configuration

#### List scheduledJobs
```
GET /api/v1/scheduledjobs
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get ScheduledJob by ID
```
GET /api/v1/scheduledjobs/:id
```

**Response:** 200 OK | 404 Not Found

#### Create ScheduledJob
```
POST /api/v1/scheduledjobs
```

**Request Body:**
```json
{
  "name": "example" // required
  "handler": "example" // required
  "scheduleType": "" // required
  "schedules": "" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update ScheduledJob
```
PATCH /api/v1/scheduledjobs/:id
```

**Request Body:** Partial ScheduledJob object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete ScheduledJob
```
DELETE /api/v1/scheduledjobs/:id
```

**Response:** 204 No Content | 404 Not Found

---

### JobExecution

Individual execution records for scheduled jobs

#### List jobExecutions
```
GET /api/v1/jobexecutions
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get JobExecution by ID
```
GET /api/v1/jobexecutions/:id
```

**Response:** 200 OK | 404 Not Found

#### Create JobExecution
```
POST /api/v1/jobexecutions
```

**Request Body:**
```json
{
  "jobId": "" // required
  "jobName": "example" // required
  "handler": "example" // required
  "startedAt": "" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update JobExecution
```
PATCH /api/v1/jobexecutions/:id
```

**Request Body:** Partial JobExecution object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete JobExecution
```
DELETE /api/v1/jobexecutions/:id
```

**Response:** 204 No Content | 404 Not Found

---

### JobSnapshot

Point-in-time metric snapshots recorded by scheduled jobs

#### List jobSnapshots
```
GET /api/v1/jobsnapshots
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get JobSnapshot by ID
```
GET /api/v1/jobsnapshots/:id
```

**Response:** 200 OK | 404 Not Found

#### Create JobSnapshot
```
POST /api/v1/jobsnapshots
```

**Request Body:**
```json
{
  "jobId": "" // required
  "handler": "example" // required
  "bucket": "example" // required
  "bucketGrain": "" // required
  "dimensions": "" // required
  "dimensionHash": "example" // required
  "metrics": "" // required
  "capturedAt": "" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update JobSnapshot
```
PATCH /api/v1/jobsnapshots/:id
```

**Request Body:** Partial JobSnapshot object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete JobSnapshot
```
DELETE /api/v1/jobsnapshots/:id
```

**Response:** 204 No Content | 404 Not Found

---

### IdempotencyKey

Prevents duplicate processing of API requests. Stores the key, request fingerprint, and cached response.

#### List idempotencyKeys
```
GET /api/v1/idempotencykeys
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get IdempotencyKey by ID
```
GET /api/v1/idempotencykeys/:id
```

**Response:** 200 OK | 404 Not Found

#### Create IdempotencyKey
```
POST /api/v1/idempotencykeys
```

**Request Body:**
```json
{
  "key": "example" // required
  "method": "example" // required
  "path": "example" // required
  "requestHash": "example" // required
  "expiresAt": "" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update IdempotencyKey
```
PATCH /api/v1/idempotencykeys/:id
```

**Request Body:** Partial IdempotencyKey object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete IdempotencyKey
```
DELETE /api/v1/idempotencykeys/:id
```

**Response:** 204 No Content | 404 Not Found

---

### Org

A walled-off organisation. Everything below belongs to exactly one.

#### List orgs
```
GET /api/v1/orgs
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get Org by ID
```
GET /api/v1/orgs/:id
```

**Response:** 200 OK | 404 Not Found

#### Create Org
```
POST /api/v1/orgs
```

**Request Body:**
```json
{
  "name": "example" // required
  "slug": "example" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update Org
```
PATCH /api/v1/orgs/:id
```

**Request Body:** Partial Org object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete Org
```
DELETE /api/v1/orgs/:id
```

**Response:** 204 No Content | 404 Not Found

---

### Project

A product or app reporting into one tracker project

#### List projects
```
GET /api/v1/projects
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get Project by ID
```
GET /api/v1/projects/:id
```

**Response:** 200 OK | 404 Not Found

#### Create Project
```
POST /api/v1/projects
```

**Request Body:**
```json
{
  "orgId": "" // required
  "name": "example" // required
  "slug": "example" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update Project
```
PATCH /api/v1/projects/:id
```

**Request Body:** Partial Project object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete Project
```
DELETE /api/v1/projects/:id
```

**Response:** 204 No Content | 404 Not Found

---

### Backend

The issue tracker a project files into, with its credentials. Optional when a channel takes full reports.

#### List backends
```
GET /api/v1/backends
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get Backend by ID
```
GET /api/v1/backends/:id
```

**Response:** 200 OK | 404 Not Found

#### Create Backend
```
POST /api/v1/backends
```

**Request Body:**
```json
{
  "orgId": "" // required
  "projectId": "" // required
  "provider": "" // required
  "baseUrl": "" // required
  "trackerProject": "example" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update Backend
```
PATCH /api/v1/backends/:id
```

**Request Body:** Partial Backend object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete Backend
```
DELETE /api/v1/backends/:id
```

**Response:** 204 No Content | 404 Not Found

---

### Channel

A chat or webhook a project's reports go to: Slack, Discord, Telegram or a signed webhook. It posts each report in full, or a one-line alert with the issue link. Its URL and secret are stored encrypted.

#### List channels
```
GET /api/v1/channels
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get Channel by ID
```
GET /api/v1/channels/:id
```

**Response:** 200 OK | 404 Not Found

#### Create Channel
```
POST /api/v1/channels
```

**Request Body:**
```json
{
  "orgId": "" // required
  "projectId": "" // required
  "name": "example" // required
  "kind": "" // required
  "content": "" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update Channel
```
PATCH /api/v1/channels/:id
```

**Request Body:** Partial Channel object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete Channel
```
DELETE /api/v1/channels/:id
```

**Response:** 204 No Content | 404 Not Found

---

### ClientKey

A public key a client (web, app, agent, CLI) uses to file reports into a project. Only its SHA-256 and last 4 characters are stored.

#### List client-keys
```
GET /api/v1/client-keys
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get ClientKey by ID
```
GET /api/v1/client-keys/:id
```

**Response:** 200 OK | 404 Not Found

#### Create ClientKey
```
POST /api/v1/client-keys
```

**Request Body:**
```json
{
  "orgId": "" // required
  "projectId": "" // required
  "name": "example" // required
  "kind": "" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update ClientKey
```
PATCH /api/v1/client-keys/:id
```

**Request Body:** Partial ClientKey object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete ClientKey
```
DELETE /api/v1/client-keys/:id
```

**Response:** 204 No Content | 404 Not Found

---

### RoutingRule

Ordered rule that adds labels, an assignee or a title prefix to matching reports

#### List routing-rules
```
GET /api/v1/routing-rules
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get RoutingRule by ID
```
GET /api/v1/routing-rules/:id
```

**Response:** 200 OK | 404 Not Found

#### Create RoutingRule
```
POST /api/v1/routing-rules
```

**Request Body:**
```json
{
  "orgId": "" // required
  "projectId": "" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update RoutingRule
```
PATCH /api/v1/routing-rules/:id
```

**Request Body:** Partial RoutingRule object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete RoutingRule
```
DELETE /api/v1/routing-rules/:id
```

**Response:** 204 No Content | 404 Not Found

---

### Delivery

Metadata for one received report and what happened to it. Never holds description, screenshot or diagnostics.

#### List deliveries
```
GET /api/v1/deliveries
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get Delivery by ID
```
GET /api/v1/deliveries/:id
```

**Response:** 200 OK | 404 Not Found

#### Create Delivery
```
POST /api/v1/deliveries
```

**Request Body:**
```json
{
  "orgId": "" // required
  "projectId": "" // required
  "clientKeyId": "" // required
  "receivedAt": "" // required
  "kind": "" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update Delivery
```
PATCH /api/v1/deliveries/:id
```

**Request Body:** Partial Delivery object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete Delivery
```
DELETE /api/v1/deliveries/:id
```

**Response:** 204 No Content | 404 Not Found

---

### PendingReport

Encrypted report content held only while the tracker is unreachable; deleted on success or expiry

#### List pending-reports
```
GET /api/v1/pending-reports
```

**Query Parameters:**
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

**Response:** 200 OK

#### Get PendingReport by ID
```
GET /api/v1/pending-reports/:id
```

**Response:** 200 OK | 404 Not Found

#### Create PendingReport
```
POST /api/v1/pending-reports
```

**Request Body:**
```json
{
  "orgId": "" // required
  "deliveryId": "" // required
  "expiresAt": "" // required
  "nextAttemptAt": "" // required
}
```

**Response:** 201 Created | 400 Validation Error

#### Update PendingReport
```
PATCH /api/v1/pending-reports/:id
```

**Request Body:** Partial PendingReport object

**Response:** 200 OK | 400 Validation Error | 404 Not Found

#### Delete PendingReport
```
DELETE /api/v1/pending-reports/:id
```

**Response:** 204 No Content | 404 Not Found

---

## Metadata Endpoints

### Get Content Metadata
```
GET /api/v1/content/metadata
```

Returns metadata for all content types (entities).

### Get Field Metadata
```
GET /api/v1/schema/metadata/:entityType/fields
```

Returns field definitions for a specific entity type.


# Authentication & Authorization

Radish CLI generates a complete authentication and authorization system with role-based permissions, API key support, and framework integration.

## Overview

The generated system provides:

- **Authentication** - User login, registration, password management
- **Authorization** - Role-based permissions with fine-grained control
- **API Keys** - Programmatic access with scoped permissions
- **Session Management** - Signed session cookies (HMAC-SHA256) with httpOnly, Secure flags
- **Framework Integration** - Ready-to-use helpers for SvelteKit and Fastify
- **Setup Wizard** - First-run admin creation at /setup with tenant auto-detection

## Core Concepts

### Authentication vs Authorization

- **Authentication** - Who is the user? (login, sessions, API keys)
- **Authorization** - What can they do? (roles, permissions, ownership)

### Permission Format

Permissions follow the pattern: `entity:action[:scope]`

**Basic Permissions:**
```
user:view:all     - View all users
user:view:own     - View own user record
concept:create    - Create concepts
system:admin      - Full system access (wildcard)
```

**Field-Conditional Permissions:**

Fine-grained access control based on field values:

```
comment:view:private:true:all   - View private comments (all users)
post:edit:status:draft:own      - Edit draft posts (own only)
blog:view:visibility:team:all   - View team-visible blogs
```

Format: `entity:action:field:value[:scope]`

### Role Architecture

**Builtin Roles** - Fast, no DB queries, defined in code:
- `USER` - Default user role with own-scoped permissions
- `ADMIN` - Full system access
- `API` - API key role

**Custom Roles** - Flexible, defined in roles blueprint:
- Stored in database
- Cached for performance
- Defined in `{app}.roles.json`

## Generated Endpoints

### Authentication

#### Register User

```http
POST /api/v1/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securepassword",
  "displayName": "John Doe"
}
```

**Response:**
```json
{
  "user": {
    "id": "...",
    "email": "user@example.com",
    "displayName": "John Doe"
  },
  "token": "eyJhbGciOi..."
}
```

#### Login

**Password Login:**
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "authType": "password",
  "email": "user@example.com",
  "password": "securepassword"
}
```

**LDAP Login:**
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "authType": "ldap",
  "email": "user@company.com",
  "password": "ldappassword"
}
```

> **Security:** the request body may **not** carry an `ldapConfig`. A request that
> includes one is rejected with `400 LDAP_CONFIG_NOT_ACCEPTED`. The directory
> configuration decides which server is allowed to say that a password is
> correct and which roles it may assign, so accepting it from an unauthenticated
> body is a complete authentication bypass: a caller points `url` at a directory
> they control, answers their own password challenge, and is issued a signed
> session for any account they name. It is resolved server-side only.

LDAP configuration sources (priority order):
1. Environment variables (`LDAP_URL`, `LDAP_BASE_DN`, etc.)
2. Database settings (key: `ldap`)

The resolved config must carry `enabled: true` or the `ldap` branch refuses to
run (`400 LDAP_DISABLED`); with no config at all the response is
`400 LDAP_NOT_CONFIGURED`. Env config is enabled by presence, unless
`LDAP_ENABLED=false`. When `domains` is set, an email address outside that
allow-list is refused — answered as `401 BAD_CREDENTIALS` so the endpoint does
not disclose which domains the directory serves. Bare directory usernames carry
no domain and are not subject to that check.

> **Security:** LDAP filter values are automatically escaped per RFC 4515 to prevent LDAP injection attacks. Special characters in usernames (`*`, `(`, `)`, `\`, NUL) are hex-encoded before interpolation into the filter template.

**Roles.** A directory can only assign roles an administrator mapped to it.
`roleMapping` matches are merged into the roles an existing account already
holds — never replacing them — so a locally assigned role survives a login.
`defaultRoles` applies only when provisioning a brand-new account under
`createLocalUser`.

#### Logout

```http
POST /api/v1/auth/logout
Authorization: Bearer <token>
```

#### Change Password

```http
POST /api/v1/auth/change-password
Authorization: Bearer <token>
Content-Type: application/json

{
  "currentPassword": "oldpass",
  "newPassword": "newpass"
}
```

#### Forgot Password

```http
POST /api/v1/auth/forgot-password
Content-Type: application/json

{ "email": "user@example.com" }
```

**Response — always, for every address:**
```json
{ "sent": true }
```

The same body comes back whether the address has an account, has none, or
belongs to someone whose password lives in a directory. That is the endpoint's
purpose, not an oversight: anything that distinguished the cases would let an
unauthenticated caller enumerate who has an account here. Resist the urge to
make it more helpful — a different message, a different status, or a visibly
different response time all undo it.

The emailed link points at `/reset-password/<token>` on the app's **declared**
origin, never on the origin of the request that asked for the reset. That
request is unauthenticated, so its `Host` header is chosen by whoever sent it,
and a link built from it would mail an attacker's domain to the victim's inbox
with a live reset token on the end. Set `ORIGIN` in production; without it
`absoluteUrl()` throws and nothing is sent. See
[Public origin](./routes.md#public-origin).

Tokens are hashed before storage, expire after one hour, and are single-use.
Requesting a new one invalidates any outstanding token for that account.

#### Reset Password

```http
POST /api/v1/auth/reset-password
Content-Type: application/json

{ "token": "<from the emailed link>", "newPassword": "newsecret" }
```

| Error | Meaning |
|-------|---------|
| `INVALID_TOKEN` | No such token |
| `TOKEN_USED` | Already spent |
| `TOKEN_EXPIRED` | Older than one hour |
| `DIRECTORY_MANAGED` | The account's password lives in LDAP — see below |

`GET /api/v1/auth/validate-token?token=...` answers `{ valid }` without
consuming the token. The generated page uses it on load, so that a mail client
which prefetches the link does not burn the token before anyone clicks it.

#### The pages

`radish create admin` generates both halves of the flow:

| Route | Purpose |
|-------|---------|
| `(public)/forgot-password` | Request a link |
| `(public)/reset-password/[token]` | Choose a new password |

**`[token]`'s path is fixed by the service.** `forgotPassword` mails
`absoluteUrl('/reset-password/' + plaintext)`, so the route and that string are
one decision expressed in two generators. If you move the route, move the link —
for most of this project's life the service mailed that path and no page existed
there, so every reset link a generated app sent landed on a 404.

The only link into the flow is on the login page, which is **app-owned**: an app
generated before the flow existed keeps a working reset that nobody can find
until someone adds

```svelte
<a href="/forgot-password">Forgot your password?</a>
```

to `src/routes/(public)/login/+page.svelte` by hand.

#### Directory-managed accounts

`User.authProvider` records where an account's password lives: `local` (the
default) or `ldap`. `loginLDAP` stamps `ldap` on the accounts it provisions, and
backfills it on login for accounts provisioned before the field existed — but
only when the account has no local password hash.

**A directory account is never given a local password.** `forgotPassword` mints
no token for it, and `resetPassword` refuses one minted before the account was
linked. The reason is not tidiness: completing a reset writes a local
`passwordHash`, and `loginPassword` accepts it from then on. That is a credential
the directory cannot see and cannot revoke, so disabling the account in AD stops
locking the person out of this app — central deprovisioning defeated, which is
the one thing an organisation runs a directory for.

They are told instead. `forgotPassword` mails a note saying their organisation
holds the password, and still answers `{ sent: true }`, because answering
differently would reveal which addresses are directory accounts.

`changePassword` throws `DIRECTORY_MANAGED` rather than `FORBIDDEN` for the same
accounts — "there is nothing here to change" is a different thing from "you may
not".

> **The test is `authProvider === 'ldap'`, not the absence of a password hash.**
> Two kinds of account have no local hash and are *not* directory-managed: every
> row written before the field existed, and every account `importUser()` created
> without one precisely so its holder could set one through this flow. Reading
> absence as "directory" would lock out exactly the people with no other way in.

An account that has **both** a directory entry and a local password stays
`local`. Someone chose to give it both — an administrator set a password, or the
account predates LDAP being switched on — and withdrawing its reset would strand
people the directory cannot help.

### User Management

#### Get Current User

```http
GET /api/v1/auth/me
Authorization: Bearer <token>
```

#### List Users (Admin)

```http
GET /api/v1/users?limit=20&cursor=...
Authorization: Bearer <admin-token>
```

#### Update User

```http
PUT /api/v1/users/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "displayName": "Updated Name"
}
```

### Role Management

#### List All Roles

```http
GET /api/v1/roles
Authorization: Bearer <admin-token>
```

**Response:**
```json
{
  "items": [
    {
      "id": "builtin-admin",
      "key": "ADMIN",
      "label": "Administrator",
      "description": "Built-in administrator with all permissions",
      "permissions": ["system:admin"],
      "isSystem": true,
      "isBuiltin": true
    },
    {
      "id": "role-12345",
      "key": "MODERATOR",
      "label": "Moderator",
      "permissions": ["concept:view:all", "concept:edit:all"],
      "isSystem": false,
      "isBuiltin": false
    }
  ]
}
```

#### List Available Permissions

```http
GET /api/v1/roles/available-permissions
Authorization: Bearer <admin-token>
```

**Response:**
```json
[
  {
    "key": "user:view:all",
    "entity": "user",
    "action": "view",
    "scope": "all",
    "label": "View All Users",
    "description": "View all user records"
  }
]
```

#### Create Custom Role

```http
POST /api/v1/roles
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "key": "MODERATOR",
  "label": "Moderator",
  "description": "Can moderate content",
  "permissions": ["user:view:all", "content:edit:all"]
}
```

### API Keys

#### Create API Key

```http
POST /api/v1/apikeys
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "CI/CD Integration",
  "permissions": ["user:view:all", "concept:create"],
  "expiresAt": "2025-12-31T23:59:59Z"
}
```

**Response:**
```json
{
  "id": "...",
  "name": "CI/CD Integration",
  "token": "rk_1234567890abcdef...",
  "lastEight": "...cdef1234",
  "expiresAt": "2025-12-31T23:59:59Z"
}
```

⚠️ **Important**: The `token` is only returned once. Store it securely.

#### Use API Key

```http
GET /api/v1/users
Authorization: Bearer rk_1234567890abcdef...
```

#### List API Keys

```http
GET /api/v1/apikeys
Authorization: Bearer <token>
```

#### Revoke API Key

```http
DELETE /api/v1/apikeys/:id
Authorization: Bearer <token>
```

## Framework Integration

### SvelteKit

The generator creates authentication helpers for SvelteKit.

#### Setup Hook

**`src/hooks.server.ts`:**
```typescript
import { sequence } from '@sveltejs/kit/hooks';
import { telemetryHandle } from '@core/telemetry/middleware';
import { rateLimitHandle } from '@core/middleware/rate-limit';
import { idempotencyHandle } from '@core/middleware/idempotency';
import { authHandle } from '@core/auth/verify';

export const handle = sequence(
  telemetryHandle,
  rateLimitHandle,
  idempotencyHandle,
  authHandle
);
```

This middleware:
- Validates signed session cookies
- Loads user and roles
- Attaches auth to `locals.auth`
- Supports API key authentication

> **`core/hooks/index.ts` composes telemetry, rate limiting, idempotency and auth — and
> nothing imports it.** Your app's `src/hooks.server.ts` builds its own chain and verifies
> auth directly, which is why authentication works and the other three do not run at all. See
> [Rate Limiting](./routes.md#rate-limiting) for what that costs and why it has not simply
> been switched on.

**Note:** No dev auth bypass is generated. Use the `/setup` route to create an admin account for local development.

#### Page Authorization

**`+page.server.ts`:**
```typescript
import { hasPermission } from '.radish/lib/datalayer/core/http/adapters/sveltekit';
import { error } from '@sveltejs/kit';

export async function load({ locals }) {
  // Check permission
  if (!await hasPermission(locals.auth, 'admin:panel:access')) {
    throw error(403, 'Forbidden');
  }

  // Load admin data
  return {
    adminData: await loadAdminData()
  };
}
```

#### Route guards

`@core/auth/route-guards` is the thing to import. Everything else that reads `locals`
either returns an anonymous principal (no refusal) or throws a plain `Error` (a 500).

```typescript
import {
  requireAuth,        // 401 unless authenticated
  requireUser,        // 401/403 unless a human user, not an API key
  requireRole,        // 401, then 403 unless the role is held
  requireUserRole,    // as requireRole, and rejects API keys
  requireAnyRole,
  requireAdmin,       // generated from roles.json — one per role
  // non-throwing:
  isAuthenticated, hasRole, hasAnyRole, principalType
} from '@core/auth/route-guards';

export const load: PageServerLoad = async ({ locals }) => {
  const auth = requireAdmin(locals);          // throws 401/403 with the right status
  return { users: await new UserService(auth).list({}) };
};
```

**In a form action, prefer the predicate when you want the form to re-render:**

```typescript
if (!hasRole(locals, 'ADMIN')) return fail(403, { error: 'Admins only.' });
```

`return fail(...)` — never `throw fail(...)`. `fail()` builds a result object; throwing it
yields a 500. Guards throw and give an error page; predicates let you keep the user on the
form with a message.

**Whether an API key with ADMIN should pass is a decision, not a default.** `requireRole`
accepts one; `requireUserRole` does not.

#### Component Usage

**`+page.svelte`:**
```svelte
<script lang="ts">
  // Runes. The generator targets Svelte 5; `export let data` is the Svelte 4 idiom and
  // will not receive updates in a runes component.
  let { data } = $props();
</script>

{#if data.auth?.userId}
  <p>Welcome, {data.auth.displayName}!</p>

  {#if data.auth.roles?.includes('ADMIN')}
    <a href="/admin">Admin Panel</a>
  {/if}
{:else}
  <a href="/login">Login</a>
{/if}
```

#### Form Actions

**`+page.server.ts`:**
```typescript
import { UserService } from '@generated/datalayer/services';
import { requireAuth, hasRole } from '@core/auth/route-guards';

export const actions = {
  default: async ({ locals, request }) => {
    // Guard FIRST. `createServiceAuthFromLocals` throws a plain Error when there is no
    // principal, which SvelteKit renders as a 500 — so a `throw error(401)` written after
    // it never runs. requireAuth() checks the principal before building ServiceAuth and
    // answers 401 properly.
    const auth = requireAuth(locals);

    const data = await request.formData();
    const service = new UserService(auth);

    await service.update(userId, {
      displayName: data.get('displayName')
    });

    return { success: true };
  }
};
```

### Fastify

For Fastify projects:

```typescript
import { authPlugin, requireAuth, requirePermission } from '.radish/lib/datalayer/core/http/fastify';

// Register auth plugin
await fastify.register(authPlugin);

// Protected route
fastify.get('/admin', {
  preHandler: [requireAuth, requirePermission('admin:access')]
}, async (request, reply) => {
  const user = request.user;
  return { message: 'Admin area', user };
});
```

## Service Authorization

Services automatically enforce permissions and ownership.

### Permission Checks

```typescript
import { ConceptService } from '@generated/datalayer/services';

// Create (requires concept:create permission)
const concept = await ConceptService.create(ctx, {
  title: 'My Idea',
  description: 'Description here'
});

// View all (requires concept:view:all permission)
const allConcepts = await ConceptService.find(ctx, {});

// View own (requires concept:view:own permission)
const myConcepts = await ConceptService.find(ctx, {
  ownerId: ctx.userId
});

// Update (requires concept:edit:all or concept:edit:own + ownership)
await ConceptService.update(ctx, conceptId, {
  title: 'Updated Title'
});
```

### Auth Types

**LocalsAuth** - Type for `locals.auth` in SvelteKit:

```typescript
interface LocalsAuth {
  principal?: Principal;      // User or API key principal
  roles: string[];           // User's roles
  scopes: string[];          // API key scopes
  is: (role: string) => boolean;      // Helper to check role
  has: (scope: string) => boolean;    // Helper to check scope
  requireRole: (role: string) => void;  // Throw if missing role
  requireScope: (scope: string) => void; // Throw if missing scope
}
```

**ServiceAuth** - Type required by service methods:

```typescript
interface ServiceAuth {
  principal?: Principal;
  principalType: 'user' | 'api' | 'anonymous';
  userId?: string;
  apiKeyId?: string;
  roles: string[];
  scopes: string[];
  permissions: string[];
  ownerId?: string;
}
```

Convert between them using `createServiceAuthFromLocals()`:

```typescript
import { createServiceAuthFromLocals } from '@generated/datalayer/services';

const serviceAuth = createServiceAuthFromLocals(locals.auth);
```

### System Auth (Server-Side Operations)

For webhooks, background jobs, seed scripts, cron tasks, or any server-side
operation without a user session, use `systemAuth()`:

```typescript
import { ProductService, systemAuth } from '@generated/datalayer/services';

// System-level access — bypasses all permission checks
const svc = new ProductService(systemAuth());
await svc.create({ name: 'Seeded by system' });
```

With user association (for audit trails):

```typescript
// Associate the operation with a specific user
const svc = new OrderService(systemAuth(triggeredByUserId));
await svc.update(orderId, { status: 'fulfilled' });
```

### systemAuth and tenancy

If the app declares a tenancy boundary, a system principal must say which tenants it is
acting in. It belongs to none itself, so there is nothing to infer:

```ts
systemAuth({ tenantId })           // one tenant — required for any write
systemAuth({ allTenants: true })   // deliberately spans them, e.g. a reporting sweep
systemAuth()                       // 403 on a partitioned entity, read or write
```

The positional form still works and is unaffected in apps with no boundary.

**What `systemAuth()` provides:**

| Property | Value |
|----------|-------|
| `principalType` | `'user'` |
| `userId` | `'system'` (or provided userId) |
| `roles` | `['ADMIN']` |
| `permissions` | `['system:admin']` |
| `ownerId` | `'system'` (or provided userId) |

**When to use:**

| Scenario | Auth to use |
|----------|------------|
| SvelteKit page/action with user session | `fromLocals(locals)` |
| API route with user session | `createServiceAuthFromLocals(locals.auth)` |
| Webhook handler (no user) | `systemAuth()` |
| Background job / cron | `systemAuth()` |
| Seed script | `systemAuth()` |
| Server-side AI operation | `systemAuth(initiatingUserId)` |

**Important:** Prefer user-context auth when a user is available. `systemAuth()`
bypasses all permission checks — use it only when there's genuinely no user context.

### Custom Permission Checks

```typescript
import { hasPermission } from '@generated/datalayer/core/auth/permissions';

async function customLogic(ctx: AuthContext) {
  if (await hasPermission(ctx, 'concept:publish')) {
    // User can publish
  }

  if (await hasPermission(ctx, 'system:admin')) {
    // User is admin
  }
}
```

## Defining Roles

Roles are defined in `{app}.roles.json`:

```json
{
  "version": 1,
  "roles": {
    "EDITOR": {
      "label": "Content Editor",
      "description": "Can edit all content",
      "isSystem": false,
      "permissions": [
        "concept:view:all",
        "concept:edit:all",
        "concept:create",
        "user:view:all"
      ]
    },
    "MODERATOR": {
      "label": "Moderator",
      "description": "Can moderate user content",
      "isSystem": false,
      "permissions": [
        "concept:view:all",
        "concept:edit:all",
        "comment:view:all",
        "comment:delete:all"
      ]
    },
    "REVIEWER": {
      "label": "Reviewer",
      "description": "Can approve concepts",
      "isSystem": false,
      "permissions": [
        "concept:view:all",
        "concept:approve"
      ]
    }
  }
}
```

After modifying roles, sync without touching users:

```bash
radish-cli seed --sync-roles
```

Role seeding now populates permissions from the blueprint — if your `roles.json` defines permissions for a role, those permissions are created/linked during seeding.

> **Note:** When a `/setup` route exists (generated by `create app`), the seed command skips admin user creation. The setup wizard handles first-time admin onboarding instead.

### Built-in Roles

| Role | Purpose | Default Permissions |
|------|---------|-------------------|
| `ADMIN` | System administrator | `system:admin` (grants everything) |
| `USER` | Authenticated user | `view:own`, `create`, `edit:own` on user-owned entities |
| `API` | Programmatic access | `api:access` |
| `ANONYMOUS` | Unauthenticated requests | None (add via roles.json) |
| `MODERATOR` | Content moderation | None (configure per app) |

### Overriding Builtin Roles

Builtin roles (USER, ADMIN) have hardcoded permissions. To customize:

1. Define the role in roles.json with `isSystem: false`
2. Add explicit permissions
3. Run `radish-cli seed --sync-roles`

The service checks the database first — DB permissions override builtins.

```json
{
  "USER": {
    "label": "Standard User",
    "isSystem": false,
    "permissions": [
      "product:view:all",
      "order:view:own",
      "order:create"
    ]
  }
}
```

### Anonymous / Public Access

The ANONYMOUS role is assigned to all unauthenticated requests. Services check
RBAC permissions before requiring authentication, so if ANONYMOUS has the right
permission, the request proceeds without login.

```json
{
  "ANONYMOUS": {
    "label": "Anonymous",
    "isSystem": false,
    "permissions": [
      "product:view:all",
      "category:view:all"
    ]
  }
}
```

This makes products and categories publicly readable. Write operations still
require authentication.

## Security Best Practices

### 1. Session Security

Radish uses HMAC-SHA256 signed session cookies — not raw user IDs or JWTs stored in localStorage.

**How it works:**
- On login/register, the server creates a signed token: `userId.timestamp.signature`
- The signature is computed as `HMAC-SHA256(userId.timestamp, SESSION_SECRET)`
- The token is set as an httpOnly, Secure, SameSite=Strict cookie
- On each request, the signature is verified with constant-time comparison
- Legacy unsigned cookies are rejected (no backward compatibility)

**Cookie naming:** The cookie name is derived from the app name: `{appName}_uid` (e.g., `myapp_uid`). This prevents cookie collisions when running multiple Radish apps on the same domain.

### 2. Password Requirements

```typescript
// Configure in user service
const PASSWORD_MIN_LENGTH = 12;
const REQUIRE_SPECIAL_CHARS = true;
```

### 3. API Key Management

- Set expiration dates on all API keys
- Use principle of least privilege (minimal permissions)
- Rotate keys regularly
- Revoke immediately when compromised

### 4. Permission Scoping

```json
// ✅ Good - Specific permissions
{
  "permissions": [
    "concept:view:own",
    "concept:edit:own"
  ]
}

// ❌ Avoid - Overly broad
{
  "permissions": [
    "system:admin"
  ]
}
```

### 5. Rate Limiting

Radish generates a builtin in-memory sliding window rate limiter.

> **It is not applied automatically.** The hooks that would apply it are composed in
> `core/hooks/index.ts`, which nothing imports — so a generated app has no automatic rate
> limiting and emits no `x-ratelimit-*` headers. The explicit helpers below do work.
> [Rate Limiting](./routes.md#rate-limiting) has the detail, including why switching it on
> needs the proxy-address question answered first.

**Default limits the tiers carry, for when the middleware is wired:**

| Tier | Limit | Routes |
|------|-------|--------|
| `auth` | 20 req/min | `/api/v1/auth/*` (login, register) |
| `api` | 100 req/min per principal | All authenticated `/api/*` routes |
| `public` | 60 req/min per address | All other `/api/*` routes |

A limited request gets `429` with a `retry-after` header.

**Custom endpoint rate limiting:**

For routes outside the generated `/api/v1/` paths (e.g., widget endpoints,
uploads, webhooks), use the reusable rate limiting utilities:

```typescript
// Option 1: Direct check in any +server.ts
import { rateLimit } from '@core/middleware/rate-limit';

export const POST: RequestHandler = async (event) => {
  const limited = rateLimit(event, { maxRequests: 5, windowMs: 60_000 });
  if (limited) return limited;
  // ... handle request
};
```

```typescript
// Option 2: Register a named tier for reuse across routes
import { registerTier, rateLimit } from '@core/middleware/rate-limit';

registerTier('widget-submit', { maxRequests: 5, windowMs: 60_000 });
registerTier('upload', { maxRequests: 10, windowMs: 300_000 });

// Then in any +server.ts:
const limited = rateLimit(event, 'widget-submit');
if (limited) return limited;
```

```typescript
// Option 3: Wrapper pattern for clean endpoint definitions
import { withRateLimit } from '@core/middleware/rate-limit';

export const POST = withRateLimit(
  { maxRequests: 5, windowMs: 60_000 },
  async (event) => {
    const body = await event.request.json();
    return json({ ok: true });
  }
);
```

All three options use the same sliding window implementation and in-memory
store as the builtin middleware. For production with multiple instances,
swap to Redis-backed storage.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `LDAP_URL` | LDAP server URL | - |
| `LDAP_BASE_DN` | LDAP base DN | - |
| `LDAP_USER_FILTER` | LDAP user filter | `(uid={username})` |
| `SESSION_SECRET` | Secret for signing session cookies (preferred) | - |
| `RADISH_ENCRYPTION_KEY` | Fallback secret when SESSION_SECRET is not set | - |

## Setup Wizard

Generated apps include a `/setup` route for first-time admin creation. This replaces the need to manually seed an admin user.

### How It Works

1. On first launch, `hooks.server.ts` checks if any admin user exists
2. If no admin exists, unauthenticated requests are redirected to `/setup`
3. The setup form collects: name, email, password, and optionally a tenant entity
4. On submit, it creates the user, assigns the ADMIN role (with `system:admin` permission), and signs a session cookie

### Tenant Auto-Detection

If your blueprint uses `scope.through` on entities (e.g., scoping orders through an Organization), the setup wizard automatically detects the tenant entity and includes a field for creating the first tenant record. The new admin is linked to this tenant via the member array field.

### Environment Requirements

The setup wizard requires either `SESSION_SECRET` or `RADISH_ENCRYPTION_KEY` to be set in `.env` for cookie signing.

## Troubleshooting

### "Invalid token" errors

**Cause:** Token expired or invalid secret.

**Solution:**
- Check `SESSION_SECRET` is consistent across deployments
- Verify token hasn't expired
- Check Authorization header format: `Bearer <token>`

### Permission denied errors

**Cause:** User lacks required permission.

**Solution:**
1. Check user's roles: `GET /api/v1/auth/me`
2. Verify role permissions: `GET /api/v1/roles`
3. Update roles blueprint if needed
4. Regenerate after blueprint changes

### LDAP authentication failing

**Cause:** Incorrect LDAP configuration.

**Solution:**
1. Test LDAP connection: `GET /api/v1/auth/test-ldap`
2. Verify `LDAP_URL`, `LDAP_BASE_DN` environment variables
3. Check user filter pattern matches your LDAP schema
4. Review LDAP server logs for connection errors

## Next Steps

- [API Integration Guide](../guides/api-integration.md) - Connect external clients, API keys, querying
- [Roles & Permissions Blueprint](../blueprints/roles-permissions.md) - Define custom roles
- [Access Control](./access-control.md) - Ownership and field-level security
- [Generated Services](../datalayer/services.md) - Using authenticated services

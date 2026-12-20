/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     User
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

// Generated entity metadata - preserves all YAML business information
export const UserEntityMetadata = {
  label: "User",
    description: "User entity",
    plural: "users",
    ownership: "user",
    filters: [
  "email",
  "roles",
  "isActive",
  "authProvider"
],
    searchFields: [
  "email",
  "displayName"
],
    indexes: [
  {
    "fields": [
      "email"
    ],
    "unique": true
},
  {
    "fields": [
      "email"
    ],
    "unique": true
}
],
    entityId: ""
} as const;
export const UserFieldsMetadata = {
  email: {
    type: "string",
    label: "Email",
    required: true,
    search: true,
    validation: {
      required: true,
    }
  },
    displayName: {
    type: "string",
    label: "Display Name",
    required: true,
    search: true,
    validation: {
      required: true,
    }
  },
    passwordHash: {
    type: "string",
    required: true,
    internal: true,
    expose: {
  "read": false
  },
    validation: {
      required: true,
    }
  },
    roles: {
    type: "string[]",
    label: "Roles",
    default: [
  "USER"
],
    validation: {
}
  },
    lastLoginAt: {
    type: "isoDate",
    label: "Last login",
    optional: true,
    validation: {
      optional: true,
    }
  },
    isActive: {
    type: "boolean",
    label: "Active",
    default: true,
    validation: {
}
  },
    authProvider: {
    type: "enum",
    label: "Auth Provider",
    default: "local",
    values: [
  "local",
  "ldap"
],
    validation: {
}
  },
    permissions: {
    type: "string[]",
    label: "Direct Permissions",
    description: "Per-user permissions held alongside roles. NOT consulted by the generated access layer — a user principal resolves its permissions from roles only (core/auth/verify.ts reads `permissions` off an API KEY, not off a user). An app that wants these enforced must read them itself. Declared because seven apps inherited it from the builtin fork and regeneration must not silently drop a populated field.",
    default: [],
    validation: {
}
  },
    registrationSource: {
    type: "string",
    label: "Registration Source",
    default: "register",
    validation: {
}
  },
    tenantId: {
    type: "string",
    label: "Tenant/Portal ID",
    optional: true,
    validation: {
      optional: true,
    }
  },
    orgIds: {
    type: "objectId[]",
    label: "Organisations",
    ref: "Org",
    validation: {
}
}
} as const;
export type UserEntityMetadata = typeof UserEntityMetadata;
export type UserFieldsMetadata = typeof UserFieldsMetadata;
export type UserFieldMetadata<T extends keyof UserFieldsMetadata> = UserFieldsMetadata[T];
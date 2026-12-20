/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Setting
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
export const SettingEntityMetadata = {
  label: "Setting",
    description: "Key-value configuration storage with scope and type support. Supports system-wide, tenant-scoped, and user-scoped settings with cascade resolution (user → tenant → system).",
    plural: "settings",
    ownership: "system",
    filters: [
  "key",
  "category",
  "dataType",
  "scope",
  "tenantId",
  "userId"
],
    searchFields: [
  "key"
],
    indexes: [
  {
    "fields": [
      "key",
      "scope",
      "tenantId",
      "userId"
    ],
    "unique": true,
    "sparse": true
},
  {
    "fields": [
      "category",
      "scope"
    ]
},
  {
    "fields": [
      "tenantId",
      "scope"
    ]
}
],
    entityId: ""
} as const;
export const SettingFieldsMetadata = {
  key: {
    type: "string",
    label: "Key",
    required: true,
    search: true,
    validation: {
      required: true,
    }
  },
    value: {
    type: "string",
    label: "Value",
    required: true,
    validation: {
      required: true,
    }
  },
    category: {
    type: "string",
    label: "Category",
    default: "general",
    validation: {
}
  },
    dataType: {
    type: "string",
    label: "Data Type",
    default: "string",
    validation: {
}
  },
    encrypted: {
    type: "boolean",
    label: "Encrypted",
    description: "Deprecated — use fieldSchema with encryptedKey field types instead",
    default: false,
    validation: {
}
  },
    fieldSchema: {
    type: "any",
    label: "Field Schema",
    description: "Per-field type declarations for object values. Fields marked 'encryptedKey' are encrypted at rest.",
    optional: true,
    validation: {
      optional: true,
    }
  },
    description: {
    type: "string",
    label: "Description",
    optional: true,
    validation: {
      optional: true,
    }
  },
    scope: {
    type: "enum",
    label: "Scope",
    default: "system",
    values: [
  "system",
  "tenant",
  "user"
],
    validation: {
}
  },
    tenantId: {
    type: "string",
    label: "Tenant ID (for tenant-scoped settings)",
    optional: true,
    validation: {
      optional: true,
    }
  },
    userId: {
    type: "objectId",
    label: "User (for user-scoped settings)",
    optional: true,
    ref: "User",
    validation: {
      optional: true,
    }
}
} as const;
export type SettingEntityMetadata = typeof SettingEntityMetadata;
export type SettingFieldsMetadata = typeof SettingFieldsMetadata;
export type SettingFieldMetadata<T extends keyof SettingFieldsMetadata> = SettingFieldsMetadata[T];
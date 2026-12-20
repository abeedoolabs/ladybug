/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Role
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
export const RoleEntityMetadata = {
  label: "Role",
    description: "Role definition with permission assignments",
    plural: "roles",
    ownership: "system",
    filters: [
  "key",
  "isSystem"
],
    indexes: [
  {
    "fields": [
      "key"
    ],
    "unique": true
}
],
    entityId: ""
} as const;
export const RoleFieldsMetadata = {
  key: {
    type: "string",
    label: "Role Key",
    required: true,
    validation: {
      required: true,
    }
  },
    label: {
    type: "string",
    label: "Label",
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
    permissions: {
    type: "string[]",
    label: "Permission Keys",
    default: [],
    validation: {
}
  },
    isSystem: {
    type: "boolean",
    label: "System role",
    default: false,
    validation: {
}
}
} as const;
export type RoleEntityMetadata = typeof RoleEntityMetadata;
export type RoleFieldsMetadata = typeof RoleFieldsMetadata;
export type RoleFieldMetadata<T extends keyof RoleFieldsMetadata> = RoleFieldsMetadata[T];
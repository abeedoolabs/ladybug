/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Org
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
export const OrgEntityMetadata = {
  label: "Organisation",
    description: "A walled-off organisation. Everything below belongs to exactly one.",
    plural: "orgs",
    ownership: "system",
    filters: [
  "active"
],
    searchFields: [
  "name"
],
    entityId: ""
} as const;
export const OrgFieldsMetadata = {
  name: {
    type: "string",
    label: "Name",
    required: true,
    search: true,
    validation: {
      required: true,
    }
  },
    slug: {
    type: "string",
    label: "Slug",
    required: true,
    unique: true,
    validation: {
      required: true,
    unique: true,
    }
  },
    active: {
    type: "boolean",
    label: "Active",
    default: true,
    validation: {
}
}
} as const;
export type OrgEntityMetadata = typeof OrgEntityMetadata;
export type OrgFieldsMetadata = typeof OrgFieldsMetadata;
export type OrgFieldMetadata<T extends keyof OrgFieldsMetadata> = OrgFieldsMetadata[T];
/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Project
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
export const ProjectEntityMetadata = {
  label: "Project",
    description: "A product or app reporting into one tracker project",
    plural: "projects",
    ownership: "system",
    filters: [
  "active"
],
    searchFields: [
  "name"
],
    indexes: [
  {
    "fields": [
      "orgId",
      "slug"
    ],
    "unique": true
}
],
    entityId: ""
} as const;
export const ProjectFieldsMetadata = {
  orgId: {
    type: "objectId",
    label: "Organisation",
    required: true,
    ref: "Org",
    validation: {
      required: true,
    }
  },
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
    validation: {
      required: true,
    }
  },
    description: {
    type: "string",
    label: "Description",
    validation: {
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
export type ProjectEntityMetadata = typeof ProjectEntityMetadata;
export type ProjectFieldsMetadata = typeof ProjectFieldsMetadata;
export type ProjectFieldMetadata<T extends keyof ProjectFieldsMetadata> = ProjectFieldsMetadata[T];
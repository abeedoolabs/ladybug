/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Backend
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
export const BackendEntityMetadata = {
  label: "Backend",
    description: "The issue tracker a project files into, with its credentials. Optional when a channel takes full reports.",
    plural: "backends",
    ownership: "system",
    filters: [
  "projectId",
  "provider",
  "active"
],
    indexes: [
  {
    "fields": [
      "orgId",
      "projectId"
    ]
}
],
    entityId: ""
} as const;
export const BackendFieldsMetadata = {
  orgId: {
    type: "objectId",
    label: "Organisation",
    required: true,
    ref: "Org",
    validation: {
      required: true,
    }
  },
    projectId: {
    type: "objectId",
    label: "Project",
    required: true,
    ref: "Project",
    validation: {
      required: true,
    }
  },
    provider: {
    type: "enum",
    label: "Provider",
    required: true,
    values: [
  {
    "key": "gitlab",
    "label": "GitLab"
},
  {
    "key": "github",
    "label": "GitHub"
}
],
    validation: {
      required: true,
    }
  },
    baseUrl: {
    type: "url",
    label: "Base URL",
    required: true,
    validation: {
      required: true,
    }
  },
    trackerProject: {
    type: "string",
    label: "Tracker project (ID, path or owner/repo)",
    required: true,
    validation: {
      required: true,
    }
  },
    token: {
    type: "encryptedKey",
    label: "Access token",
    required: true,
    lastChars: 4,
    displayField: "tokenLastChars",
    encryptedField: "tokenEncrypted",
    internal: true,
    expose: {
  "create": true,
  "update": true,
  "read": false
  },
    validation: {
      required: true,
    }
  },
    defaultLabels: {
    type: "string[]",
    label: "Default labels",
    validation: {
}
  },
    active: {
    type: "boolean",
    label: "Active",
    default: true,
    validation: {
}
  },
    lastCheckStatus: {
    type: "enum",
    label: "Last check",
    default: "never",
    values: [
  "never",
  "ok",
  "failed"
],
    expose: {
  "create": false,
  "update": false
  },
    validation: {
}
  },
    lastCheckMessage: {
    type: "string",
    label: "Last check message",
    expose: {
  "create": false,
  "update": false
  },
    validation: {
}
  },
    lastCheckAt: {
    type: "isoDate",
    label: "Last checked at",
    expose: {
  "create": false,
  "update": false
  },
    validation: {
}
  },
    tokenEncrypted: {
    type: "string",
    label: "Access token Encrypted",
    required: true,
    internal: true,
    validation: {
      required: true,
    }
  },
    tokenLastChars: {
    type: "string",
    label: "Access token (Last 4)",
    optional: true,
    validation: {
      optional: true,
    }
}
} as const;
export type BackendEntityMetadata = typeof BackendEntityMetadata;
export type BackendFieldsMetadata = typeof BackendFieldsMetadata;
export type BackendFieldMetadata<T extends keyof BackendFieldsMetadata> = BackendFieldsMetadata[T];
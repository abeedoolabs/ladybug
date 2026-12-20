/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     ApiKey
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
export const ApiKeyEntityMetadata = {
  label: "API Key",
    description: "Personal API keys for users/integrations; store token hash only",
    plural: "apiKeys",
    ownership: "system",
    filters: [
  "userId",
  "revoked",
  "scopes"
],
    indexes: [
  {
    "fields": [
      "ownerId",
      "tokenHash"
    ],
    "unique": true
},
  {
    "fields": [
      "ownerId",
      "lastEight"
    ],
    "sparse": true
}
],
    entityId: ""
} as const;
export const ApiKeyFieldsMetadata = {
  ownerId: {
    type: "string",
    label: "Owner",
    required: true,
    expose: {
  "contracts": true,
  "read": true,
  "create": false,
  "update": false
  },
    validation: {
      required: true,
    }
  },
    name: {
    type: "string",
    label: "Name",
    required: true,
    validation: {
      required: true,
    }
  },
    tokenHash: {
    type: "string",
    label: "Token hash",
    required: true,
    internal: true,
    validation: {
      required: true,
    }
  },
    lastEight: {
    type: "string",
    label: "Last 8 chars",
    optional: true,
    validation: {
      optional: true,
    }
  },
    userId: {
    type: "objectId",
    label: "User",
    optional: true,
    ref: "User",
    validation: {
      optional: true,
    }
  },
    scopes: {
    type: "string[]",
    label: "Scopes",
    default: [],
    validation: {
}
  },
    lastUsedAt: {
    type: "isoDate",
    label: "Last used at",
    optional: true,
    validation: {
      optional: true,
    }
  },
    expiresAt: {
    type: "isoDate",
    label: "Expires at",
    optional: true,
    validation: {
      optional: true,
    }
  },
    revoked: {
    type: "boolean",
    label: "Revoked",
    default: false,
    validation: {
}
  },
    note: {
    type: "string",
    label: "Note",
    optional: true,
    validation: {
      optional: true,
    }
  },
    tenantId: {
    type: "string",
    label: "Tenant",
    optional: true,
    validation: {
      optional: true,
    }
  },
    allTenants: {
    type: "boolean",
    label: "All tenants",
    default: false,
    validation: {
}
  },
    permissions: {
    type: "string[]",
    label: "Extra permissions",
    optional: true,
    validation: {
      optional: true,
    }
}
} as const;
export type ApiKeyEntityMetadata = typeof ApiKeyEntityMetadata;
export type ApiKeyFieldsMetadata = typeof ApiKeyFieldsMetadata;
export type ApiKeyFieldMetadata<T extends keyof ApiKeyFieldsMetadata> = ApiKeyFieldsMetadata[T];
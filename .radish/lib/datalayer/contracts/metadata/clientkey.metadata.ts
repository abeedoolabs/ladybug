/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     ClientKey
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
export const ClientKeyEntityMetadata = {
  label: "Client key",
    description: "A public key a client (web, app, agent, CLI) uses to file reports into a project. Only its SHA-256 and last 4 characters are stored.",
    plural: "client-keys",
    ownership: "system",
    filters: [
  "projectId",
  "kind",
  "active"
],
    searchFields: [
  "name"
],
    indexes: [
  {
    "fields": [
      "keyHash"
    ],
    "unique": true,
    "sparse": true
},
  {
    "fields": [
      "orgId",
      "projectId"
    ]
}
],
    entityId: ""
} as const;
export const ClientKeyFieldsMetadata = {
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
    name: {
    type: "string",
    label: "Name",
    required: true,
    search: true,
    validation: {
      required: true,
    }
  },
    kind: {
    type: "enum",
    label: "Kind",
    required: true,
    values: [
  {
    "key": "web",
    "label": "Web"
},
  {
    "key": "app",
    "label": "App"
},
  {
    "key": "agent",
    "label": "Agent"
},
  {
    "key": "cli",
    "label": "CLI"
}
],
    validation: {
      required: true,
    }
  },
    key: {
    type: "secretKey",
    label: "Key",
    required: true,
    lastChars: 4,
    displayField: "keyLastChars",
    hashField: "keyHash",
    internal: true,
    expose: {
  "create": true,
  "read": false
  },
    validation: {
      required: true,
    }
  },
    labels: {
    type: "string[]",
    label: "Labels",
    validation: {
}
  },
    titlePrefix: {
    type: "string",
    label: "Title prefix",
    validation: {
}
  },
    allowedOrigins: {
    type: "string[]",
    label: "Allowed origins (web)",
    validation: {
}
  },
    ratePerHour: {
    type: "int",
    label: "Rate per hour",
    default: 30,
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
    lastUsedAt: {
    type: "isoDate",
    label: "Last used",
    expose: {
  "create": false,
  "update": false
  },
    validation: {
}
  },
    expiresAt: {
    type: "isoDate",
    label: "Expires",
    validation: {
}
  },
    keyHash: {
    type: "string",
    label: "Key Hash",
    required: true,
    internal: true,
    validation: {
      required: true,
    }
  },
    keyLastChars: {
    type: "string",
    label: "Key (Last 4)",
    optional: true,
    validation: {
      optional: true,
    }
}
} as const;
export type ClientKeyEntityMetadata = typeof ClientKeyEntityMetadata;
export type ClientKeyFieldsMetadata = typeof ClientKeyFieldsMetadata;
export type ClientKeyFieldMetadata<T extends keyof ClientKeyFieldsMetadata> = ClientKeyFieldsMetadata[T];
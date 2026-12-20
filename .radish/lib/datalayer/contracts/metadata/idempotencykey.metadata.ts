/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     IdempotencyKey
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
export const IdempotencyKeyEntityMetadata = {
  label: "Idempotency Key",
    description: "Prevents duplicate processing of API requests. Stores the key, request fingerprint, and cached response.",
    plural: "idempotencyKeys",
    ownership: "system",
    filters: [
  "key",
  "status"
],
    indexes: [
  {
    "fields": [
      "key"
    ],
    "unique": true
},
  {
    "fields": [
      "expiresAt"
    ]
},
  {
    "fields": [
      "status"
    ]
}
],
    entityId: ""
} as const;
export const IdempotencyKeyFieldsMetadata = {
  key: {
    type: "string",
    label: "Idempotency Key",
    description: "Client-provided UUID sent via Idempotency-Key header",
    required: true,
    validation: {
      required: true,
    }
  },
    method: {
    type: "string",
    label: "HTTP Method",
    required: true,
    validation: {
      required: true,
    }
  },
    path: {
    type: "string",
    label: "Request Path",
    required: true,
    validation: {
      required: true,
    }
  },
    requestHash: {
    type: "string",
    label: "Request Body Hash",
    description: "SHA-256 of the request body — ensures same key + different body is rejected",
    required: true,
    validation: {
      required: true,
    }
  },
    statusCode: {
    type: "int",
    label: "Response Status Code",
    validation: {
}
  },
    responseBody: {
    type: "string",
    label: "Cached Response Body",
    description: "JSON-serialized response",
    validation: {
}
  },
    status: {
    type: "enum",
    label: "Status",
    default: "processing",
    values: [
  "processing",
  "completed",
  "error"
],
    validation: {
}
  },
    expiresAt: {
    type: "isoDate",
    label: "Expires At",
    required: true,
    validation: {
      required: true,
    }
}
} as const;
export type IdempotencyKeyEntityMetadata = typeof IdempotencyKeyEntityMetadata;
export type IdempotencyKeyFieldsMetadata = typeof IdempotencyKeyFieldsMetadata;
export type IdempotencyKeyFieldMetadata<T extends keyof IdempotencyKeyFieldsMetadata> = IdempotencyKeyFieldsMetadata[T];
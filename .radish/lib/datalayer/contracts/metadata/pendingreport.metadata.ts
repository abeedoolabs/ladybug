/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     PendingReport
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
export const PendingReportEntityMetadata = {
  label: "Pending report",
    description: "Encrypted report content held only while the tracker is unreachable; deleted on success or expiry",
    plural: "pending-reports",
    ownership: "system",
    indexes: [
  {
    "fields": [
      "expiresAt"
    ],
    "expireAfterSeconds": 0
},
  {
    "fields": [
      "nextAttemptAt"
    ]
}
],
    entityId: ""
} as const;
export const PendingReportFieldsMetadata = {
  orgId: {
    type: "objectId",
    label: "Organisation",
    required: true,
    ref: "Org",
    validation: {
      required: true,
    }
  },
    deliveryId: {
    type: "objectId",
    label: "Delivery",
    required: true,
    unique: true,
    ref: "Delivery",
    validation: {
      required: true,
    unique: true,
    }
  },
    payload: {
    type: "encryptedKey",
    label: "Payload",
    required: true,
    lastChars: 4,
    displayField: "payloadLastChars",
    encryptedField: "payloadEncrypted",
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
    expiresAt: {
    type: "isoDate",
    label: "Expires at",
    required: true,
    validation: {
      required: true,
    }
  },
    nextAttemptAt: {
    type: "isoDate",
    label: "Next attempt",
    required: true,
    validation: {
      required: true,
    }
  },
    payloadEncrypted: {
    type: "string",
    label: "Payload Encrypted",
    required: true,
    internal: true,
    validation: {
      required: true,
    }
  },
    payloadLastChars: {
    type: "string",
    label: "Payload (Last 4)",
    optional: true,
    validation: {
      optional: true,
    }
}
} as const;
export type PendingReportEntityMetadata = typeof PendingReportEntityMetadata;
export type PendingReportFieldsMetadata = typeof PendingReportFieldsMetadata;
export type PendingReportFieldMetadata<T extends keyof PendingReportFieldsMetadata> = PendingReportFieldsMetadata[T];
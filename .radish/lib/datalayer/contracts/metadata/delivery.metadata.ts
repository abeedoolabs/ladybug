/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Delivery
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
export const DeliveryEntityMetadata = {
  label: "Delivery",
    description: "Metadata for one received report and what happened to it. Never holds description, screenshot or diagnostics.",
    plural: "deliveries",
    ownership: "system",
    filters: [
  "projectId",
  "clientKeyId",
  "status",
  "kind",
  "severity",
  "reporterType",
  "area"
],
    searchFields: [
  "title"
],
    indexes: [
  {
    "fields": [
      "orgId",
      "projectId",
      "receivedAt"
    ]
},
  {
    "fields": [
      "orgId",
      "status",
      "receivedAt"
    ]
},
  {
    "fields": [
      "orgId",
      "projectId",
      "dedupeKeyHash",
      "receivedAt"
    ]
},
  {
    "fields": [
      "clientKeyId",
      "dedupeKeyHash"
    ]
}
],
    entityId: ""
} as const;
export const DeliveryFieldsMetadata = {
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
    clientKeyId: {
    type: "objectId",
    label: "Client key",
    required: true,
    ref: "ClientKey",
    validation: {
      required: true,
    }
  },
    receivedAt: {
    type: "isoDate",
    label: "Received at",
    required: true,
    validation: {
      required: true,
    }
  },
    reporterType: {
    type: "enum",
    label: "Reporter type",
    default: "human",
    values: [
  "human",
  "agent"
],
    validation: {
}
  },
    reporterAgent: {
    type: "string",
    label: "Agent",
    validation: {
}
  },
    kind: {
    type: "enum",
    label: "Kind",
    required: true,
    values: [
  "bug",
  "ui",
  "feedback",
  "idea"
],
    validation: {
      required: true,
    }
  },
    area: {
    type: "string",
    label: "Area",
    validation: {
}
  },
    severity: {
    type: "enum",
    label: "Severity",
    values: [
  "low",
  "medium",
  "high",
  "critical"
],
    validation: {
}
  },
    title: {
    type: "string",
    label: "Title",
    search: true,
    validation: {
}
  },
    dedupeKeyHash: {
    type: "string",
    label: "Duplicate key (hashed)",
    validation: {
}
  },
    status: {
    type: "enum",
    label: "Status",
    default: "pending",
    values: [
  "pending",
  "delivered",
  "failed",
  "duplicate"
],
    validation: {
}
  },
    duplicateOfId: {
    type: "objectId",
    label: "Duplicate of",
    ref: "Delivery",
    validation: {
}
  },
    issueRef: {
    type: "string",
    label: "Issue ref",
    validation: {
}
  },
    issueUrl: {
    type: "url",
    label: "Issue URL",
    validation: {
}
  },
    postedTo: {
    type: "string[]",
    label: "Posted in full to (channel names)",
    validation: {
}
  },
    attempts: {
    type: "int",
    label: "Attempts",
    default: 0,
    validation: {
}
  },
    error: {
    type: "string",
    label: "Error",
    validation: {
}
}
} as const;
export type DeliveryEntityMetadata = typeof DeliveryEntityMetadata;
export type DeliveryFieldsMetadata = typeof DeliveryFieldsMetadata;
export type DeliveryFieldMetadata<T extends keyof DeliveryFieldsMetadata> = DeliveryFieldsMetadata[T];
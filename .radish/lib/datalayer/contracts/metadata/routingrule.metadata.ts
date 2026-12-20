/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     RoutingRule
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
export const RoutingRuleEntityMetadata = {
  label: "Routing rule",
    description: "Ordered rule that adds labels, an assignee or a title prefix to matching reports",
    plural: "routing-rules",
    ownership: "system",
    filters: [
  "projectId",
  "active"
],
    indexes: [
  {
    "fields": [
      "orgId",
      "projectId",
      "position"
    ]
}
],
    entityId: ""
} as const;
export const RoutingRuleFieldsMetadata = {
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
    position: {
    type: "int",
    label: "Order",
    default: 0,
    validation: {
}
  },
    matchKind: {
    type: "enum",
    label: "Match kind",
    values: [
  "bug",
  "ui",
  "feedback",
  "idea"
],
    validation: {
}
  },
    matchArea: {
    type: "string",
    label: "Match area",
    validation: {
}
  },
    matchSeverity: {
    type: "enum",
    label: "Match severity",
    values: [
  "low",
  "medium",
  "high",
  "critical"
],
    validation: {
}
  },
    matchReporterType: {
    type: "enum",
    label: "Match reporter type",
    values: [
  "human",
  "agent"
],
    validation: {
}
  },
    addLabels: {
    type: "string[]",
    label: "Add labels",
    validation: {
}
  },
    assignee: {
    type: "string",
    label: "Assignee",
    validation: {
}
  },
    titlePrefix: {
    type: "string",
    label: "Title prefix",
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
export type RoutingRuleEntityMetadata = typeof RoutingRuleEntityMetadata;
export type RoutingRuleFieldsMetadata = typeof RoutingRuleFieldsMetadata;
export type RoutingRuleFieldMetadata<T extends keyof RoutingRuleFieldsMetadata> = RoutingRuleFieldsMetadata[T];
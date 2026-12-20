/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     ScheduledJob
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
export const ScheduledJobEntityMetadata = {
  label: "Scheduled Job",
    description: "System-managed background tasks with scheduling configuration",
    plural: "scheduledJobs",
    ownership: "system",
    filters: [
  "name",
  "handler",
  "enabled",
  "scheduleType"
],
    searchFields: [
  "name"
],
    indexes: [
  {
    "fields": [
      "enabled",
      "nextRunAt"
    ]
},
  {
    "fields": [
      "handler"
    ]
}
],
    entityId: ""
} as const;
export const ScheduledJobFieldsMetadata = {
  name: {
    type: "string",
    label: "Job Name",
    required: true,
    search: true,
    validation: {
      required: true,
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
    handler: {
    type: "string",
    label: "Handler Function",
    required: true,
    validation: {
      required: true,
    }
  },
    scheduleType: {
    type: "enum",
    label: "Schedule Type",
    required: true,
    values: [
  "cron",
  "interval"
],
    validation: {
      required: true,
    }
  },
    schedules: {
    type: "string[]",
    label: "Schedules",
    description: "Cron expressions or interval values",
    required: true,
    validation: {
      required: true,
    }
  },
    timezone: {
    type: "string",
    label: "Timezone",
    default: "UTC",
    validation: {
}
  },
    enabled: {
    type: "boolean",
    label: "Enabled",
    default: true,
    validation: {
}
  },
    timeout: {
    type: "int",
    label: "Timeout (ms)",
    default: 300000,
    validation: {
}
  },
    lastRunAt: {
    type: "isoDate",
    label: "Last Run At",
    optional: true,
    validation: {
      optional: true,
    }
  },
    nextRunAt: {
    type: "isoDate",
    label: "Next Run At",
    optional: true,
    validation: {
      optional: true,
    }
  },
    lastStatus: {
    type: "enum",
    label: "Last Status",
    optional: true,
    values: [
  "running",
  "completed",
  "failed",
  "timed_out",
  "cancelled"
],
    validation: {
      optional: true,
    }
  },
    failureCount: {
    type: "int",
    label: "Failure Count",
    default: 0,
    validation: {
}
  },
    lastError: {
    type: "string",
    label: "Last Error",
    optional: true,
    validation: {
      optional: true,
    }
  },
    metadata: {
    type: "any",
    label: "Metadata",
    optional: true,
    validation: {
      optional: true,
    }
  },
    lockedUntil: {
    type: "isoDate",
    label: "Locked Until",
    description: "Replica claim expiry. A run is claimed by conditionally setting this; the lease expires on the job's timeout, so a replica that dies mid-run releases the claim rather than wedging it.",
    optional: true,
    validation: {
      optional: true,
    }
  },
    lockedBy: {
    type: "string",
    label: "Locked By",
    description: "Instance that holds the current claim. Diagnostic only — the claim is decided by lockedUntil.",
    optional: true,
    validation: {
      optional: true,
    }
}
} as const;
export type ScheduledJobEntityMetadata = typeof ScheduledJobEntityMetadata;
export type ScheduledJobFieldsMetadata = typeof ScheduledJobFieldsMetadata;
export type ScheduledJobFieldMetadata<T extends keyof ScheduledJobFieldsMetadata> = ScheduledJobFieldsMetadata[T];
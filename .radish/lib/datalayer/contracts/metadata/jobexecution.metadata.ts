/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     JobExecution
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
export const JobExecutionEntityMetadata = {
  label: "Job Execution",
    description: "Individual execution records for scheduled jobs",
    plural: "jobExecutions",
    ownership: "system",
    filters: [
  "jobId",
  "status",
  "triggeredBy"
],
    indexes: [
  {
    "fields": [
      "jobId",
      "startedAt"
    ]
},
  {
    "fields": [
      "status",
      "startedAt"
    ]
}
],
    entityId: ""
} as const;
export const JobExecutionFieldsMetadata = {
  jobId: {
    type: "objectId",
    label: "Job",
    required: true,
    ref: "ScheduledJob",
    validation: {
      required: true,
    }
  },
    jobName: {
    type: "string",
    label: "Job Name",
    required: true,
    validation: {
      required: true,
    }
  },
    handler: {
    type: "string",
    label: "Handler",
    required: true,
    validation: {
      required: true,
    }
  },
    status: {
    type: "enum",
    label: "Status",
    default: "running",
    values: [
  "running",
  "completed",
  "failed",
  "timed_out",
  "cancelled"
],
    validation: {
}
  },
    startedAt: {
    type: "isoDate",
    label: "Started At",
    required: true,
    validation: {
      required: true,
    }
  },
    completedAt: {
    type: "isoDate",
    label: "Completed At",
    optional: true,
    validation: {
      optional: true,
    }
  },
    duration: {
    type: "int",
    label: "Duration (ms)",
    optional: true,
    validation: {
      optional: true,
    }
  },
    output: {
    type: "string",
    label: "Output",
    optional: true,
    validation: {
      optional: true,
    }
  },
    error: {
    type: "string",
    label: "Error",
    optional: true,
    validation: {
      optional: true,
    }
  },
    triggeredBy: {
    type: "enum",
    label: "Triggered By",
    default: "scheduler",
    values: [
  "scheduler",
  "manual"
],
    validation: {
}
  },
    triggeredByUserId: {
    type: "objectId",
    label: "Triggered By User",
    optional: true,
    ref: "User",
    validation: {
      optional: true,
    }
}
} as const;
export type JobExecutionEntityMetadata = typeof JobExecutionEntityMetadata;
export type JobExecutionFieldsMetadata = typeof JobExecutionFieldsMetadata;
export type JobExecutionFieldMetadata<T extends keyof JobExecutionFieldsMetadata> = JobExecutionFieldsMetadata[T];
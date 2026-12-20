/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     JobSnapshot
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
export const JobSnapshotEntityMetadata = {
  label: "Job Snapshot",
    description: "Point-in-time metric snapshots recorded by scheduled jobs",
    plural: "jobSnapshots",
    ownership: "system",
    filters: [
  "jobId",
  "handler",
  "bucket",
  "bucketGrain"
],
    indexes: [
  {
    "fields": [
      "jobId",
      "bucket",
      "dimensionHash"
    ],
    "unique": true
},
  {
    "fields": [
      "handler",
      "bucket"
    ]
},
  {
    "fields": [
      "jobId",
      "capturedAt"
    ]
}
],
    entityId: ""
} as const;
export const JobSnapshotFieldsMetadata = {
  jobId: {
    type: "objectId",
    label: "Job",
    required: true,
    ref: "ScheduledJob",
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
    jobExecutionId: {
    type: "objectId",
    label: "Execution",
    optional: true,
    ref: "JobExecution",
    validation: {
      optional: true,
    }
  },
    bucket: {
    type: "string",
    label: "Bucket",
    required: true,
    validation: {
      required: true,
    }
  },
    bucketGrain: {
    type: "enum",
    label: "Bucket Grain",
    required: true,
    values: [
  "run",
  "hour",
  "day",
  "week"
],
    validation: {
      required: true,
    }
  },
    dimensions: {
    type: "any",
    label: "Dimensions",
    required: true,
    validation: {
      required: true,
    }
  },
    dimensionHash: {
    type: "string",
    label: "Dimension Hash",
    required: true,
    validation: {
      required: true,
    }
  },
    metrics: {
    type: "any",
    label: "Metrics",
    required: true,
    validation: {
      required: true,
    }
  },
    capturedAt: {
    type: "isoDate",
    label: "Captured At",
    required: true,
    validation: {
      required: true,
    }
}
} as const;
export type JobSnapshotEntityMetadata = typeof JobSnapshotEntityMetadata;
export type JobSnapshotFieldsMetadata = typeof JobSnapshotFieldsMetadata;
export type JobSnapshotFieldMetadata<T extends keyof JobSnapshotFieldsMetadata> = JobSnapshotFieldsMetadata[T];
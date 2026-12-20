/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     LogMessage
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
export const LogMessageEntityMetadata = {
  label: "Log Message",
    description: "System and application logging messages",
    plural: "logMessages",
    ownership: "system",
    filters: [
  "level",
  "source",
  "userId",
  "timestamp"
],
    searchFields: [
  "message"
],
    indexes: [
  {
    "fields": [
      "timestamp"
    ]
},
  {
    "fields": [
      "level",
      "timestamp"
    ]
},
  {
    "fields": [
      "source",
      "timestamp"
    ]
},
  {
    "fields": [
      "userId"
    ]
}
],
    entityId: ""
} as const;
export const LogMessageFieldsMetadata = {
  level: {
    type: "enum",
    label: "Log Level",
    required: true,
    default: "info",
    values: [
  "debug",
  "info",
  "warn",
  "error",
  "fatal"
],
    validation: {
      required: true,
    }
  },
    message: {
    type: "string",
    label: "Message",
    required: true,
    search: true,
    validation: {
      required: true,
    }
  },
    source: {
    type: "string",
    label: "Source",
    description: "Component or module that generated the log",
    required: true,
    validation: {
      required: true,
    }
  },
    userId: {
    type: "objectId",
    label: "User ID",
    description: "Associated user if applicable",
    optional: true,
    validation: {
      optional: true,
    }
  },
    sessionId: {
    type: "string",
    label: "Session ID",
    optional: true,
    validation: {
      optional: true,
    }
  },
    metadata: {
    type: "any",
    label: "Metadata",
    description: "Additional structured data",
    optional: true,
    validation: {
      optional: true,
    }
  },
    stackTrace: {
    type: "string",
    label: "Stack Trace",
    description: "Served on read, behind whatever permission the app's roles.json puts on logmessage:view. This carried expose: { read: false } for as long as the flag did nothing, and builtin-entities.md described it as internal — but the declaration was never honoured, so the only app with a log viewer built it to render this field. Honouring it now would have emptied that page silently. A stack trace behind the log-read permission is a diagnostic, not a secret; an app that disagrees removes logmessage:view from the role.",
    optional: true,
    validation: {
      optional: true,
    }
  },
    timestamp: {
    type: "isoDate",
    label: "Timestamp",
    required: true,
    default: "now",
    validation: {
      required: true,
    }
}
} as const;
export type LogMessageEntityMetadata = typeof LogMessageEntityMetadata;
export type LogMessageFieldsMetadata = typeof LogMessageFieldsMetadata;
export type LogMessageFieldMetadata<T extends keyof LogMessageFieldsMetadata> = LogMessageFieldsMetadata[T];
/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Channel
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
export const ChannelEntityMetadata = {
  label: "Channel",
    description: "A chat or webhook a project's reports go to: Slack, Discord, Telegram or a signed webhook. It posts each report in full, or a one-line alert with the issue link. Its URL and secret are stored encrypted.",
    plural: "channels",
    ownership: "system",
    filters: [
  "projectId",
  "kind",
  "active"
],
    indexes: [
  {
    "fields": [
      "orgId",
      "projectId"
    ]
}
],
    entityId: ""
} as const;
export const ChannelFieldsMetadata = {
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
    "key": "webhook",
    "label": "Webhook"
},
  {
    "key": "slack",
    "label": "Slack"
},
  {
    "key": "discord",
    "label": "Discord"
},
  {
    "key": "telegram",
    "label": "Telegram"
}
],
    validation: {
      required: true,
    }
  },
    url: {
    type: "encryptedKey",
    label: "URL (webhook, Slack, Discord)",
    lastChars: 4,
    displayField: "urlLastChars",
    encryptedField: "urlEncrypted",
    internal: true,
    expose: {
  "create": true,
  "update": true,
  "read": false
  },
    validation: {
}
  },
    secret: {
    type: "encryptedKey",
    label: "Signing secret (webhook) or bot token (Telegram)",
    lastChars: 4,
    displayField: "secretLastChars",
    encryptedField: "secretEncrypted",
    internal: true,
    expose: {
  "create": true,
  "update": true,
  "read": false
  },
    validation: {
}
  },
    chatId: {
    type: "string",
    label: "Telegram chat ID",
    validation: {
}
  },
    content: {
    type: "enum",
    label: "What to post",
    required: true,
    default: "alert",
    values: [
  {
    "key": "full",
    "label": "Each report in full"
},
  {
    "key": "alert",
    "label": "An alert with the issue link"
}
],
    validation: {
      required: true,
    }
  },
    onDelivered: {
    type: "boolean",
    label: "When a report is filed",
    default: true,
    validation: {
}
  },
    onFailed: {
    type: "boolean",
    label: "When filing fails",
    default: true,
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
    lastStatus: {
    type: "enum",
    label: "Last send",
    default: "never",
    values: [
  "never",
  "ok",
  "failed"
],
    expose: {
  "create": false,
  "update": false
  },
    validation: {
}
  },
    lastMessage: {
    type: "string",
    label: "Last send message",
    expose: {
  "create": false,
  "update": false
  },
    validation: {
}
  },
    lastAt: {
    type: "isoDate",
    label: "Last sent at",
    expose: {
  "create": false,
  "update": false
  },
    validation: {
}
  },
    urlEncrypted: {
    type: "string",
    label: "URL (webhook, Slack, Discord) Encrypted",
    required: true,
    internal: true,
    validation: {
      required: true,
    }
  },
    urlLastChars: {
    type: "string",
    label: "URL (webhook, Slack, Discord) (Last 4)",
    optional: true,
    validation: {
      optional: true,
    }
  },
    secretEncrypted: {
    type: "string",
    label: "Signing secret (webhook) or bot token (Telegram) Encrypted",
    required: true,
    internal: true,
    validation: {
      required: true,
    }
  },
    secretLastChars: {
    type: "string",
    label: "Signing secret (webhook) or bot token (Telegram) (Last 4)",
    optional: true,
    validation: {
      optional: true,
    }
}
} as const;
export type ChannelEntityMetadata = typeof ChannelEntityMetadata;
export type ChannelFieldsMetadata = typeof ChannelFieldsMetadata;
export type ChannelFieldMetadata<T extends keyof ChannelFieldsMetadata> = ChannelFieldsMetadata[T];
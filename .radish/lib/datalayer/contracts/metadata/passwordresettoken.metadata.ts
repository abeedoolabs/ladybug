/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     PasswordResetToken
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
export const PasswordResetTokenEntityMetadata = {
  label: "Password Reset Token",
    description: "Single-use tokens for self-service password reset. Plaintext is never stored — only the SHA-256 hash. TTL auto-cleans expired records.",
    plural: "passwordResetTokens",
    ownership: "system",
    indexes: [
  {
    "fields": [
      "tokenHash"
    ],
    "unique": true
},
  {
    "fields": [
      "userId"
    ]
}
],
    entityId: ""
} as const;
export const PasswordResetTokenFieldsMetadata = {
  userId: {
    type: "objectId",
    required: true,
    ref: "User",
    validation: {
      required: true,
    }
  },
    tokenHash: {
    type: "string",
    required: true,
    internal: true,
    validation: {
      required: true,
    }
  },
    expiresAt: {
    type: "isoDate",
    required: true,
    validation: {
      required: true,
    }
  },
    usedAt: {
    type: "isoDate",
    validation: {
}
}
} as const;
export type PasswordResetTokenEntityMetadata = typeof PasswordResetTokenEntityMetadata;
export type PasswordResetTokenFieldsMetadata = typeof PasswordResetTokenFieldsMetadata;
export type PasswordResetTokenFieldMetadata<T extends keyof PasswordResetTokenFieldsMetadata> = PasswordResetTokenFieldsMetadata[T];
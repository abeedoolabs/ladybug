/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Invitation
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
export const InvitationEntityMetadata = {
  label: "Invitation",
    description: "A pending invitation to join. Plaintext tokens are never stored — only the SHA-256 hash, the same shape as PasswordResetToken. Single-use via acceptedAt, and TTL auto-cleans expired records.",
    plural: "invitations",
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
      "email"
    ]
}
],
    entityId: ""
} as const;
export const InvitationFieldsMetadata = {
  email: {
    type: "string",
    label: "Email",
    description: "Address the invitation was issued to. The accept flow binds the new account to this address rather than to anything the invitee types, so a forwarded link cannot be redeemed under a different identity.",
    required: true,
    validation: {
      required: true,
    }
  },
    roles: {
    type: "string[]",
    label: "Roles",
    description: "Roles granted on acceptance. Chosen by the inviting admin and stored here, not supplied at accept time — otherwise redeeming a link would be a self-service route to any role.",
    validation: {
}
  },
    tenantIds: {
    type: "string[]",
    label: "Organisations",
    description: "Tenancy memberships granted on acceptance, assigned to whatever the app's membership field is called (orgIds, tenantId, …) — resolved at generation time, so this field stays generic. Without it an invited user lands with no tenant and is denied everything, which is exactly what happened in NoteHub: setup assigns the first admin an org and nothing else did.",
    validation: {
}
  },
    tokenHash: {
    type: "string",
    description: "SHA-256 of the token. The plaintext exists only in the invitation URL and is never persisted, so a database leak cannot be replayed into accounts.",
    required: true,
    internal: true,
    validation: {
      required: true,
    }
  },
    expiresAt: {
    type: "isoDate",
    label: "Expires",
    description: "Invitations lapse. An account created by an admin and left to sit is a standing credential nobody is tracking.",
    required: true,
    validation: {
      required: true,
    }
  },
    acceptedAt: {
    type: "isoDate",
    label: "Accepted",
    description: "Set when redeemed. Presence makes the token single-use.",
    validation: {
}
  },
    acceptedUserId: {
    type: "objectId",
    label: "Accepted By",
    description: "The account the invitation produced, for audit.",
    ref: "User",
    validation: {
}
  },
    invitedBy: {
    type: "objectId",
    label: "Invited By",
    description: "Who issued it. Answers 'who let this person in' without reading logs.",
    ref: "User",
    validation: {
}
  },
    revokedAt: {
    type: "isoDate",
    label: "Revoked",
    description: "Set when an admin withdraws an unredeemed invitation.",
    validation: {
}
}
} as const;
export type InvitationEntityMetadata = typeof InvitationEntityMetadata;
export type InvitationFieldsMetadata = typeof InvitationFieldsMetadata;
export type InvitationFieldMetadata<T extends keyof InvitationFieldsMetadata> = InvitationFieldsMetadata[T];
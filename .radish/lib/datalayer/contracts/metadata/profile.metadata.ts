/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Profile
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
export const ProfileEntityMetadata = {
  label: "Profile",
    description: "User profile with personal information and preferences",
    plural: "profiles",
    ownership: "user",
    filters: [
  "userId"
],
    indexes: [
  {
    "fields": [
      "userId"
    ],
    "unique": true
}
],
    entityId: ""
} as const;
export const ProfileFieldsMetadata = {
  userId: {
    type: "objectId",
    label: "User",
    required: true,
    ref: "User",
    validation: {
      required: true,
    }
  },
    firstName: {
    type: "string",
    label: "First Name",
    optional: true,
    validation: {
      optional: true,
    }
  },
    lastName: {
    type: "string",
    label: "Last Name",
    optional: true,
    validation: {
      optional: true,
    }
  },
    avatarUrl: {
    type: "url",
    label: "Avatar URL",
    optional: true,
    validation: {
      optional: true,
    }
  },
    bio: {
    type: "string",
    label: "Bio",
    optional: true,
    validation: {
      optional: true,
    }
  },
    street: {
    type: "string",
    label: "Street Address",
    optional: true,
    validation: {
      optional: true,
    }
  },
    city: {
    type: "string",
    label: "City",
    optional: true,
    validation: {
      optional: true,
    }
  },
    region: {
    type: "string",
    label: "State/Region",
    optional: true,
    validation: {
      optional: true,
    }
  },
    postal: {
    type: "string",
    label: "Postal Code",
    optional: true,
    validation: {
      optional: true,
    }
  },
    country: {
    type: "string",
    label: "Country",
    optional: true,
    validation: {
      optional: true,
    }
  },
    timezone: {
    type: "string",
    label: "Timezone",
    default: "UTC",
    validation: {
}
  },
    locale: {
    type: "string",
    label: "Locale",
    default: "en-US",
    validation: {
}
  },
    phone: {
    type: "string",
    label: "Phone",
    optional: true,
    validation: {
      optional: true,
    }
  },
    website: {
    type: "url",
    label: "Website",
    optional: true,
    validation: {
      optional: true,
    }
}
} as const;
export type ProfileEntityMetadata = typeof ProfileEntityMetadata;
export type ProfileFieldsMetadata = typeof ProfileFieldsMetadata;
export type ProfileFieldMetadata<T extends keyof ProfileFieldsMetadata> = ProfileFieldsMetadata[T];
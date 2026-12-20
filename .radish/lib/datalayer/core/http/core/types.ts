/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

export interface RequestContext {
  query: Record<string, any>;
  params: Record<string, string>;
  body: unknown;
  auth: {
    principalType: 'user' | 'api' | 'anonymous';
    userId?: string;      // user principal id, or linked user for API keys
    apiKeyId?: string;    // api principal id
    roles: string[];
    scopes: string[];
    permissions?: string[]; // resolved permissions (optional, may be resolved by service layer)
    principal?: any;      // passthrough for advanced cases
    correlationId?: string; // request correlation ID for tracing
};
}
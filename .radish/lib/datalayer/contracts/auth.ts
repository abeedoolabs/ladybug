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

import { z } from 'zod';
// LDAP Configuration Schema
//
// SECURITY: this configuration decides which directory is allowed to verify a
// password and which roles that directory may assign. It is therefore
// server-side trusted input only — it must come from the environment or from
// the system 'ldap' Setting, never from a request body. See AuthService.loginLDAP.
export const LDAPConfigSchema = z.object({
  // Gate — the ldap login branch refuses to run unless this is true
  enabled: z.boolean().default(false).optional().describe('Whether LDAP authentication is enabled'),
  // Connection
  url: z.string().describe('LDAP server URL (e.g., ldap://ldap.company.com:389)'),
    bindDN: z.string().optional().describe('Service account DN for searches'),
    bindPassword: z.string().optional().describe('Service account password'),
  // Search Configuration
  baseDN: z.string().describe('Base DN for user searches (e.g., ou=users,dc=company,dc=com)'),
    userFilter: z.string().default('(uid={username})').describe('User search filter template'),
  // Role Mapping
  roleAttribute: z.string().default('memberOf').optional().describe('LDAP attribute containing groups'),
    roleMapping: z.record(z.array(z.string())).optional().describe('Map LDAP groups to application roles'),
  // Additional Settings
  createLocalUser: z.boolean().default(false).optional().describe('Auto-create users on first login'),
    defaultRoles: z.array(z.string()).default(['USER']).optional().describe('Default roles for new users'),
  // Security
  useTLS: z.boolean().default(false).optional().describe('Use TLS/SSL connection'),
    rejectUnauthorized: z.boolean().default(true).optional().describe('Verify TLS certificates'),
  // Advanced
  searchTimeout: z.number().default(5000).optional().describe('Search timeout in milliseconds'),
    connectTimeout: z.number().default(5000).optional().describe('Connection timeout in milliseconds'),
    idleTimeout: z.number().default(10000).optional().describe('Idle connection timeout'),
  // Multi-Domain Support
  domains: z.array(z.string()).optional().describe('Allowed email domains for LDAP auth'),
    emailAttribute: z.string().default('mail').optional().describe('LDAP attribute for email'),
    displayNameAttribute: z.string().default('cn').optional().describe('LDAP attribute for display name'),
  // Attribute Mapping (flexible field-to-LDAP-attribute mapping)
  attributeMapping: z.object({
    firstName: z.string().optional().describe('LDAP attribute for first name (e.g., givenName)'),
    lastName: z.string().optional().describe('LDAP attribute for last name (e.g., sn)'),
    email: z.string().optional().describe('LDAP attribute for email (e.g., mail)'),
    displayName: z.string().optional().describe('LDAP attribute for display name (e.g., displayName, cn)')
}).optional().describe('Map application fields to LDAP attributes')
});
export type LDAPConfig = z.infer<typeof LDAPConfigSchema>;
// Parse and validate LDAP configuration
export function parseLDAPConfig(input: unknown): LDAPConfig {
  if (typeof input === 'string') {
    try {
      input = JSON.parse(input);
} catch (e) {
      throw new Error('Invalid LDAP configuration JSON');
}
}
  return LDAPConfigSchema.parse(input);
}
// Example LDAP configurations
export const LDAP_CONFIG_EXAMPLES = {
  activeDirectory: {
    url: 'ldap://dc.company.com:389',
    baseDN: 'dc=company,dc=com',
    userFilter: '(sAMAccountName={username})',
    roleAttribute: 'memberOf',
    emailAttribute: 'mail',
    displayNameAttribute: 'displayName',
    roleMapping: {
      'CN=Domain Admins,CN=Users,DC=company,DC=com': ['ADMIN'],
      'CN=Users,CN=Builtin,DC=company,DC=com': ['USER']
}
  },
    openLDAP: {
    url: 'ldap://ldap.company.com:389',
    baseDN: 'ou=people,dc=company,dc=com',
    userFilter: '(uid={username})',
    roleAttribute: 'memberOf',
    emailAttribute: 'mail',
    displayNameAttribute: 'cn',
    roleMapping: {
      'cn=admins,ou=groups,dc=company,dc=com': ['ADMIN'],
      'cn=users,ou=groups,dc=company,dc=com': ['USER']
}
}
};
export function createLDAPConfigFromEnv(): LDAPConfig | null {
  const url = process.env.LDAP_URL;
  const baseDN = process.env.LDAP_BASE_DN;
  if (!url || !baseDN) {
    return null;
}
  return {
    // Setting LDAP_URL + LDAP_BASE_DN is itself the operator's opt-in, so env
    // config is enabled unless explicitly turned off.
    enabled: process.env.LDAP_ENABLED !== 'false',
    url,
    baseDN,
    bindDN: process.env.LDAP_BIND_DN,
    bindPassword: process.env.LDAP_BIND_PASSWORD,
    userFilter: process.env.LDAP_USER_FILTER || '(uid={username})',
    roleAttribute: process.env.LDAP_ROLE_ATTRIBUTE || 'memberOf',
    roleMapping: process.env.LDAP_ROLE_MAPPING
      ? JSON.parse(process.env.LDAP_ROLE_MAPPING)
      : undefined,
    createLocalUser: process.env.LDAP_CREATE_LOCAL_USER === 'true',
    defaultRoles: process.env.LDAP_DEFAULT_ROLES?.split(',') || ['USER'],
    useTLS: process.env.LDAP_USE_TLS === 'true',
    rejectUnauthorized: process.env.LDAP_REJECT_UNAUTHORIZED !== 'false',
    domains: process.env.LDAP_ALLOWED_DOMAINS?.split(','),
    emailAttribute: process.env.LDAP_EMAIL_ATTRIBUTE || 'mail',
    displayNameAttribute: process.env.LDAP_DISPLAY_NAME_ATTRIBUTE || 'cn'
};
}
export const loginPasswordReqSchema = z.object({
  email: z.string().email().max(320),
    password: z.string().min(8).max(200)
});
export const registerReqSchema = z.object({
  email: z.string().email().max(320),
    password: z.string().min(8).max(200),
    name: z.string().min(1).max(100),
  // The tenancy boundary this account belongs to. Read off the USER, not the profile.
  tenantIds: z.array(z.string()).optional(),
  // Optional profile information
  firstName: z.string().optional(),
    lastName: z.string().optional(),
    avatarUrl: z.string().url().optional(),
    bio: z.string().optional(),
    street: z.string().optional(),
    city: z.string().optional(),
    region: z.string().optional(),
    postal: z.string().optional(),
    country: z.string().optional(),
    timezone: z.string().optional(),
    locale: z.string().optional(),
    phone: z.string().optional(),
    website: z.string().url().optional(),
});
export const changePasswordReqSchema = z.object({
  currentPassword: z.string().min(8).max(200),
    newPassword: z.string().min(8).max(200)
});
// Admin password reset (no current-password required)
export const setPasswordReqSchema = z.object({
  newPassword: z.string().min(8).max(200),
});
// Self-service forgot-password flow
export const forgotPasswordReqSchema = z.object({
  email: z.string().email(),
});
export const resetPasswordReqSchema = z.object({
  token: z.string().min(1),
    newPassword: z.string().min(8).max(200),
});
// Schema for importing users (admin use only)
export const importUserReqSchema = z.object({
  email: z.string().email(),
    displayName: z.string().optional(),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    password: z.string().optional(), // Optional - can be generated or set later
  passwordHash: z.string().optional(), // For pre-hashed passwords from other systems
  roles: z.array(z.string()).optional().default(['USER']),
  // Profile data
  profile: z.object({
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    street: z.string().optional(),
    city: z.string().optional(),
    region: z.string().optional(),
    postal: z.string().optional(),
    country: z.string().optional(),
    phone: z.string().optional(),
    timezone: z.string().optional().default('UTC'),
    locale: z.string().optional().default('en-US'),
    avatar: z.string().optional(),
    bio: z.string().optional()
}).optional()
});
export type LoginPasswordReq = z.infer<typeof loginPasswordReqSchema>;
export type RegisterReq = z.infer<typeof registerReqSchema>;
export type ChangePasswordReq = z.infer<typeof changePasswordReqSchema>;
export type SetPasswordReq = z.infer<typeof setPasswordReqSchema>;
export type ForgotPasswordReq = z.infer<typeof forgotPasswordReqSchema>;
export type ResetPasswordReq = z.infer<typeof resetPasswordReqSchema>;
export type ImportUserReq = z.infer<typeof importUserReqSchema>;
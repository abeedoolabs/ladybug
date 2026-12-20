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

/// <reference path="./ldap-modules.d.ts" />
// The reference is required, not decorative: SvelteKit's generated tsconfig includes
// only src/, and .radish/ is reached through path aliases — which pull in files that
// are imported, but never a standalone ambient .d.ts. Without this the declarations
// exist and are simply never loaded.
/**
 * LDAP Authentication Adapter
 *
 * Integrates LDAP authentication with the Radish data layer.
 * Supports both bind authentication and user lookups.
 */
import { BaseAuthAdapter, type DataLayerAuth, type SvelteKitAuth } from '../adapter';
import type { AuthAdapter } from '../adapter';
import { type LDAPConfig, createLDAPConfigFromEnv as createConfigFromEnv } from '../../../contracts/auth';
/** Escape LDAP filter metacharacters per RFC 4515. */
function escapeLdapFilter(value: string): string {
  return value.replace(/[\\*()\/\0]/g, (ch) => {
    return '\\' + ch.charCodeAt(0).toString(16).padStart(2, '0');
});
}
interface LDAPUser {
  dn: string;
  username: string;
  email: string;
  groups: string[];
  attributes: Record<string, any>;
}
interface LDAPAuthContext {
  user: LDAPUser;
  token?: string; // Optional session token
}
/**
 * Load an optional LDAP package, failing with something actionable.
 *
 * ldap-authentication and ldapjs are optionalDependencies of the datalayer package:
 * most apps never enable LDAP and should not pay for the install. npm also skips an
 * optional dependency silently when it fails to build, so "installed" is not
 * guaranteed. Without this, the first login attempt died on Node's bare
 * "Cannot find package 'ldap-authentication'" with no hint that it is installable.
 */
async function loadLdapPackage<T>(name: string, load: () => Promise<T>): Promise<T> {
  try {
    return await load();
} catch (err: any) {
    if (err?.code === 'ERR_MODULE_NOT_FOUND' || /Cannot find (package|module)/.test(err?.message ?? '')) {
      throw new Error(
        `LDAP authentication requires the optional package "${name}", which is not installed. ` +
        `Install it in the datalayer package: npm install ${name}`
      );
}
    throw err;
}
}
export class LDAPAuthAdapter extends BaseAuthAdapter<LDAPAuthContext> implements AuthAdapter<LDAPAuthContext> {
  constructor(private config: LDAPConfig) {
    super();
}
  async fromRequest(request: Request): Promise<LDAPAuthContext | null> {
    // Extract credentials from different sources
    const authHeader = request.headers.get('authorization');
    if (authHeader?.startsWith('Basic ')) {
      // HTTP Basic Auth - extract username/password and validate against LDAP
      const credentials = this.parseBasicAuth(authHeader);
      if (credentials) {
        const ldapUser = await this.authenticateWithLDAP(credentials.username, credentials.password);
        return ldapUser ? { user: ldapUser } : null;
}
}
    if (authHeader?.startsWith('Bearer ')) {
      // Session token - verify session and get cached LDAP user
      const token = authHeader.slice(7);
      return await this.verifySessionToken(token);
}
    // Check for session cookie
    const cookies = this.parseCookies(request.headers.get('cookie') || '');
    if (cookies.ldap_session) {
      return await this.verifySessionToken(cookies.ldap_session);
}
    return null;
}
  toDataLayer(ldapAuth: LDAPAuthContext | null): DataLayerAuth | null {
    if (!ldapAuth) return null;
    const { user } = ldapAuth;
    const roles = this.mapLDAPGroupsToRoles(user.groups);
    return {
      userId: this.generateUserId(user), // Convert LDAP user to internal user ID
      roles
};
}
  toSvelteKit(ldapAuth: LDAPAuthContext | null): SvelteKitAuth {
    const dataLayerAuth = this.toDataLayer(ldapAuth);
    if (!dataLayerAuth) {
      return { principal: null };
}
    return {
      principal: {
        type: 'user',
    id: dataLayerAuth.userId,
    roles: dataLayerAuth.roles
}
};
}
  // Public authentication method for AuthService
  async authenticate(email: string, password: string): Promise<{
    email: string;
    displayName?: string;
    firstName?: string;
    lastName?: string;
    /** defaultRoles plus any roleMapping matches — for provisioning a new account. */
    roles?: string[];
    /**
     * Only the roles an administrator-configured `roleMapping` actually matched.
     * Empty when no mapping is configured or no group matched. Callers must use
     * this — not `roles` — when deciding what to persist onto an existing
     * account, so `defaultRoles` can never rewrite locally assigned roles.
     */
    mappedRoles?: string[];
}> {
    const ldapUser = await this.authenticateWithLDAP(email, password);
    if (!ldapUser) {
      throw new Error('LDAP_BIND_FAILED');
}
    // Extract display name and names from LDAP attributes
    const attributes = ldapUser.attributes;
    // Handle both array and string attribute formats
    const getAttributeValue = (attr: any): string => {
      if (!attr) return '';
      return Array.isArray(attr) ? (attr[0] || '') : attr;
};
    // Use configured attribute mapping with fallbacks to common LDAP attributes
    const attrMap = this.config.attributeMapping || {};
    // Get LDAP attribute names from config, with fallbacks to common names
    const displayNameAttr = attrMap.displayName || this.config.displayNameAttribute || 'displayName';
    const firstNameAttr = attrMap.firstName || 'givenName';
    const lastNameAttr = attrMap.lastName || 'sn';
    // Extract values using configured attribute names
    const displayName = getAttributeValue(attributes[displayNameAttr]) ||
                       getAttributeValue(attributes.cn) ||
                       ldapUser.email;
    const firstName = getAttributeValue(attributes[firstNameAttr]);
    const lastName = getAttributeValue(attributes[lastNameAttr]);
    // Map LDAP groups to application roles
    const roles = this.mapLDAPGroupsToRoles(ldapUser.groups);
    const mappedRoles = this.mapGroupsToConfiguredRoles(ldapUser.groups);
    return {
      email: ldapUser.email,
    displayName,
    firstName,
    lastName,
    roles,
    mappedRoles
};
}
  // LDAP-specific methods using ldap-authentication library
  private async authenticateWithLDAP(username: string, password: string): Promise<LDAPUser | null> {
    try {
      // Use the ldap-authentication library for cleaner authentication
      const { authenticate } = await loadLdapPackage('ldap-authentication', () => import('ldap-authentication'));
      // Build list of attributes to fetch, including configured attribute names
      const attrMap = this.config.attributeMapping || {};
      const attributesToFetch = new Set([
        'dn', 'cn', 'sAMAccountName', 'userPrincipalName',
        'memberOf', // Always fetch memberOf for role mapping
        this.config.roleAttribute, // Custom role attribute if configured
        // Standard attributes as fallbacks
        'givenName', 'sn', 'displayName', 'mail',
        // Configured attribute names from LDAP settings
        attrMap.firstName,
    attrMap.lastName,
    attrMap.displayName,
    attrMap.email,
    this.config.emailAttribute,
    this.config.displayNameAttribute
      ]);
      // Configure authentication options
      const options = {
        ldapOpts: {
          url: this.config.url,
    connectTimeout: this.config.connectTimeout || 5000,
    timeout: this.config.searchTimeout || 5000
},
        // Admin user for searching
        adminDn: this.config.bindDN,
    adminPassword: this.config.bindPassword || '',
        // Where to search for users
        userSearchBase: this.config.baseDN,
        // How to find the user - convert our filter format
        usernameAttribute: this.getUsernameAttribute(username),
        // What attributes to return - remove null/undefined values
        attributes: Array.from(attributesToFetch).filter((a): a is string => typeof a === 'string')
};
      // Authenticate the user
      const user = await authenticate({
        ...options,
    username: this.extractUsername(username),
    userPassword: password
});
      if (!user) {
        return null;
}
      // Ensure groups is always an array (memberOf can be string or array)
      const memberOf = user.memberOf || user[this.config.roleAttribute || 'memberOf'] || [];
      const groups = Array.isArray(memberOf) ? memberOf : [memberOf];
      // Use configured email attribute
      const emailAttr = attrMap.email || this.config.emailAttribute || 'mail';
      const emailValue = user[emailAttr] || user.mail || user.userPrincipalName;
      const ldapUser: LDAPUser = {
        dn: user.dn,
    username: this.extractUsername(username),
    email: (Array.isArray(emailValue) ? emailValue[0] : emailValue) || username,
    groups,
    attributes: user
};
      return ldapUser;
} catch (error: any) {
      return null;
}
}
  // Helper to determine the right username attribute based on input format
  private getUsernameAttribute(username: string): string {
    if (username.includes('@')) {
      // For email format, try mail first, then userPrincipalName
      return 'mail';
}
    // For plain username, use sAMAccountName (Windows) or uid (Unix)
    return 'sAMAccountName';
}
  // Helper to extract username from email if needed
  private extractUsername(username: string): string {
    if (username.includes('@')) {
      // For email addresses, we might need just the username part or the full email
      // depending on how the LDAP server is configured
      return username; // Try full email first
}
    return username;
}
  private mapLDAPGroupsToRoles(groups: string[]): string[] {
    const defaultRoles = this.config.defaultRoles || ['USER'];
    // Configured default roles plus whatever the group mapping matched.
    const roles = new Set<string>([...defaultRoles, ...this.mapGroupsToConfiguredRoles(groups)]);
    return Array.from(roles);
}
  /**
   * Roles matched by the administrator-configured `roleMapping` only — no
   * `defaultRoles`. Empty when no mapping is configured or nothing matched.
   *
   * This is the directory's authorization claim, and the only part of it that
   * may be persisted onto an account that already exists locally.
   */
  private mapGroupsToConfiguredRoles(groups: string[]): string[] {
    const roleMapping = this.config.roleMapping || {};
    if (Object.keys(roleMapping).length === 0) return [];
    const roles = new Set<string>();
    for (const group of groups) {
      for (const [ldapGroup, appRoles] of Object.entries(roleMapping)) {
        if (group.includes(ldapGroup)) {
          appRoles.forEach(role => roles.add(role));
}
}
}
    return Array.from(roles);
}
  private generateUserId(user: LDAPUser): string {
    // Create consistent user ID from LDAP attributes
    // Could be DN hash, username, or mapped to existing DB user
    return `ldap:${user.username}`;
}
  private parseBasicAuth(authHeader: string): { username: string; password: string } | null {
    try {
      const credentials = Buffer.from(authHeader.slice(6), 'base64').toString();
      const [username, password] = credentials.split(':');
      return username && password ? { username, password } : null;
} catch {
      return null;
}
}
  private parseCookies(cookieHeader: string): Record<string, string> {
    return cookieHeader.split(';').reduce((acc, cookie) => {
      const [key, value] = cookie.trim().split('=');
      if (key && value) acc[key] = value;
      return acc;
}, {} as Record<string, string>);
}
  private getDomainFromDN(dn: string): string {
    const dcComponents = dn.match(/DC=([^,]+)/gi) || [];
    return dcComponents.map(dc => dc.slice(3)).join('.');
}
  private async verifySessionToken(token: string): Promise<LDAPAuthContext | null> {
    // Implement session token verification
    // Could use JWT, Redis, database, etc.
    // This is a placeholder - implement based on your session strategy
    return null;
}
  /**
   * Test LDAP connection and configuration
   * Returns detailed information about what works and what doesn't
   */
  async testConnection(testUsername?: string, testPassword?: string): Promise<{
    success: boolean;
    details: {
      connection: { success: boolean; error?: string };
      bind: { success: boolean; error?: string };
      search: { success: boolean; error?: string; userFound?: boolean };
      authentication: { success: boolean; error?: string; tested: boolean };
};
    message: string;
}> {
    const result = {
      success: false,
    details: {
        connection: { success: false, error: undefined as string | undefined },
    bind: { success: false, error: undefined as string | undefined },
    search: { success: false, error: undefined as string | undefined, userFound: undefined as boolean | undefined },
    authentication: { success: false, error: undefined as string | undefined, tested: false }
  },
    message: ''
};
    try {
      // Use ldapjs directly for more control over the testing process
      const ldap = await loadLdapPackage('ldapjs', () => import('ldapjs'));
      // Handle both CommonJS and ES module exports
      const createClient = ldap.default?.createClient || ldap.createClient;
      if (!createClient) {
        throw new Error('ldapjs createClient function not found. Available exports: ' + Object.keys(ldap).join(', '));
}
      // Continue with ldapjs testing
      const client = createClient({
        url: this.config.url,
    connectTimeout: this.config.connectTimeout || 5000,
    timeout: this.config.searchTimeout || 5000
});
      return new Promise((resolve) => {
        let connectionSucceeded = false;
        // Test 1: Connection
        client.on('connect', () => {
          connectionSucceeded = true;
          result.details.connection.success = true;
          // Test 2: Bind (authentication with service account)
          const bindDN = this.config.bindDN || '';
          const bindPassword = this.config.bindPassword || '';
          client.bind(bindDN, bindPassword, (bindErr: any) => {
            if (bindErr) {
              result.details.bind.error = bindErr.message;
              result.message = `LDAP bind failed: ${bindErr.message}`;
              client.destroy();
              resolve(result);
              return;
}
            result.details.bind.success = true;
              // Test 3: Search capability
            const testFilter = testUsername
              ? this.config.userFilter.replace('{username}', escapeLdapFilter(testUsername))
              : '(objectClass=*)';
            // Request comprehensive user attributes
            const searchOptions = {
              filter: testFilter,
    scope: 'sub' as any,
    sizeLimit: 1,
    attributes: [
                'dn', 'cn', 'sn', 'givenName', 'displayName',
                'mail', 'sAMAccountName', 'userPrincipalName',
                'department', 'title', 'company', 'telephoneNumber',
                'memberOf', this.config.roleAttribute,
                'objectClass', 'whenCreated', 'whenChanged'
              ].filter((a): a is string => typeof a === 'string')
};
            client.search(this.config.baseDN, searchOptions, (searchErr: any, searchRes: any) => {
              if (searchErr) {
                result.details.search.error = searchErr.message;
                result.message = `LDAP search failed: ${searchErr.message}`;
                client.destroy();
                resolve(result);
                return;
}
              let userFound = false;
              let userDN = '';
              let userData: any = null;
              searchRes.on('searchEntry', (entry: any) => {
                userFound = true;
                userDN = entry.dn?.toString() || '';
                result.details.search.userFound = true;
                // Capture user data
                userData = {
                  dn: userDN,
    attributes: {}
};
                if (entry.attributes) {
                  entry.attributes.forEach((attr: any) => {
                    userData.attributes[attr.type] = attr.values;
});
}
                // Store user data in result
                (result as any).userData = userData;
});
              searchRes.on('end', () => {
                result.details.search.success = true;
                // Test 4: Authentication (if test credentials provided)
                if (testUsername && testPassword && userFound && userDN) {
                  result.details.authentication.tested = true;
                  client.bind(userDN, testPassword, (authErr: any) => {
                    if (authErr) {
                      result.details.authentication.error = authErr.message;
                      result.message = `LDAP configuration valid, but test authentication failed: ${authErr.message}`;
} else {
                      result.details.authentication.success = true;
                      result.success = true;
                      result.message = 'LDAP configuration fully validated with test authentication';
}
                    client.destroy();
                    resolve(result);
});
} else {
                  // No authentication test, but search worked
                  if (testUsername && !userFound) {
                    result.message = `LDAP connection and search successful, but test user '${testUsername}' not found`;
} else {
                    result.success = true;
                    result.message = 'LDAP connection and search successful (authentication not tested)';
}
                  client.destroy();
                  resolve(result);
}
});
              searchRes.on('error', (searchResErr: any) => {
                result.details.search.error = searchResErr.message;
                result.message = `LDAP search result error: ${searchResErr.message}`;
                client.destroy();
                resolve(result);
});
});
});
});
        client.on('error', (connErr: any) => {
          if (!connectionSucceeded) {
            result.details.connection.error = connErr.message;
            result.message = `LDAP connection failed: ${connErr.message}`;
}
          client.destroy();
          resolve(result);
});
        // Timeout handling
        setTimeout(() => {
          if (!connectionSucceeded) {
            result.details.connection.error = 'Connection timeout';
            result.message = 'LDAP connection timed out';
            client.destroy();
            resolve(result);
}
}, this.config.connectTimeout || 5000);
});
} catch (error: any) {
      result.message = `LDAP test failed: ${error.message}`;
      return result;
}
}
}
// Example usage
export function createLDAPAdapter(config: LDAPConfig): LDAPAuthAdapter {
  return new LDAPAuthAdapter(config);
}
// Environment-based configuration helper
export function createLDAPAdapterFromEnv(): LDAPAuthAdapter | null {
  const config = createConfigFromEnv();
  return config ? new LDAPAuthAdapter(config) : null;
}
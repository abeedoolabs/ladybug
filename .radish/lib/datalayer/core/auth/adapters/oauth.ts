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

/**
 * OAuth 2.0 / OpenID Connect Authentication Adapter
 *
 * Supports OAuth2 flows and OIDC for Google, Microsoft, GitHub, etc.
 */
import { BaseAuthAdapter, type DataLayerAuth, type SvelteKitAuth } from '../adapter';
import type { AuthAdapter } from '../adapter';
interface OAuthConfig {
  provider: 'google' | 'microsoft' | 'github' | 'custom';
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  // Custom provider settings
  authUrl?: string;
  tokenUrl?: string;
  userInfoUrl?: string;
  // Role mapping
  roleMapping?: {
    emailDomains?: Record<string, string[]>;  // email domains to roles
    userAttributes?: Record<string, string[]>; // user attributes to roles
};
  // Additional scopes
  scopes?: string[];
}
interface OAuthUser {
  id: string;
  email: string;
  name: string;
  provider: string;
  providerData: Record<string, any>;
}
interface OAuthAuthContext {
  user: OAuthUser;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
}
export class OAuthAuthAdapter extends BaseAuthAdapter<OAuthAuthContext> implements AuthAdapter<OAuthAuthContext> {
  constructor(private config: OAuthConfig) {
    super();
}
  async fromRequest(request: Request): Promise<OAuthAuthContext | null> {
    // Check for session token (after OAuth flow completion)
    const authHeader = request.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7);
      return await this.verifyOAuthSession(token);
}
    // Check for session cookie
    const cookies = this.parseCookies(request.headers.get('cookie') || '');
    if (cookies.oauth_session) {
      return await this.verifyOAuthSession(cookies.oauth_session);
}
    return null;
}
  toDataLayer(oauthAuth: OAuthAuthContext | null): DataLayerAuth | null {
    if (!oauthAuth) return null;
    const { user } = oauthAuth;
    const roles = this.mapOAuthUserToRoles(user);
    return {
      userId: this.generateUserId(user),
    roles
};
}
  toSvelteKit(oauthAuth: OAuthAuthContext | null): SvelteKitAuth {
    const dataLayerAuth = this.toDataLayer(oauthAuth);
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
  // OAuth-specific methods
  /**
   * Generate authorization URL for OAuth flow
   */
  generateAuthUrl(state?: string): string {
    const params = new URLSearchParams({
      client_id: this.config.clientId,
    redirect_uri: this.config.redirectUri,
    response_type: 'code',
    scope: this.getScopes().join(' '),
      ...(state && { state })
});
    const authUrl = this.getAuthUrl();
    return `${authUrl}?${params.toString()}`;
}
  /**
   * Exchange authorization code for access token and user info
   */
  async exchangeCodeForUser(code: string, state?: string): Promise<OAuthAuthContext | null> {
    try {
      // Exchange code for tokens
      const tokenResponse = await fetch(this.getTokenUrl(), {
        method: 'POST',
    headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
  },
    body: new URLSearchParams({
          client_id: this.config.clientId,
    client_secret: this.config.clientSecret,
    code,
    redirect_uri: this.config.redirectUri,
    grant_type: 'authorization_code'
})
});
      if (!tokenResponse.ok) {
        throw new Error('Token exchange failed');
}
      const tokenData = await tokenResponse.json();
      const { access_token, refresh_token, expires_in } = tokenData;
      // Get user info
      const userResponse = await fetch(this.getUserInfoUrl(), {
        headers: {
          'Authorization': `Bearer ${access_token}`
}
});
      if (!userResponse.ok) {
        throw new Error('User info fetch failed');
}
      const userData = await userResponse.json();
      const user = this.normalizeUserData(userData);
      return {
        user,
    accessToken: access_token,
    refreshToken: refresh_token,
    expiresAt: expires_in ? new Date(Date.now() + expires_in * 1000) : undefined
};
} catch (error) {
      console.error('OAuth exchange error:', error);
      return null;
}
}
  private getAuthUrl(): string {
    switch (this.config.provider) {
      case 'google':
        return 'https://accounts.google.com/o/oauth2/v2/auth';
      case 'microsoft':
        return 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize';
      case 'github':
        return 'https://github.com/login/oauth/authorize';
      case 'custom':
        return this.config.authUrl!;
      default:
        throw new Error(`Unsupported OAuth provider: ${this.config.provider}`);
}
}
  private getTokenUrl(): string {
    switch (this.config.provider) {
      case 'google':
        return 'https://oauth2.googleapis.com/token';
      case 'microsoft':
        return 'https://login.microsoftonline.com/common/oauth2/v2.0/token';
      case 'github':
        return 'https://github.com/login/oauth/access_token';
      case 'custom':
        return this.config.tokenUrl!;
      default:
        throw new Error(`Unsupported OAuth provider: ${this.config.provider}`);
}
}
  private getUserInfoUrl(): string {
    switch (this.config.provider) {
      case 'google':
        return 'https://www.googleapis.com/oauth2/v2/userinfo';
      case 'microsoft':
        return 'https://graph.microsoft.com/v1.0/me';
      case 'github':
        return 'https://api.github.com/user';
      case 'custom':
        return this.config.userInfoUrl!;
      default:
        throw new Error(`Unsupported OAuth provider: ${this.config.provider}`);
}
}
  private getScopes(): string[] {
    const baseScopes = {
      google: ['openid', 'email', 'profile'],
    microsoft: ['openid', 'email', 'profile'],
    github: ['user:email'],
    custom: []
};
    return [
      ...baseScopes[this.config.provider],
      ...(this.config.scopes || [])
    ];
}
  private normalizeUserData(userData: any): OAuthUser {
    switch (this.config.provider) {
      case 'google':
        return {
          id: userData.id,
    email: userData.email,
    name: userData.name,
    provider: 'google',
    providerData: userData
};
      case 'microsoft':
        return {
          id: userData.id,
    email: userData.mail || userData.userPrincipalName,
    name: userData.displayName,
    provider: 'microsoft',
    providerData: userData
};
      case 'github':
        return {
          id: String(userData.id),
    email: userData.email,
    name: userData.name || userData.login,
    provider: 'github',
    providerData: userData
};
      case 'custom':
        // Allow custom normalization - implement based on your provider
        return {
          id: userData.id || userData.sub,
    email: userData.email,
    name: userData.name || userData.display_name,
    provider: 'custom',
    providerData: userData
};
      default:
        throw new Error(`Unsupported OAuth provider: ${this.config.provider}`);
}
}
  private mapOAuthUserToRoles(user: OAuthUser): string[] {
    const roles = new Set<string>(['USER']); // Default role
    const mapping = this.config.roleMapping;
    if (!mapping) return Array.from(roles);
    // Map by email domain
    if (mapping.emailDomains && user.email) {
      const domain = user.email.split('@')[1];
      const domainRoles = mapping.emailDomains[domain];
      if (domainRoles) {
        domainRoles.forEach(role => roles.add(role));
}
}
    // Map by user attributes
    if (mapping.userAttributes) {
      for (const [attribute, attributeRoles] of Object.entries(mapping.userAttributes)) {
        const value = user.providerData[attribute];
        if (value && attributeRoles) {
          attributeRoles.forEach(role => roles.add(role));
}
}
}
    return Array.from(roles);
}
  private generateUserId(user: OAuthUser): string {
    return `${user.provider}:${user.id}`;
}
  private parseCookies(cookieHeader: string): Record<string, string> {
    return cookieHeader.split(';').reduce((acc, cookie) => {
      const [key, value] = cookie.trim().split('=');
      if (key && value) acc[key] = value;
      return acc;
}, {} as Record<string, string>);
}
  private async verifyOAuthSession(token: string): Promise<OAuthAuthContext | null> {
    // Implement session token verification
    // Could use JWT, Redis, database, etc.
    // This is a placeholder - implement based on your session strategy
    return null;
}
}
// Factory functions for common providers
export function createGoogleOAuthAdapter(config: Omit<OAuthConfig, 'provider'>): OAuthAuthAdapter {
  return new OAuthAuthAdapter({ ...config, provider: 'google' });
}
export function createMicrosoftOAuthAdapter(config: Omit<OAuthConfig, 'provider'>): OAuthAuthAdapter {
  return new OAuthAuthAdapter({ ...config, provider: 'microsoft' });
}
export function createGitHubOAuthAdapter(config: Omit<OAuthConfig, 'provider'>): OAuthAuthAdapter {
  return new OAuthAuthAdapter({ ...config, provider: 'github' });
}
// Environment-based configuration helpers
export function createGoogleOAuthFromEnv(): OAuthAuthAdapter | null {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) {
    return null;
}
  return createGoogleOAuthAdapter({
    clientId,
    clientSecret,
    redirectUri,
    roleMapping: {
      emailDomains: process.env.GOOGLE_ROLE_DOMAINS
        ? JSON.parse(process.env.GOOGLE_ROLE_DOMAINS)
        : undefined
}
});
}
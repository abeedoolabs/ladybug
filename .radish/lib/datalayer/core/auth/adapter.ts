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
 * Auth Adapter Pattern for integrating existing authentication systems
 * with the generated data layer.
 *
 * The data layer expects auth in a specific format for owner-scoping and
 * role-based access control. This adapter pattern bridges your existing
 * auth system to the data layer's expectations.
 */
// The auth format expected by data layer services
export interface DataLayerAuth {
  userId: string;
  roles: string[];
}
// The auth format expected by SvelteKit adapter
export interface SvelteKitAuth {
  principal: {
    type: 'user';
    id: string;
    roles: string[];
} | null;
}
/**
 * Implement this interface to bridge your app's auth to the data layer
 */
export interface AuthAdapter<TAppAuth = any> {
  /**
   * Convert your app's auth context to data layer format
   * @param appAuth Your application's auth object (user, session, etc.)
   * @returns Data layer compatible auth or null if not authenticated
   */
  toDataLayer(appAuth: TAppAuth | null): DataLayerAuth | null;
  /**
   * Convert your app's auth to SvelteKit adapter format
   * @param appAuth Your application's auth object
   * @returns SvelteKit compatible auth format
   */
  toSvelteKit(appAuth: TAppAuth | null): SvelteKitAuth;
  /**
   * Extract and verify auth from incoming request
   * @param request The incoming HTTP request
   * @returns Your app's auth object or null
   */
  fromRequest(request: Request): Promise<TAppAuth | null>;
}
/**
 * Base implementation that you can extend for your app
 *
 * Example usage:
 * ```typescript
 * import { BaseAuthAdapter } from './packages/server/auth/adapter';
 *
 * class MyAuthAdapter extends BaseAuthAdapter<MyUser> {
 *   async fromRequest(request: Request) {
 *     const token = request.headers.get('authorization')?.split(' ')[1];
 *     return await verifyJWT(token);
 *   }
 *
 *   toDataLayer(user: MyUser | null) {
 *     if (!user) return null;
 *     return {
 *       userId: user.id,
 *       roles: user.permissions.includes('admin') ? ['ADMIN'] : ['USER']
 *     };
 *   }
 * }
 * ```
 */
export class BaseAuthAdapter<TAppAuth = any> implements AuthAdapter<TAppAuth> {
  toDataLayer(appAuth: TAppAuth | null): DataLayerAuth | null {
    if (!appAuth) return null;
    // Override this with your app's auth structure
    // Common patterns:
    const auth = appAuth as any;
    // If your auth has id/userId and roles/permissions
    if (auth.id || auth.userId) {
      return {
        userId: auth.id || auth.userId,
    roles: auth.roles || auth.permissions || []
};
}
    return null;
}
  toSvelteKit(appAuth: TAppAuth | null): SvelteKitAuth {
    const dataLayerAuth = this.toDataLayer(appAuth);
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
  async fromRequest(request: Request): Promise<TAppAuth | null> {
    // Override with your auth extraction logic
    // Common patterns:
    // 1. Bearer token from Authorization header
    const authHeader = request.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7);
      // TODO: Verify your JWT/token here
      // return await verifyToken(token);
}
    // 2. Session cookie
    const cookie = request.headers.get('cookie');
    if (cookie) {
      // TODO: Parse and verify session
      // return await getSession(cookie);
}
    return null;
}
}
// DevAuthAdapter was removed in v0.13 — use the /setup wizard to create
// a real admin account. No auth bypass should exist in any environment.
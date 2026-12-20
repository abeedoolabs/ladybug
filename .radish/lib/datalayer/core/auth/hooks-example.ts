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
 * Example hooks.server.ts showing different auth integration approaches.
 * Copy and modify this for your app's src/hooks.server.ts
 *
 * USAGE IN ROUTES:
 * ```typescript
 * import { ProductService, createServiceAuthFromLocals } from '@generated/datalayer/services';
 *
 * export async function load({ locals }) {
 *   const auth = createServiceAuthFromLocals(locals.auth);
 *   const service = new ProductService(auth);
 *   const products = await service.list({ limit: 25 });
 *   return { products };
 * }
 * ```
 */
import type { Handle } from '@sveltejs/kit';
import { connectMongo } from '@core/db/mongoose';
// OPTION 1: Use built-in auth with session cookies + API keys
import { verifySessionCookie, verifyBearer } from '@core/auth/verify';
import { toLocalsAuth } from '@core/auth/types';
export const handle: Handle = async ({ event, resolve }) => {
  await connectMongo();
  // Try bearer first, then session cookie
  const authz = event.request.headers.get('authorization');
  const apiPrincipal = await verifyBearer(authz);
  const userPrincipal = apiPrincipal ? null : await verifySessionCookie(event);
  event.locals.auth = toLocalsAuth(apiPrincipal ?? userPrincipal ?? undefined);
  return resolve(event);
};
// OPTION 2 (removed in v0.13.1): there is no dev auth bypass. Run the setup
// wizard to create a real admin account and log in with it, in every environment.
/*
// OPTION 3: Custom auth with adapter pattern
import { BaseAuthAdapter } from '@core/auth/adapter';
interface YourAppUser {
  id: string;
  email: string;
  permissions: string[];
}
class YourAuthAdapter extends BaseAuthAdapter<YourAppUser> {
  async fromRequest(request: Request): Promise<YourAppUser | null> {
    // Your custom auth logic
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7);
    try {
      // Replace with your JWT verification
      return await verifyYourJWT(token);
} catch {
      return null;
}
}
  toDataLayer(user: YourAppUser | null) {
    if (!user) return null;
    return {
      userId: user.id,
    roles: user.permissions.includes('admin') ? ['ADMIN'] : ['USER']
};
}
}
const authAdapter = new YourAuthAdapter();
export const handle: Handle = async ({ event, resolve }) => {
  await connectMongo();
  const appUser = await authAdapter.fromRequest(event.request);
  event.locals.auth = authAdapter.toSvelteKit(appUser);
  return resolve(event);
};
*/
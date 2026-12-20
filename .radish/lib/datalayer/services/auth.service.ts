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

import { UserRepo } from '../core/repos/user.repo';
import { ProfileRepo } from '../core/repos/profile.repo';
import { loginPasswordReqSchema, registerReqSchema, changePasswordReqSchema, setPasswordReqSchema, forgotPasswordReqSchema, resetPasswordReqSchema, importUserReqSchema, parseLDAPConfig, createLDAPConfigFromEnv } from '../contracts/auth';
import type { LoginPasswordReq, RegisterReq, ChangePasswordReq, SetPasswordReq, ForgotPasswordReq, ResetPasswordReq, ImportUserReq } from '../contracts/auth';
import bcrypt from 'bcryptjs';
import { generateResetToken, hashResetToken } from '../core/auth/tokens';
import { absoluteUrl } from '../core/util/public-url';
// Type-only: createInvitation narrows an invitation's grants against the inviter, so it
// needs the shape of a request's auth. No runtime import, so no cycle with core/auth.
import type { ServiceAuth } from '../core/auth/guard';
const SALT_ROUNDS = 10;
const RESET_TOKEN_EXPIRY_MS = 60 * 60 * 1000; // 1 hour
function normEmail(e: string) { return e.trim().toLowerCase(); }
export class AuthService {
  private userRepo = new UserRepo();
  private profileRepo = new ProfileRepo();
  async register(input: unknown) {
    const {
      email, password, name, tenantIds,
    firstName, lastName, avatarUrl, bio, street, city, region, postal, country, timezone, locale, phone, website
} = registerReqSchema.parse(input);
    const e = normEmail(email);
    // Check if user exists
    const existingUsers = await this.userRepo.list({ email: e, limit: 1 });
    if (existingUsers.items.length > 0) throw new Error('EMAIL_IN_USE');
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await this.userRepo.create({
      email: e,
    displayName: name,
    roles: ['USER'],
    passwordHash,
      ...(tenantIds?.length ? { orgIds: tenantIds.map(String) } : {}),
});
    // Create profile with provided information
    const profileData = {
      userId: user.id,
    ownerId: user.id, // Self-owned
      // Profile fields from registration
      firstName: firstName || undefined,
    lastName: lastName || undefined,
    avatarUrl: avatarUrl || undefined,
    bio: bio || undefined,
    street: street || undefined,
    city: city || undefined,
    region: region || undefined,
    postal: postal || undefined,
    country: country || undefined,
    phone: phone || undefined,
    website: website || undefined,
      // Ensure timezone and locale have defaults
      timezone: timezone || 'UTC',
    locale: locale || 'en-US'
};
    await this.profileRepo.create(profileData);
    return { id: user.id, email: user.email, name: user.displayName, roles: user.roles ?? [] };
}
  async loginPassword(input: unknown) {
    const { email, password } = loginPasswordReqSchema.parse(input);
    const e = normEmail(email);
    // Find user by email
    const users = await this.userRepo.list({ email: e, limit: 1 });
    if (users.items.length === 0) throw new Error('BAD_CREDENTIALS');
    const user = users.items[0];
    // Note: passwordHash access requires direct model access due to select: false
    // This is the one case where we need to bypass the repo for security fields
    const { UserModel } = await import('@core/models/user.model');
    const userWithPassword: any = await UserModel.findById(user.id).select('+passwordHash').lean().exec();
    if (!userWithPassword?.passwordHash) throw new Error('BAD_CREDENTIALS');
    const ok = await bcrypt.compare(password, userWithPassword.passwordHash);
    if (!ok) throw new Error('BAD_CREDENTIALS');
    return { id: user.id, email: user.email, name: user.displayName, roles: user.roles ?? [] };
}
  /**
   * Resolve the LDAP directory configuration from server-side sources only.
   *
   * SECURITY: the config names the server that decides whether a password is
   * correct and the roles that server may assign. A caller who supplies it can
   * point authentication at a directory they control and answer their own
   * password challenge — a complete authentication bypass. It is therefore
   * resolved here, never accepted from a request.
   *
   * Order: environment (LDAP_URL + LDAP_BASE_DN), then the system 'ldap'
   * Setting. Fails closed: a missing config, or one not marked enabled, throws.
   */
  private async resolveLDAPConfig() {
    let raw: unknown = createLDAPConfigFromEnv();
    if (!raw) {
      try {
        const { getSystemSetting } = await import('../services/setting.service');
        raw = await getSystemSetting('ldap');
} catch {
        // Settings collection may not exist yet — treated as "no config".
}
}
    if (!raw) throw new Error('LDAP_NOT_CONFIGURED');
    const config = parseLDAPConfig(raw);
    if (!config.enabled) throw new Error('LDAP_DISABLED');
    return config;
}
  /**
   * Authenticate against the configured LDAP directory.
   *
   * @param input      { email, password }
   * @param _ignored   Deprecated. A config passed here is IGNORED — see
   *                   resolveLDAPConfig. The parameter is kept only so existing
   *                   callers keep compiling; drop it at the call site.
   */
  async loginLDAP(input: unknown, _ignored?: unknown) {
    if (_ignored !== undefined) {
      console.warn('[auth] loginLDAP: the ldapConfig argument is ignored; config is read from env or the ldap Setting. Remove it from the call site.');
}
    // Resolve the directory server-side. Never from the caller.
    const config = await this.resolveLDAPConfig();
    // Parse login credentials (reuse password login schema)
    const { email, password } = loginPasswordReqSchema.parse(input);
    const e = normEmail(email);
    // Enforce the configured domain allow-list. Bare directory usernames carry
    // no domain, so only addresses are checked.
    if (config.domains?.length && e.includes('@')) {
      const domain = e.split('@')[1] ?? '';
      const allowed = config.domains.some((d) => d.trim().toLowerCase() === domain);
      if (!allowed) throw new Error('LDAP_DOMAIN_NOT_ALLOWED');
}
    // Import and create LDAP adapter
    const { createLDAPAdapter } = await import('../core/auth/adapters/ldap');
    const ldapAdapter = createLDAPAdapter(config);
    try {
      // Authenticate against LDAP
      const ldapUser = await ldapAdapter.authenticate(email, password);
      // Check if user exists locally
      let user;
      const existingUsers = await this.userRepo.list({ email: e, limit: 1 });
      if (existingUsers.items.length === 0) {
        // Create user if LDAP config allows
        if (!config.createLocalUser) {
          throw new Error('ACCOUNT_NOT_FOUND');
}
        user = await this.userRepo.create({
          email: e,
    displayName: ldapUser.displayName || e,
    roles: ldapUser.roles || config.defaultRoles || ['USER'],
          // No password hash for LDAP users
          //
          // And recorded as such, because the absence of a hash does not mean this on
          // its own: importUser() deliberately creates accounts with no hash so the
          // holder can set one through forgot-password. Without this field the two
          // cases are indistinguishable, and the reset flow has to guess. See
          // isDirectoryManaged().
          authProvider: 'ldap'
});
        // Create basic profile
        await this.profileRepo.create({
          userId: user.id,
    ownerId: user.id,
    firstName: ldapUser.firstName,
    lastName: ldapUser.lastName,
    timezone: 'UTC',
    locale: 'en-US'
});
} else {
        user = existingUsers.items[0];
        // Backfill for accounts provisioned before authProvider existed, so a
        // long-running deployment's LDAP users are recognised as such the first time
        // they sign in rather than needing a migration.
        //
        // ONLY when there is no local hash. An account with both a directory entry and
        // a local password genuinely has two ways in — an admin set one, or it predates
        // LDAP being switched on — and marking it directory-managed would withdraw the
        // reset that is those people's only recourse. The shadow-credential concern that
        // motivates all of this does not apply to a password the operator chose to keep.
        if (user.authProvider !== 'ldap') {
          const { UserModel } = await import('@core/models/user.model');
          const withHash: any = await UserModel.findById(user.id).select('+passwordHash').lean().exec();
          if (!withHash?.passwordHash) {
            await this.userRepo.update(user.id, { authProvider: 'ldap' });
            user.authProvider = 'ldap';
}
}
        // Roles the directory actually earned: only groups matched by the
        // administrator-configured roleMapping. defaultRoles are NOT applied to
        // an existing account — they would silently rewrite locally assigned
        // roles on every login (an invited ADMIN comes back as USER), and when
        // the config was caller-controlled they were an escalation primitive.
        //
        // Mapped roles are merged into the roles the account already holds
        // rather than replacing them, so a local assignment survives a login.
        const mappedRoles = ldapUser.mappedRoles ?? [];
        const existingRoles = user.roles ?? [];
        const newRoles = mappedRoles.filter((r) => !existingRoles.includes(r));
        const displayNameChanged = !!ldapUser.displayName && ldapUser.displayName !== user.displayName;
        if (newRoles.length > 0 || displayNameChanged) {
          const roles = [...existingRoles, ...newRoles];
          await this.userRepo.update(user.id, {
            roles,
    displayName: ldapUser.displayName || user.displayName
});
          user.roles = roles;
}
        // ENHANCEMENT: Update profile firstName/lastName from LDAP on each login
        if (ldapUser.firstName || ldapUser.lastName) {
          const existingProfiles = await this.profileRepo.list({ userId: user.id, limit: 1 });
          if (existingProfiles.items.length > 0) {
            const profileUpdate: any = {};
            if (ldapUser.firstName) profileUpdate.firstName = ldapUser.firstName;
            if (ldapUser.lastName) profileUpdate.lastName = ldapUser.lastName;
            if (Object.keys(profileUpdate).length > 0) {
              await this.profileRepo.update(existingProfiles.items[0].id, profileUpdate);
}
} else {
            // Create profile if it doesn't exist
            await this.profileRepo.create({
              userId: user.id,
    ownerId: user.id,
    firstName: ldapUser.firstName,
    lastName: ldapUser.lastName,
    timezone: 'UTC',
    locale: 'en-US'
});
}
}
}
      return {
        id: user.id,
    email: user.email,
    name: user.displayName,
    roles: user.roles ?? []
};
} catch (error: any) {
      // Map LDAP-specific errors
      if (error.message === 'LDAP_BIND_FAILED') {
        throw new Error('BAD_CREDENTIALS');
}
      throw error;
}
}
  /**
   * Does this account's password live in a directory rather than in this database?
   *
   * `=== 'ldap'` and not `!== 'local'`, deliberately. Two kinds of account have no
   * value here at all: every row written before the field existed, and every account
   * importUser() created without a hash so its holder could set one through
   * forgot-password. Treating "unknown" as directory-managed would take the reset flow
   * away from exactly the people who need it.
   *
   * Absence of `passwordHash` is NOT the test, for the same reason — it is true of
   * both an LDAP account and an imported one.
   */
  private isDirectoryManaged(user: any): boolean {
    return user?.authProvider === 'ldap';
}
  async changePassword(userId: string, input: unknown) {
    const { currentPassword, newPassword } = changePasswordReqSchema.parse(input);
    // Verify user exists
    const user = await this.userRepo.get(userId);
    if (!user) throw new Error('FORBIDDEN');
    // Access passwordHash directly (security field not exposed via repo)
    const { UserModel } = await import('@core/models/user.model');
    const userWithPassword: any = await UserModel.findById(userId).select('+passwordHash').exec();
    if (!userWithPassword?.passwordHash) {
      // A directory account has no local hash to compare against, which is a different
      // thing from being refused. FORBIDDEN reads as "you may not"; the caller needs to
      // hear "there is nothing here to change — go to your directory".
      throw new Error(this.isDirectoryManaged(user) ? 'DIRECTORY_MANAGED' : 'FORBIDDEN');
}
    const ok = await bcrypt.compare(currentPassword, userWithPassword.passwordHash);
    if (!ok) throw new Error('BAD_CREDENTIALS');
    // Update password via repo
    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    await this.userRepo.update(userId, { passwordHash: newPasswordHash });
    return { ok: true };
}
  /**
   * Test LDAP configuration and connection
   * Provides detailed diagnostic information for admins configuring LDAP
   */
  async testLDAPConnection(ldapConfig?: unknown, testUsername?: string, testPassword?: string) {
    try {
      // Parse and validate LDAP configuration
      const { parseLDAPConfig, createLDAPConfigFromEnv } = await import('../contracts/auth');
      let config;
      let configSource = '';
      if (ldapConfig) {
        // Test provided configuration
        configSource = 'provided';
        config = parseLDAPConfig(ldapConfig);
} else {
        // Try multiple sources in priority order
        // 1. Try environment variables first
        try {
          config = createLDAPConfigFromEnv();
          if (config) {
            configSource = 'environment';
}
} catch {
          // Environment config not available or invalid
}
        // 2. Try settings if no environment config
        // Uses getSystemSetting which decrypts encryptedKey fields automatically.
        // Works whether the setting is encrypted or not.
        if (!config) {
          try {
            const { getSystemSetting } = await import('../services/setting.service');
            const ldapConfigFromSettings = await getSystemSetting('ldap');
            if (ldapConfigFromSettings) {
              config = parseLDAPConfig(ldapConfigFromSettings);
              configSource = 'settings';
}
} catch (parseError: any) {
            return {
              success: false,
    message: `Invalid LDAP configuration in settings: ${parseError.message}`,
    details: {
                connection: { success: false, error: 'Invalid configuration' },
    bind: { success: false },
    search: { success: false },
    authentication: { success: false, tested: false }
}
};
}
}
        // 3. No configuration found anywhere
        if (!config) {
          return {
            success: false,
    message: 'No LDAP configuration found (checked environment variables and settings)',
    details: {
              connection: { success: false, error: 'No configuration found' },
    bind: { success: false },
    search: { success: false },
    authentication: { success: false, tested: false }
}
};
}
}
      // Create LDAP adapter and test connection
      const { createLDAPAdapter } = await import('../core/auth/adapters/ldap');
      const ldapAdapter = createLDAPAdapter(config);
      const testResult = await ldapAdapter.testConnection(testUsername, testPassword);
      // Add configuration source to the result
      return {
        ...testResult,
    configSource,
    message: `${testResult.message} (config from: ${configSource})`
};
} catch (error: any) {
      return {
        success: false,
    message: `LDAP test failed: ${error.message}`,
    details: {
          connection: { success: false, error: error.message },
    bind: { success: false },
    search: { success: false },
    authentication: { success: false, tested: false }
}
};
}
}
  /**
   * Import a user with self-ownership (admin use only)
   * This method is designed for batch imports where users should own themselves
   *
   * @param input - ImportUserData containing user and profile information
   * @returns The created user with their ID
   */
  async importUser(input: unknown) {
    const data = importUserReqSchema.parse(input);
    const e = normEmail(data.email);
    // Check if user already exists
    const existingUsers = await this.userRepo.list({ email: e, limit: 1 });
    if (existingUsers.items.length > 0) {
      throw new Error('EMAIL_IN_USE');
}
    // Prepare password hash
    let passwordHash: string | undefined;
    if (data.passwordHash) {
      // Use provided hash (for migrations from other systems)
      passwordHash = data.passwordHash;
} else if (data.password) {
      // Hash the provided password
      passwordHash = await bcrypt.hash(data.password, 10);
}
    // If neither provided, passwordHash remains undefined (user must reset)
    // Create user without ownerId (will be set after creation)
    const user = await this.userRepo.create({
      email: e,
    displayName: data.displayName || data.firstName || e.split('@')[0],
    roles: data.roles || ['USER'],
    passwordHash
});
    // Update user to own themselves
    await this.userRepo.update(user.id, { ownerId: user.id });
    // Create profile if data provided
    if (data.profile) {
      const profileData = {
        userId: user.id,
    ownerId: user.id, // Self-owned
        ...data.profile
};
      await this.profileRepo.create(profileData);
} else {
      // Create minimal profile with defaults
      await this.profileRepo.create({
        userId: user.id,
    ownerId: user.id,
    firstName: data.firstName,
    lastName: data.lastName,
    timezone: 'UTC',
    locale: 'en-US'
});
}
    // Return the created user (without sensitive data)
    return {
      id: user.id,
    email: user.email,
    displayName: user.displayName,
    roles: user.roles
};
}
  // ── Password Recovery ──────────────────────────────────────────
  /**
   * Set a user's password (admin operation — no current-password check).
   * Requires user:manage permission on the caller's guard.
   * Use for admin resets, setup flows, and import scripts.
   */
  async setPassword(userId: string, input: unknown) {
    const { newPassword } = setPasswordReqSchema.parse(input);
    const user = await this.userRepo.get(userId);
    if (!user) throw new Error('NOT_FOUND');
    const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await this.userRepo.update(userId, { passwordHash });
    return { ok: true };
}
  /**
   * Initiate password reset. Returns the plaintext token.
   * Caller is responsible for delivering it (email, SMS, etc.).
   * Always returns the same shape — does not reveal whether the email exists.
   */
  async forgotPassword(input: unknown): Promise<{ sent: true }> {
    const { email } = forgotPasswordReqSchema.parse(input);
    const e = normEmail(email);
    const users = await this.userRepo.list({ email: e, limit: 1 });
    if (users.items.length === 0) return { sent: true }; // don't reveal
    const user = users.items[0];
    // A directory account's password does not live here, so there is nothing a reset
    // token could change — and minting one would be considerably worse than useless.
    // Completing the reset WRITES a local passwordHash, and from then on loginPassword
    // accepts it: a credential the directory cannot see and cannot revoke. Disabling
    // the account in AD would no longer lock the person out of this app, which defeats
    // central deprovisioning — the single reason an organisation runs a directory.
    //
    // The response is `{ sent: true }` either way. The branch above exists so this
    // endpoint does not reveal which addresses have accounts; answering differently for
    // directory users would reveal which of them are directory users instead.
    if (this.isDirectoryManaged(user)) {
      try {
        const { getMailerAsync } = await import('../core/mailer/index');
        const mailer = await getMailerAsync();
        await mailer.send(
          e,
          "Your password is managed by your organisation",
          "<p>This account signs in with your organisation's directory credentials, so " +
            "this application cannot change its password. Use your organisation's usual " +
            "password-change process, or ask your IT administrator.</p>"
        );
} catch (err: any) {
        // Same posture as the reset mail below: logged, nothing minted, nothing leaked.
        console.error('[auth] Failed to send directory-managed notice:', err.message);
}
      return { sent: true };
}
    const { plaintext, hash } = generateResetToken();
    const expiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRY_MS);
    // Invalidate any existing tokens for this user
    const { PasswordResetTokenModel } = await import('@core/models/passwordresettoken.model');
    await PasswordResetTokenModel.deleteMany({ userId: user.id });
    await PasswordResetTokenModel.create({
      userId: user.id,
    tokenHash: hash,
    expiresAt,
});
    // Deliver the token (pluggable — see core/mailer/)
    try {
      const { getMailerAsync } = await import('../core/mailer/index');
      // Async: SMTP settings live in the database so they can be changed without a
      // redeploy. The sync getMailer() cannot read them and would silently fall back to
      // printing the reset link to the log.
      const mailer = await getMailerAsync();
      // Built from the DECLARED origin only, never from the request that asked for the
      // reset. That request is unauthenticated, so its Host header is chosen by whoever
      // sent it — and a link built on it would mail an attacker's domain to the victim's
      // inbox with a live reset token on the end. absoluteUrl() throws in production when
      // no origin is declared, which lands in the catch below: logged, token unusable,
      // nothing sent. A reset mail that does not arrive is a support ticket; one that
      // arrives pointing somewhere else is an account takeover.
      const resetUrl = absoluteUrl(`/reset-password/${plaintext}`, 'password reset');
      await mailer.send(e, 'Reset your password', `<p>Click <a href="${resetUrl}">here</a> to reset your password. This link expires in 1 hour.</p>`);
} catch (err: any) {
      console.error('[auth] Failed to send reset email:', err.message);
      // Log the token in dev so it's still usable
      if (process.env.NODE_ENV !== 'production') {
        console.log(`[auth] Reset token for ${e}: ${plaintext}`);
}
}
    return { sent: true };
}
  /**
   * Reset password using a token from forgotPassword().
   */
  async resetPassword(input: unknown): Promise<{ ok: true }> {
    const { token, newPassword } = resetPasswordReqSchema.parse(input);
    const tokenHash = hashResetToken(token);
    const { PasswordResetTokenModel } = await import('@core/models/passwordresettoken.model');
    const record: any = await PasswordResetTokenModel.findOne({ tokenHash }).lean().exec();
    if (!record) throw new Error('INVALID_TOKEN');
    if (record.usedAt) throw new Error('TOKEN_USED');
    if (record.expiresAt < new Date()) throw new Error('TOKEN_EXPIRED');
    // Re-checked here and not only in forgotPassword(). A token lives for an hour, and
    // an account can be linked to the directory inside that hour — by an LDAP login, or
    // by an administrator. Checking only at request time would leave a live token able
    // to write the local hash this is meant to prevent.
    const target = await this.userRepo.get(record.userId.toString());
    if (target && this.isDirectoryManaged(target)) throw new Error('DIRECTORY_MANAGED');
    const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await this.userRepo.update(record.userId.toString(), { passwordHash });
    await PasswordResetTokenModel.updateOne({ _id: record._id }, { usedAt: new Date() });
    return { ok: true };
}
  /**
   * Validate a reset token without consuming it.
   */
  async validateResetToken(token: string): Promise<{ valid: boolean }> {
    const tokenHash = hashResetToken(token);
    const { PasswordResetTokenModel } = await import('@core/models/passwordresettoken.model');
    const record: any = await PasswordResetTokenModel.findOne({ tokenHash }).lean().exec();
    if (!record || record.usedAt || record.expiresAt < new Date()) return { valid: false };
    return { valid: true };
}
  // ── Invitations ─────────────────────────────────────────────────────────
  //
  // Modelled on the password-reset flow above, and on CommerceHub's invite action, which
  // proved the parts worth keeping: reject a duplicate address up front, and never let a
  // failed email undo the invitation — an admin who sees "failed" and retries would
  // otherwise hit "already exists" and be stuck halfway.
  //
  // What is NOT copied from CommerceHub is creating the account immediately. That made a
  // live, passwordless account the moment an admin typed an address: nothing proved the
  // invitee controlled the mailbox, nothing expired, and with LDAP off the invitee had to
  // detour through "forgot password" to get in at all. Here the account does not exist
  // until the token is redeemed.
  //
  // SECURITY: email and roles come from the stored invitation, never from the accept
  // request. Reading either from the request body would make a forwarded link redeemable
  // under another identity, and role assignment a self-service operation.
  /**
   * What an inviter may confer, which is never more than they hold themselves.
   *
   * `createInvitation` used to take `roles` and `tenantIds` and store them as given. The
   * admin route is gated on the ADMIN role — correctly, because inviting a colleague into
   * the organisation you administer is a tenant admin's job — so under tenant-keyed roles
   * an admin of ONE organisation could hand-post `roles=ADMIN` with any tenant ids and
   * the invitee would redeem into exactly that.
   *
   * Checked against GLOBAL roles, not the ones the inviter holds in the tenant they are
   * acting in, and that is the subtle half. `acceptInvitation` writes a FLAT roles array
   * — deliberately, because scoping it before an app resolves an active tenant would lock
   * invitees out — so a flat `['ADMIN']` is admin in EVERY tenant. An org admin granting
   * it would be creating authority they do not have. The rule that survives is: the
   * invitee must not end up with more than the inviter has, and while the write is flat
   * that comparison has to be flat too.
   *
   * The cost is real and worth naming: an org admin cannot currently delegate admin of
   * their own organisation, because there is no way to express it. When the scoped write
   * in `acceptInvitation` lands (#33), this comparison becomes the tenant-relative one
   * and that case opens up — the rule does not change, only what is expressible.
   *
   * Refuses rather than silently narrowing. A legitimate admin who checked a box they may
   * not grant learns why; a silent downgrade would hand them an account that quietly
   * lacks what they asked for.
   */
  private narrowInvitationGrants(
    requested: { roles: string[]; tenantIds: string[] },
    inviter: ServiceAuth
  ): { roles: string[]; tenantIds: string[] } {
    // globalRoles with a fallback to roles, for the reason isPlatformAdmin() gives: a flat
    // User.roles array IS global, so the fallback is exact for any app that has not opted
    // into tenant-keyed roles.
    const globalRoles = inviter.globalRoles ?? inviter.roles ?? [];
    // A platform admin confers anything, which is what makes them a platform admin.
    if (globalRoles.includes('ADMIN')) return requested;
    const excessRoles = requested.roles.filter((r) => !globalRoles.includes(r));
    if (excessRoles.length) {
      throw new Error(`CANNOT_GRANT_ROLES:${excessRoles.join(',')}`);
}
    if (requested.tenantIds.length) {
      const tenants = (inviter.principal as any)?.tenants;
      if (tenants === undefined) {
        // Absence is not emptiness — the same distinction tenantSet() makes. A principal
        // with no `tenants` field never went through verify.ts, so we cannot tell what
        // this inviter belongs to, and guessing [] would read as "belongs nowhere" and
        // refuse a legitimate invitation for the wrong reason.
        throw new Error('INVITER_TENANCY_UNKNOWN');
}
      const excessTenants = requested.tenantIds.filter((t) => !tenants.includes(String(t)));
      if (excessTenants.length) {
        throw new Error(`CANNOT_GRANT_TENANTS:${excessTenants.join(',')}`);
}
}
    return requested;
}
  /**
   * Issue an invitation. Returns the plaintext token — the caller delivers it.
   *
   * `inviter` is REQUIRED and has no safe default, which is deliberate. Pass the request's
   * ServiceAuth and the grants are narrowed to what that principal may confer — see
   * narrowInvitationGrants(). Pass the literal `'platform'` for a seeder, a CLI or any
   * other context that legitimately has no principal; that skips the narrowing, so it is
   * spelled out at the call site rather than reached by omitting an argument. Same
   * reasoning as systemAuth({ allTenants: true }): the unconfined case is declared.
   */
  async createInvitation(input: { email: string; roles?: string[]; tenantIds?: string[]; invitedBy?: string; expiresInDays?: number; inviter: ServiceAuth | 'platform' }): Promise<{ invitation: any; token: string }> {
    const email = normEmail(input.email);
    if (!email) throw new Error('EMAIL_REQUIRED');
    const existing = await this.userRepo.list({ email, limit: 1 });
    if (existing.items.length > 0) throw new Error('USER_EXISTS');
    const { InvitationModel } = await import('@core/models/invitation.model');
    // One live invitation per address. Without this, re-inviting leaves earlier tokens
    // redeemable, so a link from a withdrawn invitation still works.
    await InvitationModel.deleteMany({ email, acceptedAt: { $exists: false } });
    // Defaulted BEFORE narrowing, so the default is checked like anything else. ['USER']
    // is the floor because an empty role array resolves no permissions at all.
    const requested = {
      roles: input.roles?.length ? input.roles : ['USER'],
    tenantIds: input.tenantIds ?? []
};
    const granted = input.inviter === 'platform'
      ? requested
      : this.narrowInvitationGrants(requested, input.inviter);
    const { plaintext, hash } = generateResetToken();
    const days = input.expiresInDays ?? 14;
    const invitation = await InvitationModel.create({
      email,
    roles: granted.roles,
    tenantIds: granted.tenantIds,
    tokenHash: hash,
    invitedBy: input.invitedBy,
    expiresAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000)
});
    return { invitation: invitation.toObject ? invitation.toObject() : invitation, token: plaintext };
}
  /**
   * Check a token without consuming it, so the accept page can render before asking for
   * a password. Returns the address so the form can show who it is for — deliberately
   * the stored one, not anything supplied.
   */
  async validateInvitation(token: string): Promise<{ valid: boolean; email?: string; reason?: string }> {
    const { InvitationModel } = await import('@core/models/invitation.model');
    const record: any = await InvitationModel.findOne({ tokenHash: hashResetToken(token) }).lean().exec();
    if (!record) return { valid: false, reason: 'NOT_FOUND' };
    if (record.acceptedAt) return { valid: false, reason: 'ALREADY_ACCEPTED' };
    if (record.revokedAt) return { valid: false, reason: 'REVOKED' };
    if (new Date(record.expiresAt) < new Date()) return { valid: false, reason: 'EXPIRED' };
    return { valid: true, email: record.email };
}
  /**
   * Redeem an invitation: create the account and mark the token used.
   */
  async acceptInvitation(input: { token: string; password: string; displayName?: string }): Promise<{ user: any }> {
    const { InvitationModel } = await import('@core/models/invitation.model');
    const tokenHash = hashResetToken(input.token);
    const record: any = await InvitationModel.findOne({ tokenHash }).lean().exec();
    if (!record) throw new Error('INVALID_TOKEN');
    if (record.acceptedAt) throw new Error('ALREADY_ACCEPTED');
    if (record.revokedAt) throw new Error('REVOKED');
    if (new Date(record.expiresAt) < new Date()) throw new Error('EXPIRED');
    if (!input.password || input.password.length < 8) throw new Error('WEAK_PASSWORD');
    // Re-check at redemption, not only at issue: an account can be created by any other
    // route in the days a link sits in a mailbox.
    const existing = await this.userRepo.list({ email: record.email, limit: 1 });
    if (existing.items.length > 0) throw new Error('USER_EXISTS');
    // `name`, not `displayName`. registerReqSchema requires `name` — it is the one
    // mandatory profile field — and register() maps it onto the User's displayName
    // itself. Passing displayName meant `name` arrived undefined and the parse threw, so
    // EVERY accepted invitation failed with a ZodError in every generated app: the link
    // was issued, mailed, and could never be redeemed. Nothing caught it because no test
    // had ever run acceptInvitation, and the admin panel's invite form was the only
    // caller — the half that was reachable worked.
    const user = await this.register({
      email: record.email,
    password: input.password,
    name: input.displayName || record.email.split('@')[0]
});
    // Roles and membership come from the invitation. register() creates a default user;
    // this is what the admin actually granted.
    //
    // ── Written FLAT, and therefore globally ────────────────────────────────────────
    //
    // A flat array means "these roles in every tenant", so inviting someone as an admin
    // of your organisation currently makes them an admin in every organisation they
    // later join. That is the tenant-scoped-roles hole, and this is where it is created.
    //
    // Scoping it is a one-line change — write
    // `{ [record.tenantIds[0]]: record.roles }` when the invitation names a tenant —
    // and it is deliberately NOT made here, because it is only correct once the app
    // resolves an active tenant in hooks.server.ts. Until it does, resolveRoles() has no
    // tenant to match and the invitee would receive NO roles at all: a silent lockout,
    // which is worse than the over-grant it fixes.
    //
    // So the shape is supported end to end and the switch is the app's to throw. See
    // docs/datalayer/access-control.md, "Tenant-scoped roles".
    const update: Record<string, any> = { roles: record.roles?.length ? record.roles : ['USER'] };
    if (record.tenantIds?.length) update.orgIds = record.tenantIds;
    await this.userRepo.update(user.id, update);
    // Single-use. Claimed by tokenHash with acceptedAt still unset, so two concurrent
    // redemptions of the same link cannot both create an account.
    const claimed = await InvitationModel.findOneAndUpdate(
      { tokenHash, acceptedAt: { $exists: false } },
      { $set: { acceptedAt: new Date(), acceptedUserId: user.id } }
    ).exec();
    if (!claimed) throw new Error('ALREADY_ACCEPTED');
    return { user: { ...user, roles: update.roles } };
}
  /**
   * Find a user by email (utility method for imports/checks)
   */
  async findUserByEmail(email: string) {
    const e = normEmail(email);
    const users = await this.userRepo.list({ email: e, limit: 1 });
    return users.items.length > 0 ? users.items[0] : null;
}
  /**
   * Create a new user (admin use - DEPRECATED, use importUser instead)
   * @deprecated Use importUser for better self-ownership handling
   */
  async createUser(userData: any) {
    console.warn('AuthService.createUser is deprecated. Use importUser instead for proper self-ownership.');
    return this.importUser(userData);
}
}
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

export interface Permission {
  key: string;
  entity: string;
  action: string;
  scope?: 'own' | 'all';
  field?: string;
  value?: string | boolean | number;
  description: string;
  label?: string;
}
export class PermissionRegistry {
  private static permissions: Map<string, Permission> = new Map();
  static register(permission: Permission) {
    this.permissions.set(permission.key, permission);
}
  // Helper to register field-conditional permissions
  static registerFieldConditional(
    entity: string,
    action: string,
    field: string,
    value: string | boolean | number,
    scope?: 'own' | 'all',
    options?: {
      label?: string;
      description?: string;
}
  ) {
    const keyParts = [entity, action, field, String(value)];
    if (scope) keyParts.push(scope);
    const key = keyParts.join(':');
    const permission: Permission = {
      key,
    entity,
    action,
    field,
    value,
    scope,
    label: options?.label || `${action} ${entity} where ${field}=${value}${scope ? ` (${scope})` : ''}`,
    description: options?.description || `Permission to ${action} ${entity} records where ${field} equals ${value}${scope ? ` with ${scope} scope` : ''}`
};
    this.register(permission);
}
  /** Case-insensitive, for the same reason `exists()` is — see the note there. */
  static get(key: string): Permission | undefined {
    return this.permissions.get(key) ?? this.permissions.get(String(key ?? '').toLowerCase());
}
  static getAll(): Permission[] {
    return Array.from(this.permissions.values());
}
  static getByEntity(entity: string): Permission[] {
    return Array.from(this.permissions.values()).filter(p => p.entity === entity);
}
  /**
   * Case-insensitive, for the same reason `matches()` is.
   *
   * `matches()` folds case deliberately: services check a lowercased entity name
   * (`dnsprovider:view:all`) while a roles blueprint grants the entity's DECLARED name
   * (`dnsProvider:view:all`), and comparing them case-sensitively granted a permission
   * that conferred nothing — 18 of them across three roles in one app, all on multi-word
   * entities, which is why single-word entities masked it for so long.
   *
   * This function never got that fix, so the same key was simultaneously HELD and
   * unsaveable: `RoleService` validates with `exists()` and throws `Invalid permissions:
   * …`, so a role the blueprint itself declared could not be created or added to through
   * the service. Measured across the corpus: 24 of marksman's grants and 3 of rizomist's
   * failed here and nowhere else.
   *
   * Registered keys are emitted lowercase, so the second lookup is what does the work; the
   * first is kept so a key registered with any case by an app's own `register()` call
   * still resolves exactly.
   */
  static exists(key: string): boolean {
    const k = String(key ?? '');
    if (this.permissions.has(k) || this.permissions.has(k.toLowerCase())) return true;
    // ── Wildcards, delegated to matches() rather than reimplemented ──
    //
    // A wildcard grant is never a registered key, because the registry lists the QUESTIONS
    // the generated services ask and no service asks `note:*:own`. But `matches()` honours
    // it: asked `note:view:own`, it builds `note:*:own` among the candidates and finds it
    // held. So `note:*:own` conferred every own-scoped action on notes while `exists()`
    // called it invalid — and `RoleService` validates with `exists()`, so a grant the
    // enforcement layer honours could not be SAVED through the service. 59 permissions in
    // the corpus are in that state, and the blueprint skill's own example (`order:*:own`)
    // is one of them.
    //
    // Same class as the case bug fixed above: two sibling functions disagreeing about what
    // a permission key means. Fixed the same way it should have been the first time — by
    // asking the other function instead of restating its rules. `exists(k)` is now exactly
    // "could holding k answer any question this app asks", which is the question callers
    // mean, and it cannot drift from `matches()` because it IS `matches()`.
    //
    // Deliberately not a syntactic check. `note:*:scoped` is wildcard-shaped and still
    // answers nothing — no registered key carries a `scoped` suffix — so it stays invalid,
    // as does a wildcard on an entity this app does not have. Refusing those is the only
    // signal at the point of use; `validate` and `doctor` report them earlier.
    if (!k.includes('*')) return false;
    for (const registered of this.permissions.keys()) {
      if (this.matches(registered, [k])) return true;
}
    return false;
}
  static getKeys(): string[] {
    return Array.from(this.permissions.keys());
}
  // Get permissions by entity with metadata
  static getPermissionsByEntity(): Record<string, Permission[]> {
    const result: Record<string, Permission[]> = {};
    for (const permission of this.permissions.values()) {
      if (!result[permission.entity]) {
        result[permission.entity] = [];
}
      result[permission.entity].push(permission);
}
    return result;
}
  // Parse permission key into components
  static parsePermissionKey(key: string): {
    entity: string;
    action: string;
    field?: string;
    value?: string;
    scope?: string;
} | null {
    const parts = key.split(':');
    if (parts.length < 2 || parts.length > 5) {
      return null;
}
    // Basic format: entity:action[:scope]
    // Extended format: entity:action:field:value[:scope]
    if (parts.length === 2) {
      const [entity, action] = parts;
      return { entity, action };
}
    if (parts.length === 3) {
      const [entity, action, scope] = parts;
      return { entity, action, scope };
}
    if (parts.length === 4) {
      const [entity, action, field, value] = parts;
      return { entity, action, field, value };
}
    if (parts.length === 5) {
      const [entity, action, field, value, scope] = parts;
      return { entity, action, field, value, scope };
}
    return null;
}
  // Validate permission format
  static validatePermissionKey(key: string): { valid: boolean; error?: string } {
    const parsed = this.parsePermissionKey(key);
    if (!parsed) {
      return {
        valid: false,
    error: 'Permission must have format "entity:action[:scope]" or "entity:action:field:value[:scope]"'
};
}
    const { entity, action, scope } = parsed;
    if (!entity || !action) {
      return { valid: false, error: 'Entity and action are required' };
}
    if (scope && !['own', 'all'].includes(scope) && scope !== '*') {
      return { valid: false, error: 'Scope must be "own", "all", or "*"' };
}
    return { valid: true };
}
  // Wildcard matching for permissions like 'entity:*' or 'system:admin'
  static matches(requiredPermission: string, userPermissions: string[]): boolean {
    // Ensure userPermissions is an array
    if (!Array.isArray(userPermissions)) {
      return false;
}
    // CASE-INSENSITIVE, because the two sides of every comparison are generated from one
    // blueprint using different conventions and nothing reconciled them.
    //
    // Services check a LOWERCASED entity name — dnsprovider.service.ts holds
    // `entityName = 'dnsprovider'` and asks for `dnsprovider:view:all`. The roles
    // blueprint grants the entity's DECLARED name, `dnsProvider:*:all`. Matching ended in
    // Array.includes(), which is case-sensitive, so the permission was granted, the
    // seeder accepted it, the role read as capable, and it conferred nothing.
    //
    // Single-word entities are unaffected, which is why it survived: host, certificate
    // and domain all work, and only multi-word entities silently fail. In certhub that
    // was 18 permissions across ORG_ADMIN, OPERATOR and VIEWER — none of whom could touch
    // a dnsProvider, renewalPolicy, endpointCheck, notificationChannel or alertRule.
    // ADMIN worked throughout via its system:admin bypass, which is the account most
    // likely to be doing the testing.
    //
    // Normalising HERE rather than fixing the roles scaffold is deliberate: it repairs
    // every deployed app without regenerating or reseeding, and closes the whole class
    // rather than one instance. Permission keys are not case-significant by design, so
    // there is nothing to lose by folding them.
    const required = requiredPermission.toLowerCase();
    const held = userPermissions.map((p) => String(p ?? '').toLowerCase());
    // Direct match
    if (held.includes(required)) return true;
    // Parse the required permission
    const parsed = this.parsePermissionKey(required);
    if (!parsed) return false;
    const { entity, action, field, value, scope } = parsed;
    // Check wildcards - build from most specific to most general
    const wildcardPerms: string[] = [];
    if (field && value && scope) {
      // entity:action:field:value:scope -> entity:action:field:*:scope
      wildcardPerms.push(`${entity}:${action}:${field}:*:${scope}`);
      // entity:action:field:value:scope -> entity:action:*:*:scope
      wildcardPerms.push(`${entity}:${action}:*:*:${scope}`);
}
    if (field && value) {
      // entity:action:field:value -> entity:action:field:*
      wildcardPerms.push(`${entity}:${action}:${field}:*`);
      // entity:action:field:value -> entity:action:*:*
      wildcardPerms.push(`${entity}:${action}:*:*`);
}
    if (scope) {
      // entity:action:scope -> entity:action:*
      wildcardPerms.push(`${entity}:${action}:*`);
      // entity:action:scope -> entity:*:scope
      //
      // "every action on this entity, at this scope". The obvious generalisation of
      // entity:action:scope, and what the blueprint skill's own example writes
      // (`order:*:own`) — but it was missing here, so it matched nothing. A role could
      // list host:*:all and hold no access to hosts at all, while the seeder warned about
      // the permission and wrote it anyway. certhub's ORG_ADMIN had 14 such entries and
      // OPERATOR 6; both read as broadly capable and were not.
      //
      // Deliberately narrower than entity:* — it keeps the scope, so host:*:own does not
      // become host:*:all.
      wildcardPerms.push(`${entity}:*:${scope}`);
}
    // Standard wildcards
    wildcardPerms.push(`${entity}:*`);           // All permissions for entity
    wildcardPerms.push('system:admin');          // System admin (everything)
    return wildcardPerms.some((wildcard) => held.includes(wildcard));
}
  // Context-aware matching for permissions with field-value conditions
  static matchesWithContext(
    requiredPermission: string,
    userPermissions: string[],
    recordContext?: Record<string, any>
  ): boolean {
    // First try standard matching
    if (this.matches(requiredPermission, userPermissions)) {
      return true;
}
    // If no record context, can't do field-based matching
    if (!recordContext) {
      return false;
}
    // Check if user has field-specific permissions that match the record
    //
    // Folded for the same reason as matches() above: this loop compares entity and action
    // directly, so without it the field-conditional path stays case-sensitive even once
    // the wildcard path is fixed.
    const parsed = this.parsePermissionKey(requiredPermission.toLowerCase());
    if (!parsed) return false;
    const { entity, action, scope } = parsed;
    // Look for field-specific permissions in user's permissions
    for (const rawUserPerm of userPermissions) {
      const userPerm = String(rawUserPerm ?? '').toLowerCase();
      const userParsed = this.parsePermissionKey(userPerm);
      if (!userParsed || userParsed.entity !== entity || userParsed.action !== action) {
        continue;
}
      // Check if this permission has field conditions
      if (userParsed.field && userParsed.value !== undefined) {
        const recordValue = recordContext[userParsed.field];
        // Convert values to strings for comparison
        const permissionValue = String(userParsed.value);
        const contextValue = String(recordValue);
        // Check if field value matches and scope is compatible
        if (permissionValue === contextValue) {
          // Check scope compatibility
          if (!scope || !userParsed.scope || scope === userParsed.scope) {
            return true;
}
}
}
}
    return false;
}
}
// System permissions
PermissionRegistry.register({
  key: 'system:admin',
    entity: 'system',
    action: 'admin',
    label: 'System Administrator',
    description: 'Full system administration access - grants all permissions'
});
PermissionRegistry.register({
  key: 'system:role:manage',
    entity: 'system',
    action: 'role:manage',
    label: 'Role Management',
    description: 'Create, edit, and delete custom roles'
});
PermissionRegistry.register({
  key: 'api:access',
    entity: 'api',
    action: 'access',
    label: 'API Access',
    description: 'Basic API access for programmatic clients'
});
// Auto-register entity permissions for each entity
// User permissions
PermissionRegistry.register({
  key: "user:edit:all",
    entity: "user",
    action: "edit",
    label: "Edit All users",
    description: "Edit any user record"
});
PermissionRegistry.register({
  key: "user:edit:own",
    entity: "user",
    action: "edit",
    label: "Edit Own users",
    description: "Edit only user records owned by the authenticated user"
});
PermissionRegistry.register({
  key: "user:view:all",
    entity: "user",
    action: "view",
    label: "View All users",
    description: "View all user records regardless of ownership"
});
PermissionRegistry.register({
  key: "user:*",
    entity: "user",
    action: '*',
    label: "Full users Access",
    description: "All user permissions"
});
// PasswordResetToken permissions
PermissionRegistry.register({
  key: "passwordresettoken:create",
    entity: "passwordresettoken",
    action: "create",
    label: "Create passwordResetTokens",
    description: "Create new passwordresettoken records"
});
PermissionRegistry.register({
  key: "passwordresettoken:edit:all",
    entity: "passwordresettoken",
    action: "edit",
    label: "Edit All passwordResetTokens",
    description: "Edit any passwordresettoken record"
});
PermissionRegistry.register({
  key: "passwordresettoken:view:all",
    entity: "passwordresettoken",
    action: "view",
    label: "View All passwordResetTokens",
    description: "View all passwordresettoken records regardless of ownership"
});
PermissionRegistry.register({
  key: "passwordresettoken:*",
    entity: "passwordresettoken",
    action: '*',
    label: "Full passwordResetTokens Access",
    description: "All passwordresettoken permissions"
});
// Invitation permissions
PermissionRegistry.register({
  key: "invitation:create",
    entity: "invitation",
    action: "create",
    label: "Create invitations",
    description: "Create new invitation records"
});
PermissionRegistry.register({
  key: "invitation:edit:all",
    entity: "invitation",
    action: "edit",
    label: "Edit All invitations",
    description: "Edit any invitation record"
});
PermissionRegistry.register({
  key: "invitation:view:all",
    entity: "invitation",
    action: "view",
    label: "View All invitations",
    description: "View all invitation records regardless of ownership"
});
PermissionRegistry.register({
  key: "invitation:*",
    entity: "invitation",
    action: '*',
    label: "Full invitations Access",
    description: "All invitation permissions"
});
// LogMessage permissions
PermissionRegistry.register({
  key: "logmessage:create",
    entity: "logmessage",
    action: "create",
    label: "Create logMessages",
    description: "Create new logmessage records"
});
PermissionRegistry.register({
  key: "logmessage:edit:all",
    entity: "logmessage",
    action: "edit",
    label: "Edit All logMessages",
    description: "Edit any logmessage record"
});
PermissionRegistry.register({
  key: "logmessage:view:all",
    entity: "logmessage",
    action: "view",
    label: "View All logMessages",
    description: "View all logmessage records regardless of ownership"
});
PermissionRegistry.register({
  key: "logmessage:*",
    entity: "logmessage",
    action: '*',
    label: "Full logMessages Access",
    description: "All logmessage permissions"
});
// ScheduledJob permissions
PermissionRegistry.register({
  key: "scheduledjob:create",
    entity: "scheduledjob",
    action: "create",
    label: "Create scheduledJobs",
    description: "Create new scheduledjob records"
});
PermissionRegistry.register({
  key: "scheduledjob:edit:all",
    entity: "scheduledjob",
    action: "edit",
    label: "Edit All scheduledJobs",
    description: "Edit any scheduledjob record"
});
PermissionRegistry.register({
  key: "scheduledjob:view:all",
    entity: "scheduledjob",
    action: "view",
    label: "View All scheduledJobs",
    description: "View all scheduledjob records regardless of ownership"
});
PermissionRegistry.register({
  key: "scheduledjob:*",
    entity: "scheduledjob",
    action: '*',
    label: "Full scheduledJobs Access",
    description: "All scheduledjob permissions"
});
// JobExecution permissions
PermissionRegistry.register({
  key: "jobexecution:create",
    entity: "jobexecution",
    action: "create",
    label: "Create jobExecutions",
    description: "Create new jobexecution records"
});
PermissionRegistry.register({
  key: "jobexecution:edit:all",
    entity: "jobexecution",
    action: "edit",
    label: "Edit All jobExecutions",
    description: "Edit any jobexecution record"
});
PermissionRegistry.register({
  key: "jobexecution:view:all",
    entity: "jobexecution",
    action: "view",
    label: "View All jobExecutions",
    description: "View all jobexecution records regardless of ownership"
});
PermissionRegistry.register({
  key: "jobexecution:*",
    entity: "jobexecution",
    action: '*',
    label: "Full jobExecutions Access",
    description: "All jobexecution permissions"
});
// JobSnapshot permissions
PermissionRegistry.register({
  key: "jobsnapshot:create",
    entity: "jobsnapshot",
    action: "create",
    label: "Create jobSnapshots",
    description: "Create new jobsnapshot records"
});
PermissionRegistry.register({
  key: "jobsnapshot:edit:all",
    entity: "jobsnapshot",
    action: "edit",
    label: "Edit All jobSnapshots",
    description: "Edit any jobsnapshot record"
});
PermissionRegistry.register({
  key: "jobsnapshot:view:all",
    entity: "jobsnapshot",
    action: "view",
    label: "View All jobSnapshots",
    description: "View all jobsnapshot records regardless of ownership"
});
PermissionRegistry.register({
  key: "jobsnapshot:*",
    entity: "jobsnapshot",
    action: '*',
    label: "Full jobSnapshots Access",
    description: "All jobsnapshot permissions"
});
// IdempotencyKey permissions
PermissionRegistry.register({
  key: "idempotencykey:create",
    entity: "idempotencykey",
    action: "create",
    label: "Create idempotencyKeys",
    description: "Create new idempotencykey records"
});
PermissionRegistry.register({
  key: "idempotencykey:edit:all",
    entity: "idempotencykey",
    action: "edit",
    label: "Edit All idempotencyKeys",
    description: "Edit any idempotencykey record"
});
PermissionRegistry.register({
  key: "idempotencykey:view:all",
    entity: "idempotencykey",
    action: "view",
    label: "View All idempotencyKeys",
    description: "View all idempotencykey records regardless of ownership"
});
PermissionRegistry.register({
  key: "idempotencykey:*",
    entity: "idempotencykey",
    action: '*',
    label: "Full idempotencyKeys Access",
    description: "All idempotencykey permissions"
});
// Org permissions
PermissionRegistry.register({
  key: "org:create",
    entity: "org",
    action: "create",
    label: "Create orgs",
    description: "Create new org records"
});
PermissionRegistry.register({
  key: "org:edit:all",
    entity: "org",
    action: "edit",
    label: "Edit All orgs",
    description: "Edit any org record"
});
PermissionRegistry.register({
  key: "org:view:all",
    entity: "org",
    action: "view",
    label: "View All orgs",
    description: "View all org records regardless of ownership"
});
PermissionRegistry.register({
  key: "org:*",
    entity: "org",
    action: '*',
    label: "Full orgs Access",
    description: "All org permissions"
});
// Project permissions
PermissionRegistry.register({
  key: "project:create",
    entity: "project",
    action: "create",
    label: "Create projects",
    description: "Create new project records"
});
PermissionRegistry.register({
  key: "project:edit:all",
    entity: "project",
    action: "edit",
    label: "Edit All projects",
    description: "Edit any project record"
});
PermissionRegistry.register({
  key: "project:view:all",
    entity: "project",
    action: "view",
    label: "View All projects",
    description: "View all project records regardless of ownership"
});
PermissionRegistry.register({
  key: "project:*",
    entity: "project",
    action: '*',
    label: "Full projects Access",
    description: "All project permissions"
});
// Backend permissions
PermissionRegistry.register({
  key: "backend:create",
    entity: "backend",
    action: "create",
    label: "Create backends",
    description: "Create new backend records"
});
PermissionRegistry.register({
  key: "backend:edit:all",
    entity: "backend",
    action: "edit",
    label: "Edit All backends",
    description: "Edit any backend record"
});
PermissionRegistry.register({
  key: "backend:view:all",
    entity: "backend",
    action: "view",
    label: "View All backends",
    description: "View all backend records regardless of ownership"
});
PermissionRegistry.register({
  key: "backend:*",
    entity: "backend",
    action: '*',
    label: "Full backends Access",
    description: "All backend permissions"
});
// Channel permissions
PermissionRegistry.register({
  key: "channel:create",
    entity: "channel",
    action: "create",
    label: "Create channels",
    description: "Create new channel records"
});
PermissionRegistry.register({
  key: "channel:edit:all",
    entity: "channel",
    action: "edit",
    label: "Edit All channels",
    description: "Edit any channel record"
});
PermissionRegistry.register({
  key: "channel:view:all",
    entity: "channel",
    action: "view",
    label: "View All channels",
    description: "View all channel records regardless of ownership"
});
PermissionRegistry.register({
  key: "channel:*",
    entity: "channel",
    action: '*',
    label: "Full channels Access",
    description: "All channel permissions"
});
// ClientKey permissions
PermissionRegistry.register({
  key: "clientkey:create",
    entity: "clientkey",
    action: "create",
    label: "Create client-keys",
    description: "Create new clientkey records"
});
PermissionRegistry.register({
  key: "clientkey:edit:all",
    entity: "clientkey",
    action: "edit",
    label: "Edit All client-keys",
    description: "Edit any clientkey record"
});
PermissionRegistry.register({
  key: "clientkey:view:all",
    entity: "clientkey",
    action: "view",
    label: "View All client-keys",
    description: "View all clientkey records regardless of ownership"
});
PermissionRegistry.register({
  key: "clientkey:*",
    entity: "clientkey",
    action: '*',
    label: "Full client-keys Access",
    description: "All clientkey permissions"
});
// RoutingRule permissions
PermissionRegistry.register({
  key: "routingrule:create",
    entity: "routingrule",
    action: "create",
    label: "Create routing-rules",
    description: "Create new routingrule records"
});
PermissionRegistry.register({
  key: "routingrule:edit:all",
    entity: "routingrule",
    action: "edit",
    label: "Edit All routing-rules",
    description: "Edit any routingrule record"
});
PermissionRegistry.register({
  key: "routingrule:view:all",
    entity: "routingrule",
    action: "view",
    label: "View All routing-rules",
    description: "View all routingrule records regardless of ownership"
});
PermissionRegistry.register({
  key: "routingrule:*",
    entity: "routingrule",
    action: '*',
    label: "Full routing-rules Access",
    description: "All routingrule permissions"
});
// Delivery permissions
PermissionRegistry.register({
  key: "delivery:create",
    entity: "delivery",
    action: "create",
    label: "Create deliveries",
    description: "Create new delivery records"
});
PermissionRegistry.register({
  key: "delivery:edit:all",
    entity: "delivery",
    action: "edit",
    label: "Edit All deliveries",
    description: "Edit any delivery record"
});
PermissionRegistry.register({
  key: "delivery:view:all",
    entity: "delivery",
    action: "view",
    label: "View All deliveries",
    description: "View all delivery records regardless of ownership"
});
PermissionRegistry.register({
  key: "delivery:*",
    entity: "delivery",
    action: '*',
    label: "Full deliveries Access",
    description: "All delivery permissions"
});
// PendingReport permissions
PermissionRegistry.register({
  key: "pendingreport:create",
    entity: "pendingreport",
    action: "create",
    label: "Create pending-reports",
    description: "Create new pendingreport records"
});
PermissionRegistry.register({
  key: "pendingreport:edit:all",
    entity: "pendingreport",
    action: "edit",
    label: "Edit All pending-reports",
    description: "Edit any pendingreport record"
});
PermissionRegistry.register({
  key: "pendingreport:view:all",
    entity: "pendingreport",
    action: "view",
    label: "View All pending-reports",
    description: "View all pendingreport records regardless of ownership"
});
PermissionRegistry.register({
  key: "pendingreport:*",
    entity: "pendingreport",
    action: '*',
    label: "Full pending-reports Access",
    description: "All pendingreport permissions"
});
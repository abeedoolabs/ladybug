/**
 * Admin Panel Configuration
 *
 * Customize the admin panel without editing generated code. Safe to edit: once you
 * change this file, regeneration keeps your version and says so. Until then it tracks
 * the generator's defaults, so a new entity or a new option arrives on its own.
 *
 * `radish verify` lists what you have customised. `--force` takes the generated
 * version back.
 */

import type {
  AdminNavItem, AdminEntityCard, AdminPanelCard, AdminPanelSection, AdminUtilityPanel
} from './admin-config.types';

export type { AdminNavItem, AdminEntityCard, AdminPanelCard, AdminPanelSection, AdminUtilityPanel };

/**
 * Extra blocks on /admin/settings, rendered after the generated ones.
 *
 * Group related configuration into sections the way the rest of the panel does, rather
 * than adding another top-level sidebar entry for every knob.
 *
 *   export const settingsSections: AdminPanelSection[] = [
 *     {
 *       title: 'Authentication & Security',
 *       cards: [
 *         { id: 'ldap', title: 'LDAP / Active Directory', icon: 'shield',
 *           description: 'Single sign-on and user provisioning',
 *           href: '/admin/settings/ldap', status: 'Available' },
 *         { id: 'policies', title: 'Security Policies', icon: 'lock',
 *           description: 'Password rules, session timeouts, CORS',
 *           status: 'Coming soon', disabled: true }
 *       ]
 *     }
 *   ];
 */
export const settingsSections: AdminPanelSection[] = [];

/**
 * Cards on /admin/integrations — third-party systems this app talks to.
 *
 * The page is generated and empty until you add cards, which is deliberate: what counts
 * as an integration is an application fact, not something a blueprint can express.
 *
 *   export const integrationCards: AdminPanelCard[] = [
 *     { id: 'bigcommerce', title: 'BigCommerce', icon: 'shopping-cart',
 *       description: 'Catalog and order sync', href: '/admin/integrations/bigcommerce',
 *       status: 'Connected' }
 *   ];
 */
export const integrationCards: AdminPanelCard[] = [];

/**
 * Tools on /admin/utilities — data migration, maintenance, one-off operations.
 *
 * Every mature app grows this section; the page is generated so you only supply the
 * registry. Each entry links to a route that does the work, so the operation gets its own
 * confirmation and its own result rather than firing from a button on a list.
 *
 *   export const utilityPanels: AdminUtilityPanel[] = [
 *     {
 *       id: 'encrypt-credentials',
 *       title: 'Encrypt Credentials at Rest',
 *       icon: 'lock',
 *       description:
 *         'Re-saves secret fields through the field-crypto layer so the REST API ' +
 *         'returns [ENCRYPTED] while server-side get() still returns real values.',
 *       steps: [
 *         'Dry run and read the report',
 *         'Back up the database',
 *         'Run for real — safe to re-run'
 *       ],
 *       warning:
 *         'Requires RADISH_ENCRYPTION_KEY. If that key is lost these values are ' +
 *         'unrecoverable. Non-destructive: rows are copied, never deleted.',
 *       danger: true,
 *       href: '/admin/utilities/encrypt-credentials',
 *       action: 'Open tool'
 *     }
 *   ];
 */
export const utilityPanels: AdminUtilityPanel[] = [];

/**
 * Core sidebar entries to hide, by href.
 *
 * The generated panel shows Overview, Users, Roles, Settings, Content, Logs, Docs, Jobs
 * and Health. An app that does not use Content or Jobs should not display them.
 *
 *   export const hiddenNavItems: string[] = ['/admin/content', '/admin/jobs'];
 */
export const hiddenNavItems: string[] = [];

export const entityCards: AdminEntityCard[] = [
  { name: 'Org', plural: 'orgs', label: 'Organisation', description: 'A walled-off organisation. Everything below belongs to exactly one.' },
  { name: 'Project', plural: 'projects', label: 'Project', description: 'A product or app reporting into one tracker project' },
  { name: 'Backend', plural: 'backends', label: 'Backend', description: 'The issue tracker a project files into, with its credentials' },
  { name: 'ClientKey', plural: 'client-keys', label: 'Client key', description: 'A public key a client (web, app, agent, CLI) uses to file reports into a project. Only the SHA-256 is stored.' },
  { name: 'RoutingRule', plural: 'routing-rules', label: 'Routing rule', description: 'Ordered rule that adds labels, an assignee or a title prefix to matching reports' },
  { name: 'Delivery', plural: 'deliveries', label: 'Delivery', description: 'Metadata for one received report and what happened to it. Never holds description, screenshot or diagnostics.' },
  { name: 'PendingReport', plural: 'pending-reports', label: 'Pending report', description: 'Encrypted report content held only while the tracker is unreachable; deleted on success or expiry' },
];

/**
 * The section banner at the top of every admin page: { title, subtitle, badge }.
 *
 * Set it to `null` to drop the banner entirely.
 *
 *   export const adminHeader = {
 *     title: 'System Administration',
 *     subtitle: 'Manage and configure the ladybug platform',
 *     badge: 'Admin Panel'
 *   };
 */
export const adminHeader = {
  title: 'System Administration',
  subtitle: 'Manage and configure ladybug',
  badge: 'Admin Panel'
};

/**
 * Replace the admin header chrome with your own component.
 *
 * The generated default is a stub: a wordmark and a "Back to App" link. Most apps already
 * have a global top bar carrying search, notifications and the account menu, and losing it
 * when crossing into /admin is jarring — so point this at it and the panel adopts your
 * chrome. It is rendered with `data` and `variant="admin"`.
 *
 *   import TopBar from '$lib/components/app/TopBar.svelte';
 *   export const adminChrome = TopBar;
 *
 * This export exists because editing the layout directly does not survive: the layout is
 * regenerated on every run, so a hand-edited header has to be re-applied each time, and
 * apps understandably stop regenerating instead.
 */
export const adminChrome = null;

/**
 * App display name shown in the admin header.
 */
export const appName = 'ladybug';

/**
 * Where signing in lands. The portal, not `/`: `/` is the public page, and everyone who
 * signs in — org members and platform admins alike — works in the portal.
 */
export const postLoginRedirect = '/overview';

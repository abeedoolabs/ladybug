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

/// <reference path="./mailer-modules.d.ts" />
// The reference is required, not decorative: SvelteKit's generated tsconfig includes
// only src/, and .radish/ is reached through path aliases — which pull in files that
// are imported, but never a standalone ambient .d.ts. Without this the declaration
// exists and is simply never loaded.
/**
 * Mail delivery.
 *
 * This used to be an interface and a ConsoleMailer that printed to stdout, with a
 * `setMailer()` hook and nothing behind it. The result was that every app wanting mail
 * wrote the same transport again: CommerceHub has a 296-line nodemailer module in
 * `src/lib/server/email/`, reading `smtp.*` from its own Config rows, and its job
 * handlers send through that — none of it reachable by anything generated. Password
 * resets in a fresh app printed the reset link to the server log and called it sent.
 *
 * So SMTP is generated now, configured the same way LDAP is: a single JSON Setting,
 * editable from /admin/settings, with environment variables as the fallback for
 * first boot and CI.
 *
 *   Setting `email`:
 *     { "enabled": true, "host": "...", "port": 587, "secure": false,
 *       "user": "...", "password": "...", "fromEmail": "...", "fromName": "..." }
 *
 *   Env fallback: SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASSWORD,
 *                 SMTP_FROM_EMAIL, SMTP_FROM_NAME
 *
 * nodemailer is an OPTIONAL dependency — see mailer-modules.d.ts. An app that never
 * sends mail should not carry a transport, and one that does installs it deliberately:
 *
 *   npm install nodemailer
 *
 * Local development needs no account: maildev listens on localhost:1025 and shows
 * everything in a web UI, so `host: "localhost", port: 1025, secure: false` with no
 * credentials is a complete working setup.
 *
 * This module is the TRANSPORT and nothing else — hosts, credentials, and whether it
 * transmits. What a particular message says, and how its outcome is reported to the person
 * who triggered it, belongs beside it rather than in it: see `core/invitations/index.ts`,
 * which owns the accept link, the invitation mail and the sent/logged/failed answer that
 * both invite surfaces share. A second feature that sends mail wants the same shape.
 */
export interface Mailer {
  send(to: string, subject: string, html: string): Promise<void>;
  /**
   * Does this transport actually transmit?
   *
   * `false` ONLY for a mailer that resolves without sending anything — today that is
   * `ConsoleMailer`, which prints to stdout. Absent or `true` means mail goes out.
   *
   * It exists because `send(): Promise<void>` carries no delivery information, and a
   * resolved promise is not a sent message. The admin invite form set `emailed = true`
   * whenever `send()` resolved and told the operator "the invitation email was sent" for
   * a message that reached the server log — while its own comment said it never claims to
   * have sent mail it did not send, and even named ConsoleMailer as the reason. The
   * comment was right about the hazard and the code did not check for it.
   *
   * OPTIONAL, and the default is "it delivers", both deliberately. An app that installed
   * its own transport through `setMailer()` — SendGrid, SES, Postmark — satisfies this
   * interface unchanged and is treated as delivering, which is correct: nobody installs a
   * mailer in order not to send mail. Making it required would have broken every one of
   * those implementations to fix a bug in ours.
   */
  readonly delivers?: boolean;
}
export interface SmtpConfig {
  enabled?: boolean;
  host: string;
  port: number;
  secure?: boolean;
  user?: string;
  password?: string;
  fromEmail?: string;
  fromName?: string;
}
/**
 * Development fallback — prints to stdout.
 *
 * Kept, but no longer silent about what it is. A line saying mail was NOT sent is the
 * difference between a developer who knows to configure SMTP and one who believes a
 * password reset went out.
 */
export class ConsoleMailer implements Mailer {
  /** Nothing is transmitted, so no caller may report a send. See `Mailer.delivers`. */
  readonly delivers = false;
  async send(to: string, subject: string, html: string): Promise<void> {
    console.warn(
      `[mailer] NOT SENT — no SMTP configured. Set the "email" Setting in /admin/settings ` +
        `or SMTP_HOST. Intended recipient: ${to}`
    );
    console.log(`[mailer] To: ${to}`);
    console.log(`[mailer] Subject: ${subject}`);
    console.log(`[mailer] Body: ${html}`);
}
}
async function loadNodemailer(): Promise<any> {
  try {
    const mod: any = await import('nodemailer');
    return mod?.default ?? mod;
} catch (err: any) {
    if (err?.code === 'ERR_MODULE_NOT_FOUND' || /Cannot find (package|module)/.test(err?.message ?? '')) {
      throw new Error(
        'SMTP is configured but the optional package "nodemailer" is not installed. ' +
          'Install it in the datalayer package: npm install nodemailer'
      );
}
    throw err;
}
}
/** Sends through SMTP. Built from resolved config, never from a request. */
export class SmtpMailer implements Mailer {
  /**
   * Stated rather than left to the default, because this is the class whose answer the
   * default is modelled on, and an explicit `true` here is what makes the `false` above
   * read as the exception it is.
   */
  readonly delivers = true;
  private transporter: any = null;
  constructor(private config: SmtpConfig) {}
  private async getTransport(): Promise<any> {
    if (this.transporter) return this.transporter;
    const nodemailer = await loadNodemailer();
    this.transporter = nodemailer.createTransport({
      host: this.config.host,
    port: this.config.port,
    secure: this.config.secure ?? this.config.port === 465,
      // Omit auth entirely when there are no credentials. maildev and most local relays
      // reject a login attempt outright, so sending `auth: { user: undefined }` turns a
      // working setup into an auth error.
      ...(this.config.user ? { auth: { user: this.config.user, pass: this.config.password } } : {})
});
    return this.transporter;
}
  async send(to: string, subject: string, html: string): Promise<void> {
    const transport = await this.getTransport();
    const from = this.config.fromName
      ? `"${this.config.fromName}" <${this.config.fromEmail || this.config.user}>`
      : this.config.fromEmail || this.config.user;
    await transport.sendMail({ from, to, subject, html });
}
}
/** Read SMTP config: the `email` Setting first, then environment. */
export async function resolveSmtpConfig(): Promise<SmtpConfig | null> {
  let stored: any = null;
  try {
    const [{ SettingService }, { systemAuth }] = await Promise.all([
      import('../../services/setting.service'),
    import('../auth/service-auth')
    ]);
    // systemAuth because this runs for anonymous flows — a password reset is requested
    // by someone who cannot sign in.
    const raw: any = await new SettingService(systemAuth()).get('email');
    stored = typeof raw === 'string' ? JSON.parse(raw) : (raw?.value ? JSON.parse(raw.value) : raw);
} catch {
    // No setting, unreadable, or malformed JSON — fall through to the environment.
}
  const env = process.env;
  const cfg: SmtpConfig = {
    enabled: stored?.enabled ?? (env.SMTP_HOST ? true : false),
    host: stored?.host || env.SMTP_HOST || '',
    port: Number(stored?.port ?? env.SMTP_PORT ?? 587),
    secure: stored?.secure ?? env.SMTP_SECURE === 'true',
    user: stored?.user || env.SMTP_USER || '',
    password: stored?.password || env.SMTP_PASSWORD || '',
    fromEmail: stored?.fromEmail || env.SMTP_FROM_EMAIL || env.SMTP_USER || '',
    fromName: stored?.fromName || env.SMTP_FROM_NAME || ''
};
  if (!cfg.enabled || !cfg.host) return null;
  return cfg;
}
let _mailer: Mailer | null = null;
/** Replace the resolved mailer with your own provider (SendGrid, SES, Postmark…). */
export function setMailer(mailer: Mailer): void {
  _mailer = mailer;
}
/**
 * The active mailer.
 *
 * Async because the configuration lives in the database, so that changing SMTP in
 * /admin/settings takes effect without a redeploy. An explicit setMailer() always wins.
 */
export async function getMailerAsync(): Promise<Mailer> {
  if (_mailer) return _mailer;
  const cfg = await resolveSmtpConfig();
  return cfg ? new SmtpMailer(cfg) : new ConsoleMailer();
}
/**
 * Synchronous accessor, kept for callers that cannot await.
 *
 * Returns whatever setMailer() installed, or the ConsoleMailer — it cannot read the
 * Setting without awaiting. Prefer getMailerAsync(); this exists so older call sites
 * keep compiling.
 */
export function getMailer(): Mailer {
  return _mailer ?? new ConsoleMailer();
}
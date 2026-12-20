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
 * Delivering an invitation — the one step every invite surface shares.
 *
 * An app grows a second invite page the moment it has tenants: the admin panel's
 * `/admin/users`, where an ADMIN may name any organisation, and the app's own
 * organisation-admin page, where an ORG_ADMIN may only use their active one. Who may call
 * them and where the tenant comes from is the whole reason those pages exist separately,
 * and neither difference touches what happens AFTER the invitation record exists: build
 * the accept link, try to email it, and report the outcome without ever losing the link.
 * That tail is what lives here.
 *
 * Found by an app that had written this function for its own page and left the admin
 * panel's copy — which it cannot edit, because `src/routes/(admin)/` is regenerated — as
 * the second implementation.
 *
 * ## Why not inside `AuthService.createInvitation`
 *
 * That is the obvious place, and `forgotPassword` does compose and send its own mail in
 * the service, so the asymmetry is worth explaining:
 *
 *   - **The link needs the request.** A reset uses `absoluteUrl()`, which reads the
 *     environment and throws rather than trusting the request, because an unauthenticated
 *     stranger's `Host` header must never choose where a reset link points. An invitation
 *     uses `linkOrigin(url.origin)`, which falls back to the request — safe precisely
 *     because reaching it means being the authenticated inviter. A service-level send
 *     would either take an origin, putting the HTTP layer inside the service, or use
 *     `absoluteUrl()` and throw in development where `ORIGIN` is unset.
 *   - **The token is the product.** Both pages show the link whatever delivery did. A
 *     `createInvitation` that sent the mail and swallowed the token would remove the one
 *     affordance that makes a failed send survivable.
 *
 * ## Why not inside `core/mailer`
 *
 * The mailer is a transport. It knows about hosts, credentials and whether it transmits,
 * and nothing about tokens, accept links or what an invitation says — and it is worth
 * keeping it that way, because the next thing to send mail is not an invitation.
 */
import { linkOrigin } from '../util/public-url';
/**
 * What actually happened to the message.
 *
 * `logged` is its own outcome rather than a flavour of failure or of success, and that is
 * the point of the union. With no transport configured the mailer falls back to a
 * `ConsoleMailer` whose `send()` resolves normally, so a plain boolean reports "sent" for
 * a message that only reached stdout — which is exactly what the admin invite form did,
 * telling the operator "the invitation email was sent" about a line in the server log.
 */
export type InvitationDeliveryOutcome = 'sent' | 'logged' | 'failed';
export interface InvitationDelivery {
  /** The accept URL. Present whichever way delivery went. */
  link: string;
  outcome: InvitationDeliveryOutcome;
  /** Only set when `outcome` is `failed`. */
  emailError: string | null;
}
/**
 * The expiry as a calendar date, from the invitation record itself.
 *
 * The mail body used to read "This link expires in 14 days" as a literal, while
 * `createInvitation` takes `expiresInDays` and only DEFAULTS to 14 — so the first caller
 * to pass anything else mailed a sentence that was false, with nothing connecting the two
 * numbers. A date also does not go stale: "in 14 days" is wrong to anyone who opens the
 * message on Thursday.
 *
 * Returns '' for an unparseable value, and the sentence is then omitted rather than
 * reading "Invalid Date".
 */
function expiryDate(expiresAt: string | Date): string {
  const d = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
}
/**
 * Escape a value for HTML.
 *
 * Required rather than tidy: `orgName` and `inviterName` are a tenant's name and a
 * user's display name, both of which are typed by somebody. The old body interpolated
 * nothing but the link — whose token this module mints — so there was nothing to escape
 * and no habit of escaping. Adding the first attacker-influenced value to a mail body
 * without this is a stored-XSS hole aimed at whichever webmail renders it.
 */
function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
/**
 * "Dana invited you to join Acme on notehub." — from whichever parts the caller had.
 *
 * Written as a cascade rather than by gluing fragments together, because the fragments
 * need different joining words and an absent one must not leave "invited you to join on
 * notehub". Every branch is a sentence somebody could have written by hand.
 */
function invitationIntro(p: { siteName?: string; inviterName?: string; orgName?: string }): string {
  const who = p.inviterName ? esc(p.inviterName) : '';
  const org = p.orgName ? esc(p.orgName) : '';
  const site = p.siteName ? esc(p.siteName) : '';
  const target = org && site ? `${org} on ${site}` : org || site || '';
  if (who && target) return `${who} has invited you to join ${target}.`;
  if (who) return `${who} has invited you to join them.`;
  if (target) return `You have been invited to join ${target}.`;
  return 'You have been invited.';
}
/**
 * The subject line.
 *
 * Names the destination when one is known. A subject of "You have been invited" in a
 * crowded inbox says nothing about who is inviting or to what, which is both less useful
 * and more spam-like than naming the place.
 */
function invitationSubject(p: { siteName?: string; orgName?: string }): string {
  const target = p.orgName || p.siteName;
  return target ? `You have been invited to join ${target}` : 'You have been invited';
}
/**
 * The message body.
 *
 * Inline styles and no stylesheet, because mail clients discard `<style>` blocks and
 * Gmail rewrites what survives. Kept to colours, spacing and one button so that a client
 * stripping all of it still leaves a readable message in document order.
 *
 * Three things the one-line version left out, each of which cost somebody something:
 *
 *   - **The URL in text.** A link whose anchor text is "Accept your invitation" gives a
 *     recipient nothing to copy when their client refuses to open it, rewrites it through
 *     a scanner, or strips the anchor. It is also what lets them see where they are going
 *     before they click, which is the habit security training teaches.
 *   - **What the link does.** "Accept your invitation" does not say an account gets
 *     created, so the cautious recipient has no way to judge the click.
 *   - **An out.** Mail sent to the wrong address had no sentence telling the stranger who
 *     received it that ignoring it is safe and sufficient.
 */
function invitationBody(p: { link: string; intro: string; expires: string }): string {
  const href = esc(p.link);
  return (
    `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;` +
    `font-size:15px;line-height:1.55;color:#1f2328;max-width:560px;">` +
    `<p style="margin:0 0 16px;">${p.intro}</p>` +
    `<p style="margin:0 0 24px;">` +
    `<a href="${href}" style="display:inline-block;padding:11px 20px;background:#2563eb;color:#ffffff;` +
    `text-decoration:none;border-radius:6px;font-weight:600;">Accept your invitation</a></p>` +
    `<p style="margin:0 0 4px;font-size:13px;color:#57606a;">` +
    `Or paste this address into your browser:</p>` +
    `<p style="margin:0 0 24px;font-size:13px;word-break:break-all;">` +
    `<a href="${href}" style="color:#2563eb;">${href}</a></p>` +
    `<p style="margin:0 0 24px;">` +
    (p.expires ? `This link expires on ${esc(p.expires)}. ` : '') +
    `Following it is what creates your account — you will choose your own password.</p>` +
    `<hr style="border:none;border-top:1px solid #d8dee4;margin:0 0 16px;">` +
    `<p style="margin:0;font-size:13px;color:#57606a;">` +
    `If you were not expecting this invitation, you can ignore this message. ` +
    `No account is created until the link above is used.</p>` +
    `</div>`
  );
}
/**
 * Build the accept link and attempt delivery. Never throws.
 *
 * `requestOrigin` is REQUIRED and deliberately has no fallback to `absoluteUrl()`. Every
 * caller today is a form action with a request in hand, and an optional origin would move
 * the no-request case from "does not compile" to "throws at runtime in production, where
 * `ORIGIN` is the variable most likely to be missing".
 */
export async function deliverInvitation(input: {
  token: string;
  email: string;
  /** The invitation record's `expiresAt`, so the mail and the record agree. */
  expiresAt: string | Date;
  /** `url.origin` from the request. */
  requestOrigin: string;
  /**
   * What the invitee is being asked to join, for the subject and the opening line.
   *
   * All three are OPTIONAL and each is omitted cleanly when absent, because the two
   * invite surfaces know different things: the admin panel picks organisations from a
   * list and has their names, an organisation-admin page has exactly one and need not
   * look it up, and a seeder has neither. A required field here would be invented at
   * three call sites, and an invented one reads worse than a sentence that does not
   * mention it.
   */
  siteName?: string;
  /** The person doing the inviting — a display name, not an id. */
  inviterName?: string;
  /** The organisation they are being invited into. */
  orgName?: string;
}): Promise<InvitationDelivery> {
  // The declared ORIGIN when there is one, this request's origin otherwise. See the note
  // above, and the longer one in core/util/public-url.ts: the fallback is safe here and is
  // not safe for a reset link. What it buys is a working link in development, where ORIGIN
  // is unset and the dev server's port moves when another app holds 5173.
  const link = new URL(`/invite/${input.token}`, linkOrigin(input.requestOrigin)).toString();
  // Delivery is a separate, failable step that must never undo the invitation: an inviter
  // who sees "failed" and clicks again would otherwise hit "an account already exists" or
  // a replaced token, and be stuck with a half-made invite. So the outcome is reported and
  // the link comes back either way, for the inviter to send themselves.
  try {
    const { getMailerAsync } = await import('../mailer/index');
    const mailer = await getMailerAsync();
    // Asked of the TRANSPORT, not of the SMTP configuration, and the difference is a bug
    // waiting for the first app that calls `setMailer()`. SendGrid, SES and Postmark have
    // no SMTP settings at all, so `resolveSmtpConfig() !== null` reports every message
    // they deliver as "written to the server log" — the same lie as `emailed = true`, with
    // the sign flipped. `delivers` is absent on such a transport and absent means it
    // delivers, which is why this reads `=== false` and never `!== true`.
    const delivers = mailer.delivers !== false;
    const expires = expiryDate(input.expiresAt);
    await mailer.send(
      input.email,
    invitationSubject(input),
    invitationBody({ link, intro: invitationIntro(input), expires })
    );
    return { link, outcome: delivers ? 'sent' : 'logged', emailError: null };
} catch (err: any) {
    const emailError = err?.message || String(err);
    console.error(`[invite] created but email failed for ${input.email}:`, emailError);
    return { link, outcome: 'failed', emailError };
}
}
/** One sentence for the inviter, so each call site does not invent its own wording. */
export function invitationDeliveryMessage(email: string, d: InvitationDelivery): string {
  switch (d.outcome) {
    case 'sent':
      return `${email} invited, and the invitation email was sent.`;
    case 'logged':
      return `${email} invited. No mail was sent — no mail transport is active, so the message was written to the server log. Copy the link below and send it yourself.`;
    case 'failed':
      return `${email} invited, but the email could not be sent (${d.emailError}). Copy the link below and send it yourself.`;
}
}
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
 * HTML sanitisation.
 *
 * Any stored HTML rendered with `{@html ...}` is an XSS sink. No Radish app had a
 * sanitizer, so the exposure was fleet-wide wherever user-authored HTML reached a
 * template.
 *
 * Two layers, deliberately:
 *
 *   sanitizeHtml()  — on RENDER, at every `{@html}`. The original is preserved, so a
 *                     policy change takes effect immediately without re-scrubbing data.
 *                     Only as good as remembering to call it, which is why it is also
 *                     applied on write for CMS content.
 *
 *   sanitizeRich()  — on WRITE, for stored rich text. Stricter, and means a bad payload
 *                     never reaches the database at all.
 *
 * Neither replaces the other. Render-time protects content written before a policy
 * tightened, or inserted by a path that skipped the service; write-time means a stored
 * payload is not a live weapon if someone later renders it without thinking.
 */
import DOMPurify from 'isomorphic-dompurify';
/** Inline formatting only — safe for titles, labels, short descriptions. */
const INLINE = {
  ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'code', 'br', 'span'],
    ALLOWED_ATTR: []
};
/** Body content: formatting, lists, tables, links and images. */
const RICH = {
  ALLOWED_TAGS: [
    'p', 'br', 'hr', 'b', 'i', 'em', 'strong', 'u', 's', 'code', 'pre', 'blockquote',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'ul', 'ol', 'li', 'dl', 'dt', 'dd',
    'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
    'a', 'img', 'figure', 'figcaption', 'span', 'div'
  ],
    ALLOWED_ATTR: ['href', 'title', 'alt', 'src', 'width', 'height', 'colspan', 'rowspan', 'class'],
  // javascript: and data: URLs are the common bypass; allow only real schemes.
  ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|tel:|#|\/)/i,
    ADD_ATTR: ['target', 'rel']
};
/**
 * Sanitise HTML for rendering. Use at EVERY `{@html}` that shows stored content.
 *
 *   {@html sanitizeHtml(post.body)}
 */
export function sanitizeHtml(dirty: string | null | undefined): string {
  if (!dirty) return '';
  const clean = DOMPurify.sanitize(String(dirty), RICH);
  // Anything leaving for another origin gets noopener, or target="_blank" hands the
  // opener window to the linked page.
  return clean.replace(/<a\s([^>]*href="https?:\/\/[^"]*"[^>]*)>/gi, (m: string, attrs: string) =>
    /rel=/i.test(attrs) ? m : `<a ${attrs} rel="noopener noreferrer">`
  );
}
/** Sanitise inline-only HTML — titles, labels, anything that is not body copy. */
export function sanitizeInline(dirty: string | null | undefined): string {
  if (!dirty) return '';
  return DOMPurify.sanitize(String(dirty), INLINE);
}
/**
 * Sanitise rich text on the way IN, before it is stored.
 *
 * Applied by CMS services. Same policy as the render path, so a round trip is stable
 * and re-saving does not progressively strip content.
 */
export function sanitizeRich(dirty: string | null | undefined): string {
  return sanitizeHtml(dirty);
}
/** Strip every tag. For plain-text contexts — search excerpts, meta descriptions. */
export function stripHtml(dirty: string | null | undefined): string {
  if (!dirty) return '';
  return DOMPurify.sanitize(String(dirty), { ALLOWED_TAGS: [], ALLOWED_ATTR: [] });
}
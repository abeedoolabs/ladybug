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
 * Documentation loader.
 *
 * Generated into the datalayer rather than emitted as an admin page, so improvements
 * arrive with `create datalayer` — the safe, frequent regeneration — instead of
 * `create app`, which rewrites routes an app has customised.
 *
 * The route that uses this is seeded once and then owned by the app:
 *
 *   // +page.server.ts
 *   import { loadDocs } from '@core/docs/load';
 *   export const load = loadDocs;
 *
 * It must be a `[...slug]` route — `params.slug` is read below.
 */
import { error } from '@sveltejs/kit';
import fs from 'node:fs/promises';
import path from 'node:path';
// Two trees, deliberately separate. They answer different questions and change for
// different reasons: `app` is generated from this blueprint and moves when entities
// move; `radish` ships with the CLI and moves when the CLI does.
const ROOTS: Record<string, string> = {
  app: path.resolve(process.cwd(), '.radish/lib/datalayer/docs'),
    radish: path.resolve(process.cwd(), '.radish/docs')
};
/**
 * Display name for the app's own documentation group.
 *
 * Templated from the app name at generation time. "This app" is accurate but anonymous —
 * in a nav that also lists "Radish", naming the app is what tells you which half of the
 * tree you are in, and the breadcrumb inherits it too.
 *
 * Substituted from --app-name, which preserves the author's casing — "oneTOMY" is not
 * what any slug or package name says. Falls back to "This app" when no name was given.
 *
 * (The suggestion to read MANIFEST.json's `projectName` does not work: that key does not
 * exist. An earlier version of this file relied on it for prefix stripping and silently
 * never fired.)
 */
const APP_LABEL = 'This app';
const GROUP_LABELS: Record<string, { label: string; hint: string }> = {
  app: { label: APP_LABEL, hint: 'Generated from your blueprint' },
    radish: { label: 'Radish', hint: 'Platform documentation' }
};
// A directory becomes a collapsible section; this is only its icon.
//
// EVERY NAME HERE MUST EXIST IN @abeedoo/radish-components' Icon set. It renders from a
// fixed Record and an unrecognised name produces NOTHING — the component guards the whole
// <svg>, so there is no empty box either; no warning, no fallback,
// just a blank where the icon should be. The first version of this file used `layers`,
// `box`, `book-open` and `server`, none of which exist, and four sections rendered
// iconless while the rest looked fine.
const SECTION_ICONS: Record<string, string> = {
  blueprints: 'layout',
  'core-concepts': 'package',
    datalayer: 'database',
    guides: 'map',
    platform: 'globe',
    reference: 'terminal',
    tools: 'tool'
};
// Files sitting at the root of a tree are rendered as peers of the sections, so they are
// each their own entry and a single shared directory icon makes seven identical rows.
// Keyed on the generator's filenames; anything unrecognised falls back below.
const FILE_ICONS: Record<string, string> = {
  AI_CONTEXT: 'zap',
    API: 'terminal',
  'code-reference': 'code',
  'er-diagram': 'git-branch',
    index: 'home',
    openapi: 'share-2',
    overview: 'home',
    roles: 'shield',
    services: 'layout-dashboard',
    types: 'hash'
};
export type DocItem = { slug: string; title: string; order: number; icon: string };
export type DocSection = { key: string; label: string; icon: string; items: DocItem[] };
export type DocGroup = { key: string; label: string; hint: string; sections: DocSection[] };
/**
 * Split YAML frontmatter from the body.
 *
 * Most shipped platform docs carry Docusaurus frontmatter. Handed to a markdown renderer
 * it becomes a horizontal rule followed by `sidebar_label: '…' sidebar_position: 2` as
 * body text. Worth parsing rather than discarding: sidebar_label is a better nav title
 * than the first heading, and sidebar_position gives a real order.
 */
export function splitFrontmatter(src: string): { meta: Record<string, string>; body: string } {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, body: src };
  const meta: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_][\w-]*)\s*:\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].trim().replace(/^['"]|['"]$/g, '');
}
  return { meta, body: src.slice(m[0].length) };
}
function titleise(s: string): string {
  return s.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
async function walk(dir: string, base: string, out: string[] = []): Promise<string[]> {
  let items;
  try {
    items = await fs.readdir(dir, { withFileTypes: true });
} catch {
    return out;   // tree absent — the page says so rather than throwing
}
  for (const it of items.sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, it.name);
    if (it.isDirectory()) await walk(full, base, out);
    else if (it.name.endsWith('.md')) out.push(path.relative(base, full));
}
  return out;
}
/**
 * Strip the repeated "<App> - " prefix from generated doc titles.
 *
 * Generated docs title themselves "Eduplatform - API Reference", which is noise in a nav
 * already headed "This app". Derived from the titles rather than from a configured app
 * name, for three reasons: nothing in MANIFEST.json records the app name; the generators
 * disagree about case and dash ("Eduplatform - API" beside "eduplatform — Entity
 * Relationships"); and this then works on apps generated before the viewer existed.
 *
 * A prefix is only stripped if at least two documents share it, so a legitimately
 * hyphenated one-off title survives.
 */
function stripCommonPrefix(items: DocItem[]): void {
  const counts = new Map<string, number>();
  for (const it of items) {
    const m = it.title.match(/^(.+?)\s*[-–—:]\s*(.+)$/);
    if (m) counts.set(m[1].toLowerCase(), (counts.get(m[1].toLowerCase()) ?? 0) + 1);
}
  for (const it of items) {
    const m = it.title.match(/^(.+?)\s*[-–—:]\s*(.+)$/);
    if (m && (counts.get(m[1].toLowerCase()) ?? 0) >= 2) it.title = m[2];
}
}
async function buildGroups(): Promise<DocGroup[]> {
  const groups: DocGroup[] = [];
  for (const [key, root] of Object.entries(ROOTS)) {
    const bySection = new Map<string, DocItem[]>();
    for (const rel of await walk(root, root)) {
      const { meta, body } = splitFrontmatter(await fs.readFile(path.join(root, rel), 'utf8'));
      const heading = body.match(/^#\s+(.+)$/m);
      const title = meta.sidebar_label || meta.title
        || (heading ? heading[1].trim().replace(/[*_]/g, '') : path.basename(rel, '.md'));
      const dir = path.dirname(rel);
      if (!bySection.has(dir)) bySection.set(dir, []);
      const base = path.basename(rel, '.md');
      bySection.get(dir)!.push({
        slug: `${key}/${rel.replace(/\.md$/, '')}`,
    title,
    order: Number(meta.sidebar_position) || 999,
    icon: FILE_ICONS[base] ?? SECTION_ICONS[path.basename(dir)] ?? 'file-text'
});
}
    if (!bySection.size) continue;
    // Across the whole tree, not per section: the prefix is shared by every generated doc
    // and some sections hold only one file, where a per-section tally would never reach two.
    if (key === 'app') stripCommonPrefix([...bySection.values()].flat());
    const sections: DocSection[] = [...bySection.entries()]
      .sort(([a], [b]) => (a === '.' ? -1 : b === '.' ? 1 : a.localeCompare(b)))
      .map(([dir, items]) => ({
        key: `${key}/${dir}`,
    label: dir === '.' ? '' : titleise(path.basename(dir)),
    icon: SECTION_ICONS[path.basename(dir)] ?? 'file-text',
        // sidebar_position wins; alphabetical only breaks ties. Docs are written in a
        // reading order and alphabetising them destroys it.
        items: items.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))
}));
    groups.push({ key, ...GROUP_LABELS[key], sections });
}
  return groups;
}
export async function loadDocs({ params }: { params: { slug?: string } }) {
  const groups = await buildGroups();
  const all = groups.flatMap((g) => g.sections.flatMap((s) => s.items));
  if (!all.length) return { groups, slug: null, markdown: null };
  const slug = params.slug || all[0].slug;
  const hit = all.find((e) => e.slug === slug);
  // Resolve only against the index. The slug reaches a path join, so it is never
  // trusted; because the index is built by walking, anything absent does not exist.
  if (!hit) throw error(404, 'Document not found');
  const [group, ...rest] = hit.slug.split('/');
  const root = ROOTS[group];
  const full = path.resolve(root, rest.join(path.sep) + '.md');
  // Belt and braces: even an indexed slug must resolve inside its own root.
  if (!full.startsWith(root + path.sep)) throw error(400, 'Invalid document');
  let { body } = splitFrontmatter(await fs.readFile(full, 'utf8'));
  // Keep the page heading consistent with the nav entry. `hit.title` has already had the
  // shared "<App> - " prefix removed, so without this the sidebar reads "API Reference"
  // while the heading above it still shouts "Onetomy - API Reference".
  //
  // Narrow on purpose: only the app tree, only when the existing heading ENDS WITH the
  // nav title. That is true exactly when a prefix was stripped, and it leaves alone any
  // doc whose sidebar_label is a deliberate abbreviation of a longer heading — rewriting
  // those would throw away the longer form.
  if (group === 'app') {
    body = body.replace(/^#\s+(.+)$/m, (whole, heading: string) => {
      const h = heading.trim();
      return h !== hit.title && h.endsWith(hit.title) ? `# ${hit.title}` : whole;
});
}
  return { groups, slug: hit.slug, markdown: body };
}
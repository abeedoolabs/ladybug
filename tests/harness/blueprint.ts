/**
 * This app's blueprints and generated code, read from disk at test time.
 *
 * Read rather than baked in, deliberately. A generated test that hardcodes "LANDLORD holds
 * application:review" goes stale the moment the blueprint changes and then passes for the
 * wrong reason — the failure mode this whole suite exists to close. Reading the blueprint
 * means every assertion is about the blueprint as it is now, and a stale test is impossible
 * rather than merely unlikely.
 */
import fs from 'node:fs';
import path from 'node:path';

const APP_ROOT = process.cwd();
const BLUEPRINTS = path.join(APP_ROOT, 'blueprints');
const DATALAYER = path.join(APP_ROOT, '.radish/lib/datalayer');

function readBlueprint(suffix: string): any {
  if (!fs.existsSync(BLUEPRINTS)) {
    throw new Error(`tests: no blueprints/ directory at ${BLUEPRINTS}`);
  }
  const file = fs.readdirSync(BLUEPRINTS).find((f) => f.endsWith(suffix));
  if (!file) throw new Error(`tests: no *${suffix} in ${BLUEPRINTS}`);
  return JSON.parse(fs.readFileSync(path.join(BLUEPRINTS, file), 'utf8'));
}

export const roles = () => readBlueprint('.roles.json');
export const types = () => readBlueprint('.types.json');

/** Every permission the roles blueprint grants, mapped to the roles that grant it. */
export function grantedPermissions(): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const [name, role] of Object.entries<any>(roles().roles ?? {})) {
    for (const permission of role.permissions ?? []) {
      out.set(permission, [...(out.get(permission) ?? []), name]);
    }
  }
  return out;
}

/**
 * Every permission string the generated code actually asks about.
 *
 * This is the other half of the question nobody was asking. A roles blueprint can grant
 * `application:view` while every generated service asks only for `application:view:all`
 * and `application:view:own` — and `matches()` does not treat a scopeless grant as
 * covering a scoped question, so the grant confers nothing at all. The permission is
 * spelled correctly, seeds correctly, reads as capable in the admin panel, and does
 * nothing.
 *
 * Services ask through a template literal over a per-class `entityName`, so the literal
 * has to be resolved per file before the strings mean anything.
 */
export function questionsAsked(): Set<string> {
  const asked = new Set<string>();
  const dirs = ['services', 'routes', 'core/auth'];

  for (const dir of dirs) {
    const full = path.join(DATALAYER, dir);
    if (!fs.existsSync(full)) continue;
    for (const file of walk(full)) {
      const src = fs.readFileSync(file, 'utf8');
      const entityName = src.match(/entityName\s*=\s*'([^']+)'/)?.[1];

      // `${this.entityName}:view:all` and friends, resolved against this file's entity.
      // Resolving per file is what keeps the set faithful: it yields a question only for
      // an entity that has a service asking it, so a grant naming an entity this app does
      // not have — `analytics:view:all` with no Analytics — is correctly inert rather
      // than matched against a question nothing asks.
      if (entityName) {
        for (const m of src.matchAll(/\$\{this\.entityName\}:([a-zA-Z0-9:*_-]+)/g)) {
          asked.add(`${entityName}:${m[1]}`);
        }
      }

      // Plain literals, restricted to `system:*`.
      //
      // The restriction is not tidiness. Scanning every `'a:b'` in the tree pulled in
      // strings that are not permissions at all — `<entity>:EDITOR`, `<entity>:NAME`,
      // `<entity>:access` turned up in the first run — which polluted the list this suite
      // prints AND could mask a real finding: one stray literal spelled like a permission
      // makes an inert grant look consulted. `system:` keys are the only cross-entity
      // permissions the generated code asks for.
      for (const m of src.matchAll(/['"](system:[a-zA-Z0-9:*_-]+)['"]/g)) {
        asked.add(m[1]);
      }
    }
  }
  return asked;
}

/**
 * The suffixes the services ask for — `view:all`, `create`, … — which is the vocabulary a
 * roles blueprint has to be written in. Printed when a grant answers nothing, because
 * "this permission does nothing" is only actionable next to the list of ones that do.
 */
export function questionSuffixes(): string[] {
  const suffixes = new Set<string>();
  for (const question of questionsAsked()) {
    if (question.startsWith('system:')) continue;
    const suffix = question.split(':').slice(1).join(':');
    if (suffix && !suffix.includes('*')) suffixes.add(suffix);
  }
  return [...suffixes].sort();
}

/** Entity names as the types blueprint declares them, excluding builtins it extends. */
export function blueprintEntities(): string[] {
  const entities = types().entities ?? {};
  return Object.keys(entities).filter((name) => !entities[name]?.extends);
}

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (full.endsWith('.ts')) out.push(full);
  }
  return out;
}

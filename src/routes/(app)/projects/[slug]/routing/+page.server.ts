import type { Actions, PageServerLoad } from './$types';
import { error, fail } from '@sveltejs/kit';
import { requireUser } from '@core/auth/route-guards';
import { RoutingRuleService } from '@generated/datalayer/services';
import { errorMessage, optional, projectBySlug, requireWriter, splitList } from '$lib/server/portal';
import { RULE_TEMPLATES, hasTemplate } from '$lib/routing-templates';

const ENUM_MATCHES = ['matchKind', 'matchSeverity', 'matchReporterType'] as const;

async function rulesFor(auth: any, projectId: string) {
  const { items } = await new RoutingRuleService(auth).listAll({ projectId });
  return (items as any[]).sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
}

function publicRule(r: any) {
  return {
    id: String(r.id),
    position: (r.position as number) ?? 0,
    matchKind: (r.matchKind as string) ?? '',
    matchArea: (r.matchArea as string) ?? '',
    matchSeverity: (r.matchSeverity as string) ?? '',
    matchReporterType: (r.matchReporterType as string) ?? '',
    addLabels: (r.addLabels ?? []) as string[],
    assignee: (r.assignee as string) ?? '',
    titlePrefix: (r.titlePrefix as string) ?? '',
    active: r.active !== false
  };
}

export const load: PageServerLoad = async ({ locals, parent }) => {
  const auth = requireUser(locals);
  const { project } = await parent();
  return { rules: (await rulesFor(auth, project.id)).map(publicRule) };
};

function readRule(form: FormData) {
  const raw = {
    id: String(form.get('id') ?? ''),
    matchKind: String(form.get('matchKind') ?? ''),
    matchArea: String(form.get('matchArea') ?? '').trim(),
    matchSeverity: String(form.get('matchSeverity') ?? ''),
    matchReporterType: String(form.get('matchReporterType') ?? ''),
    addLabels: String(form.get('addLabels') ?? ''),
    assignee: String(form.get('assignee') ?? '').trim(),
    titlePrefix: String(form.get('titlePrefix') ?? ''),
    active: form.get('active') === 'on'
  };
  const rule: Record<string, any> = {
    matchKind: optional(raw.matchKind),
    matchArea: raw.matchArea,
    matchSeverity: optional(raw.matchSeverity),
    matchReporterType: optional(raw.matchReporterType),
    addLabels: splitList(raw.addLabels),
    assignee: raw.assignee,
    titlePrefix: raw.titlePrefix.trim(),
    active: raw.active
  };
  for (const k of Object.keys(rule)) if (rule[k] === undefined) delete rule[k];
  const doesSomething = rule.addLabels.length || rule.assignee || rule.titlePrefix;
  const problem = doesSomething ? null : 'A rule must add labels, an assignee or a title prefix.';
  return { raw, rule, problem };
}

export const actions: Actions = {
  save: async ({ locals, request, params }) => {
    const auth = requireWriter(locals);
    const project = await projectBySlug(auth, params.slug);
    const { raw, rule, problem } = readRule(await request.formData());
    if (problem) return fail(400, { rule: raw, error: problem });

    const svc = new RoutingRuleService(auth);
    const rules = await rulesFor(auth, String(project.id));
    try {
      if (!raw.id) {
        const position = rules.length ? Math.max(...rules.map((r) => r.position ?? 0)) + 1 : 0;
        await svc.create({ ...rule, projectId: String(project.id), position });
        return { saved: true };
      }
      const existing = rules.find((r) => String(r.id) === raw.id);
      if (!existing) throw error(404, 'Rule not found');

      // An enum match cannot be unset through update (the contract accepts a value or
      // nothing, never null). Clearing one replaces the rule at the same position.
      const clearsEnum = ENUM_MATCHES.some((k) => existing[k] && !rule[k]);
      if (clearsEnum) {
        await svc.create({ ...rule, projectId: String(project.id), position: existing.position ?? 0 });
        await svc.archive(raw.id);
      } else {
        await svc.update(raw.id, rule);
      }
      return { saved: true };
    } catch (err: any) {
      if (err?.status === 404) throw err;
      return fail(400, { rule: raw, error: errorMessage(err) });
    }
  },

  /** Adds a starter rule (see $lib/routing-templates) at the bottom of the list. */
  addStarter: async ({ locals, request, params }) => {
    const auth = requireWriter(locals);
    const project = await projectBySlug(auth, params.slug);
    const id = String((await request.formData()).get('template') ?? '');
    const template = RULE_TEMPLATES.find((t) => t.id === id);
    if (!template) return fail(400, { error: 'Unknown starter rule.' });

    const rules = await rulesFor(auth, String(project.id));
    if (hasTemplate(rules, template)) return { saved: true };
    const position = rules.length ? Math.max(...rules.map((r) => r.position ?? 0)) + 1 : 0;
    try {
      await new RoutingRuleService(auth).create({ ...template.rule, active: true, projectId: String(project.id), position });
      return { saved: true };
    } catch (err: any) {
      return fail(400, { error: errorMessage(err) });
    }
  },

  move: async ({ locals, request, params }) => {
    const auth = requireWriter(locals);
    const project = await projectBySlug(auth, params.slug);
    const form = await request.formData();
    const id = String(form.get('id') ?? '');
    const dir = form.get('dir') === 'up' ? -1 : 1;

    const rules = await rulesFor(auth, String(project.id));
    const i = rules.findIndex((r) => String(r.id) === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= rules.length) return { moved: false };

    // Renumber the whole list 0..n-1 with the two swapped, so duplicate or sparse
    // positions left by earlier edits cannot make a move a no-op.
    const order = rules.map((r) => String(r.id));
    [order[i], order[j]] = [order[j], order[i]];
    const svc = new RoutingRuleService(auth);
    await Promise.all(
      order.map((rid, pos) => {
        const r = rules.find((x) => String(x.id) === rid);
        return r.position === pos ? null : svc.update(rid, { position: pos });
      })
    );
    return { moved: true };
  },

  setActive: async ({ locals, request, params }) => {
    const auth = requireWriter(locals);
    const project = await projectBySlug(auth, params.slug);
    const form = await request.formData();
    const id = String(form.get('id') ?? '');
    const rules = await rulesFor(auth, String(project.id));
    if (!rules.some((r) => String(r.id) === id)) throw error(404, 'Rule not found');
    await new RoutingRuleService(auth).update(id, { active: form.get('active') === 'true' });
    return { toggled: true };
  },

  remove: async ({ locals, request, params }) => {
    const auth = requireWriter(locals);
    const project = await projectBySlug(auth, params.slug);
    const id = String((await request.formData()).get('id') ?? '');
    const rules = await rulesFor(auth, String(project.id));
    if (!rules.some((r) => String(r.id) === id)) throw error(404, 'Rule not found');
    try {
      await new RoutingRuleService(auth).archive(id);
      return { removed: true };
    } catch (err: any) {
      return fail(400, { error: errorMessage(err, 'Could not delete the rule.') });
    }
  }
};

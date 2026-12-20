/**
 * Starter routing rules: common rules added with one click on the routing page, then edited
 * like any other. Client-safe; the server reads the same list to create the rule, so the
 * browser only ever sends a template id.
 *
 * GitLab and GitHub both create a label the first time an issue uses it, so nothing has to
 * exist in the tracker beforehand.
 */
import type { KINDS, REPORTER_TYPES, SEVERITIES } from '$lib/portal';

export interface RuleTemplate {
  id: string;
  label: string;
  why: string;
  rule: {
    matchKind?: (typeof KINDS)[number];
    matchSeverity?: (typeof SEVERITIES)[number];
    matchReporterType?: (typeof REPORTER_TYPES)[number];
    addLabels: string[];
    titlePrefix?: string;
  };
}

export const RULE_TEMPLATES: RuleTemplate[] = [
  {
    id: 'agent-reports',
    label: 'Mark agent reports',
    why: 'Separates what agents filed from what people filed, so either can be filtered out.',
    rule: { matchReporterType: 'agent', addLabels: ['agent-report'] }
  },
  {
    id: 'critical',
    label: 'Flag critical reports',
    why: 'A label and a title prefix that stand out in the issue list and in notifications.',
    rule: { matchSeverity: 'critical', addLabels: ['critical'], titlePrefix: '[Critical]' }
  },
  {
    id: 'bug-triage',
    label: 'Bugs need triage',
    why: 'Every bug lands in a triage queue until someone looks at it.',
    rule: { matchKind: 'bug', addLabels: ['needs-triage'] }
  },
  {
    id: 'ui-design',
    label: 'UI feedback to design',
    why: 'Layout and visual reports go to whoever owns design.',
    rule: { matchKind: 'ui', addLabels: ['design'] }
  },
  {
    id: 'ideas',
    label: 'Ideas as enhancements',
    why: 'Uses the label most trackers already have for feature requests.',
    rule: { matchKind: 'idea', addLabels: ['enhancement'] }
  }
];

/** Whether a project already has this starter (same match, and its labels included). */
export function hasTemplate(rules: any[], t: RuleTemplate): boolean {
  return rules.some(
    (r) =>
      (r.matchKind || undefined) === t.rule.matchKind &&
      (r.matchSeverity || undefined) === t.rule.matchSeverity &&
      (r.matchReporterType || undefined) === t.rule.matchReporterType &&
      !r.matchArea &&
      t.rule.addLabels.every((l) => (r.addLabels ?? []).includes(l))
  );
}

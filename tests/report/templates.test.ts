// Backend templates' token links and starter routing rules: pure, no database.
import { describe, expect, it } from 'vitest';
import { BACKEND_TEMPLATES, templateFor } from '../../src/lib/backend-templates';
import { RULE_TEMPLATES, hasTemplate } from '../../src/lib/routing-templates';

const tpl = (id: string) => BACKEND_TEMPLATES.find((t) => t.id === id)!;

describe('backend templates', () => {
  it('GitHub: prefilled fine-grained token for the repo owner, issues write only', () => {
    const [link] = tpl('github-com').tokenLinks('https://github.com', 'acme/shop');
    const u = new URL(link.href);
    expect(u.origin + u.pathname).toBe('https://github.com/settings/personal-access-tokens/new');
    expect(u.searchParams.get('target_name')).toBe('acme');
    expect(u.searchParams.get('issues')).toBe('write');
    expect(u.searchParams.get('name')).toBe('ladybug-shop');
    expect(u.searchParams.get('expires_in')).toBe('366');
  });

  it('GitHub: token name stays within 40 characters', () => {
    const [link] = tpl('github-com').tokenLinks('https://github.com', `o/${'r'.repeat(60)}`);
    expect(new URL(link.href).searchParams.get('name')!.length).toBe(40);
  });

  it('GitLab: project path links to its access tokens; numeric ID to the project', () => {
    const t = tpl('gitlab-self');
    expect(t.tokenLinks('https://gl.example.com/', 'group/app')[0].href).toBe(
      'https://gl.example.com/group/app/-/settings/access_tokens'
    );
    expect(t.tokenLinks('https://gl.example.com', '18')[0].href).toBe('https://gl.example.com/projects/18');
    const personal = new URL(t.tokenLinks('https://gl.example.com', 'group/app').at(-1)!.href);
    expect(personal.pathname).toBe('/-/user_settings/personal_access_tokens');
    expect(personal.searchParams.get('scopes')).toBe('api');
  });

  it('no links until the server URL parses', () => {
    expect(tpl('gitlab-self').tokenLinks('', 'group/app')).toEqual([]);
    expect(tpl('github-enterprise').tokenLinks('not a url', 'a/b')).toEqual([]);
    expect(tpl('gitlab-self').tokenLinks('javascript:alert(1)', 'a/b')).toEqual([]);
  });

  it('an existing backend reopens on its template', () => {
    expect(templateFor('gitlab', 'https://gitlab.com/').id).toBe('gitlab-com');
    expect(templateFor('gitlab', 'https://git.example.com').id).toBe('gitlab-self');
    expect(templateFor('github', 'https://github.com').id).toBe('github-com');
    expect(templateFor('github', 'https://ghe.example.com').id).toBe('github-enterprise');
    expect(templateFor(undefined, undefined).id).toBe('gitlab-com');
  });
});

describe('starter routing rules', () => {
  const critical = RULE_TEMPLATES.find((t) => t.id === 'critical')!;

  it('every starter does something', () => {
    for (const t of RULE_TEMPLATES) expect(t.rule.addLabels.length).toBeGreaterThan(0);
  });

  it('recognises a starter already added, even with extra labels', () => {
    expect(hasTemplate([], critical)).toBe(false);
    expect(hasTemplate([{ matchSeverity: 'critical', addLabels: ['critical', 'p1'] }], critical)).toBe(true);
    expect(hasTemplate([{ matchSeverity: 'critical', matchKind: 'bug', addLabels: ['critical'] }], critical)).toBe(false);
    expect(hasTemplate([{ matchSeverity: 'critical', matchArea: 'ios', addLabels: ['critical'] }], critical)).toBe(false);
  });
});

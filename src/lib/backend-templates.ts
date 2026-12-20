/**
 * Starting points for connecting a tracker: which provider and base URL, what the tracker
 * project looks like, and exactly what token to make, with a link that opens the token page
 * as filled-in as the tracker allows. Pure data and string building, used by the backend
 * form in the browser.
 *
 * Token pages, as documented (checked 2026-12-17):
 *  - GitHub fine-grained tokens prefill from `/settings/personal-access-tokens/new` with
 *    `name` (≤ 40), `description`, `target_name` (owner), `expires_in` (1–366 or none) and
 *    one parameter per permission (`issues=write`). Repository selection cannot be
 *    prefilled. GitHub Enterprise Server supports this from 3.20.
 *  - GitLab personal tokens prefill from `/-/user_settings/personal_access_tokens` with
 *    `name`, `description` and `scopes`. Project access tokens, the better choice, have no
 *    prefill, so the link opens the project's token settings and the steps say what to pick.
 *    On GitLab.com they need Premium; on self-managed GitLab every tier has them.
 */

export type Provider = 'gitlab' | 'github';

export interface TokenLink {
  label: string;
  href: string;
}

export interface BackendTemplate {
  id: string;
  label: string;
  blurb: string;
  provider: Provider;
  /** Fixed for the hosted services; the person supplies it for self-hosted ones. */
  baseUrl: string | null;
  baseUrlPlaceholder: string;
  projectPlaceholder: string;
  projectHint: string;
  tokenSteps: string[];
  tokenLinks: (baseUrl: string, trackerProject: string) => TokenLink[];
}

const trim = (s: string) => s.trim().replace(/\/+$/, '');

function origin(baseUrl: string): string | null {
  try {
    const u = new URL(trim(baseUrl));
    return u.protocol === 'https:' || u.protocol === 'http:' ? `${u.origin}${u.pathname.replace(/\/+$/, '')}` : null;
  } catch {
    return null;
  }
}

function gitlabLinks(baseUrl: string, trackerProject: string): TokenLink[] {
  const base = origin(baseUrl);
  if (!base) return [];
  const project = trackerProject.trim().replace(/^\/+|\/+$/g, '');
  const links: TokenLink[] = [];
  if (project) {
    // A path links straight to the settings page; a numeric ID only to the project.
    links.push(
      /^\d+$/.test(project)
        ? { label: 'Open the project (then Settings → Access tokens)', href: `${base}/projects/${project}` }
        : { label: 'Open the project’s access tokens', href: `${base}/${project}/-/settings/access_tokens` }
    );
  }
  const params = new URLSearchParams({
    name: 'ladybug',
    description: `Ladybug files issues${project ? ` in ${project}` : ''}`,
    scopes: 'api'
  });
  links.push({
    label: 'Or a personal token (prefilled)',
    href: `${base}/-/user_settings/personal_access_tokens?${params}`
  });
  return links;
}

function githubLinks(baseUrl: string, trackerProject: string): TokenLink[] {
  const base = origin(baseUrl);
  if (!base) return [];
  const [owner, repo] = trackerProject.trim().replace(/^\/+|\/+$/g, '').split('/');
  const params = new URLSearchParams({
    name: `ladybug${repo ? `-${repo}` : ''}`.slice(0, 40),
    description: `Ladybug files issues${owner && repo ? ` in ${owner}/${repo}` : ''}. Repository access: only that repository.`,
    expires_in: '366',
    issues: 'write'
  });
  if (owner) params.set('target_name', owner);
  return [{ label: 'Create the token (prefilled)', href: `${base}/settings/personal-access-tokens/new?${params}` }];
}

const GITLAB_STEPS = [
  'In the project: Settings → Access tokens → Add new token.',
  'Name it "ladybug", role Reporter, scope api. Set an expiry and note it down.',
  'No project tokens (GitLab.com Free)? Make a personal token from a bot account that is a Reporter on this project, with scope api.'
];

const GITHUB_STEPS = [
  'Resource owner: the repository’s owner (filled in by the link once you enter owner/repo).',
  'Repository access: Only select repositories → this repository.',
  'Permissions: Issues → Read and write (filled in by the link). Nothing else.'
];

export const BACKEND_TEMPLATES: BackendTemplate[] = [
  {
    id: 'gitlab-com',
    label: 'GitLab.com',
    blurb: 'Issues in a project on gitlab.com.',
    provider: 'gitlab',
    baseUrl: 'https://gitlab.com',
    baseUrlPlaceholder: 'https://gitlab.com',
    projectPlaceholder: 'group/project',
    projectHint: 'The project path from its URL, or its numeric ID.',
    tokenSteps: GITLAB_STEPS,
    tokenLinks: gitlabLinks
  },
  {
    id: 'gitlab-self',
    label: 'Self-hosted GitLab',
    blurb: 'Your own GitLab server.',
    provider: 'gitlab',
    baseUrl: null,
    baseUrlPlaceholder: 'https://gitlab.example.com',
    projectPlaceholder: 'group/project',
    projectHint: 'The project path from its URL, or its numeric ID.',
    tokenSteps: GITLAB_STEPS,
    tokenLinks: gitlabLinks
  },
  {
    id: 'github-com',
    label: 'GitHub.com',
    blurb: 'Issues in a repository on github.com.',
    provider: 'github',
    baseUrl: 'https://github.com',
    baseUrlPlaceholder: 'https://github.com',
    projectPlaceholder: 'owner/repo',
    projectHint: 'owner/repo, as in the repository URL.',
    tokenSteps: [...GITHUB_STEPS, 'GitHub cannot attach screenshots to issues through its API; the issue lists what was left out.'],
    tokenLinks: githubLinks
  },
  {
    id: 'github-enterprise',
    label: 'GitHub Enterprise',
    blurb: 'GitHub Enterprise Server on your own host.',
    provider: 'github',
    baseUrl: null,
    baseUrlPlaceholder: 'https://github.example.com',
    projectPlaceholder: 'owner/repo',
    projectHint: 'owner/repo, as in the repository URL.',
    tokenSteps: [...GITHUB_STEPS, 'The prefilled link needs GitHub Enterprise Server 3.20 or later; on older versions pick the same settings by hand.'],
    tokenLinks: githubLinks
  }
];

/** Which template an existing backend matches, so editing opens on the right one. */
export function templateFor(provider: string | undefined, baseUrl: string | undefined): BackendTemplate {
  const base = baseUrl ? trim(baseUrl).toLowerCase() : '';
  const hosted = BACKEND_TEMPLATES.find((t) => t.provider === provider && t.baseUrl && t.baseUrl === base);
  if (hosted) return hosted;
  if (provider === 'github') return BACKEND_TEMPLATES.find((t) => t.id === 'github-enterprise')!;
  if (provider === 'gitlab' && base) return BACKEND_TEMPLATES.find((t) => t.id === 'gitlab-self')!;
  return BACKEND_TEMPLATES[0];
}

/**
 * The install guide, rendered for /install from the GitHub README, so the two cannot drift:
 * distribution/github/README.md is the one copy, written for GitHub and published there by
 * scripts/mirror.mjs. This page shows it from "## Install" on (the top is the pitch the
 * landing page already makes), with repository-relative links pointed at GitHub.
 */
import { marked } from 'marked';
import { sanitizeHtml } from '@core/security/sanitize';
import readme from '../../../distribution/github/README.md?raw';

export const GITHUB_URL = 'https://github.com/abeedoolabs/ladybug';

function fromInstall(markdown: string): string {
  const start = markdown.indexOf('\n## Install');
  if (start < 0) throw new Error('distribution/github/README.md has no "## Install" section for /install to show.');
  return markdown.slice(start + 1);
}

/** `[LICENSE](LICENSE)` means the repository's file; on this site it has to say so. */
function linksToGitHub(markdown: string): string {
  return markdown.replace(/\]\((?!https?:|#|mailto:)([^)\s]+)\)/g, `](${GITHUB_URL}/blob/main/$1)`);
}

let cached: string | undefined;

export function installGuideHtml(): string {
  cached ??= sanitizeHtml(marked.parse(linksToGitHub(fromInstall(readme)), { async: false }) as string);
  return cached;
}

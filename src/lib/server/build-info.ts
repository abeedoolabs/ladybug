/**
 * Build metadata, assembled server-side.
 *
 * Generated once and safe to edit — add your own fields if your pipeline exposes more.
 *
 * Deliberately server-only: MANIFEST.json records absolute paths and the full CLI
 * invocation, which should not reach a client bundle. Only the fields below are returned.
 *
 * ── Three sources, in order ──────────────────────────────────────────────────────────
 *
 * 1. **Environment**, which is how a deployed container learns anything. The Dockerfile
 *    declares ARG BUILD_* in the PRODUCTION stage and promotes them to ENV VITE_BUILD_*,
 *    and .gitlab-ci.yml passes them to kaniko from CI_COMMIT_*. Both halves are generated;
 *    neither works without the other.
 *
 *    This file previously claimed these names "match what the fleet's CI already sets".
 *    They matched one hand-written pipeline. Nothing generated set them, so every
 *    generated app rendered a panel with no commit and no version — in production as well
 *    as in dev, which is the case that matters.
 *
 * 2. **Git**, when a repository is present. That is development: you are usually not on a
 *    tag there, so `git describe --tags` reports distance (`v0.1.4-12-gaa5a0e4`) rather
 *    than pretending you are on the nearest one. A deployed build is on a tag by
 *    definition and takes path 1.
 *
 * 3. **package.json**, for the app name and as the Version of last resort — a repository
 *    with no tags at all still has a version, and a panel showing it beats a blank row.
 *
 * Absent values are omitted rather than rendered as "unknown": the panel drops the row.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

let cached: Record<string, any> | null = null;

/** One git command, or '' — never throws, never hangs a request. */
function git(args: string): string {
  try {
    return execSync(`git ${args}`, {
      cwd: process.cwd(),
      encoding: 'utf8',
      timeout: 2000,
      stdio: ['ignore', 'pipe', 'ignore']   // stderr swallowed: "no tags" is not an error here
    }).trim();
  } catch {
    return '';
  }
}

export function getBuildInfo(): Record<string, any> {
  if (cached) return cached;

  const env = process.env;

  // Only shelled out to when a repo is actually present. A container has no .git, so this
  // is skipped there and the environment supplies everything — no spawn on a cold start in
  // production.
  const inRepo = fs.existsSync(path.resolve(process.cwd(), '.git'));

  const commit = env.VITE_BUILD_HASH || env.GIT_COMMIT || env.SOURCE_COMMIT ||
    (inRepo ? git('log --format=%h -1') : '');

  // `--tags` without --exact-match or --abbrev=0: on a tag it prints the tag, past one it
  // prints how far past. Showing the nearest tag as though it were this build is how a
  // panel tells you a fix is deployed when it is twelve commits behind.
  const tag = env.VITE_BUILD_TAG || env.APP_VERSION ||
    (inRepo ? git('describe --tags') : '');

  const pkg = (() => {
    try {
      return JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8'));
    } catch {
      return {} as Record<string, any>;
    }
  })();

  const info: Record<string, any> = {
    commit,
    commitMessage: env.VITE_BUILD_MSG  || (inRepo ? git('log --format=%s -1')  : ''),
    commitDate:    env.VITE_BUILD_DATE || (inRepo ? git('log --format=%cI -1') : ''),
    appVersion:    tag || pkg.version,
    builtAt:       env.BUILD_TIME,
    environment:   env.NODE_ENV,
    nodeVersion:   process.version
  };

  // What Coolify was told to pull, which is the string to compare against the registry
  // when "is this actually deployed?" is the question. IMAGE_TAG is set by the deploy job;
  // outside it, name:hash reconstructs what the build job published.
  info.imageTag = env.IMAGE_TAG ||
    (pkg.name && commit ? `${pkg.name}:${commit}` : '');

  // The generator's own stamp. This is the field CommerceHub's hand-built panel shows as
  // "unknown" — it was never exposed, not missing.
  try {
    const manifestPath = path.resolve(process.cwd(), '.radish/MANIFEST.json');
    const m = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    info.radishVersion = m.radishVersion ?? m.cli?.version;
    info.generatedAt = m.generatedAt;
  } catch {
    // No manifest (not generated, or running from a different cwd). Those rows just
    // do not render.
  }

  cached = Object.fromEntries(Object.entries(info).filter(([, v]) => v));
  return cached;
}

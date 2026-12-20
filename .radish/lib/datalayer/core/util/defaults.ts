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

import { randomUUID } from 'crypto';

const isExactMacro = (v: any) => typeof v === 'string' && /^\{\{[A-Z_]+\}\}$/.test(v);

function resolveToken(token: string, ctx: any) {
  switch (token) {
    case '{{UUID}}': return randomUUID();
    case '{{NOW}}': return new Date().toISOString();
    case '{{TIMESTAMP}}': return Date.now();
    case '{{TODAY}}': return (() => {
      const d = new Date();
      return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0)).toISOString();
    })();
    case '{{USER_ID}}': return ctx?.userId || 'anonymous';
    default: return token;
  }
}

export function resolveMacros(input: any, ctx: any): any {
  if (Array.isArray(input)) return input.map((v: any) => resolveMacros(v, ctx));
  if (input && typeof input === 'object') {
    const out: any = {};
    for (const [k,v] of Object.entries(input)) out[k] = resolveMacros(v, ctx);
    return out;
  }
  if (isExactMacro(input)) return resolveToken(input, ctx);
  return input;
}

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

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
// Import the datalayer's mongoose instance — NOT bare 'mongoose'.
// The datalayer has its own node_modules/mongoose (the version it was generated
// against). A bare import resolves to the app-root mongoose, which may be a
// different major version with its own connection pool — never opened → readyState: 0.
// `@core`, not a relative path. Library-mode apps symlink src/routes/api to the
// generated tree; Vite resolves the realpath and builds, but tsc resolves through
// the symlink and cannot find it. Every other generated file uses the alias.
import { mongoose } from '@core/db/mongoose';
export const GET: RequestHandler = async () => {
  const mongoState = mongoose.connection.readyState;
  const mongoStatus = mongoState === 1 ? 'connected' : mongoState === 2 ? 'connecting' : 'disconnected';
  const healthy = mongoState === 1;
  return json({
    status: healthy ? 'healthy' : 'degraded',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    services: {
      mongodb: mongoStatus
}
}, { status: healthy ? 200 : 503 });
};
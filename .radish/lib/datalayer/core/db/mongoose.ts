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

import mongoose from 'mongoose';
import { bootstrap } from '../bootstrap';
import { setDbStatusProvider } from '../../telemetry/db-status';
// Re-export the mongoose instance so code outside core/ (e.g. the health route)
// reads the same connection as the datalayer. A bare `import mongoose from 'mongoose'`
// outside core/ resolves to the app-root mongoose (potentially a different major
// version with its own connection pool — never opened, always readyState: 0).
export { mongoose };
// Telemetry reports database status but must not import mongoose: it sits below core in
// the dependency order, so reaching up for this module would be a cycle. Registering the
// probe here keeps the one connected instance the single source of that answer — see
// telemetry/db-status.ts for what reading it the other way cost.
setDbStatusProvider(() => (mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'));
const URL = process.env.MONGO_URL || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ladybug';
declare global {
  // Reuse across HMR/dev reloads
  // eslint-disable-next-line no-var
  var __mongoose_conn: Promise<typeof mongoose> | undefined;
}
export async function connectMongo() {
  if (mongoose.connection.readyState === 1) return mongoose;        // connected
  if (mongoose.connection.readyState === 2) return mongoose;        // connecting
  if (!global.__mongoose_conn) {
    mongoose.set('strictQuery', true);
    console.log('🔌 Connecting to MongoDB:', URL);
    const dbName = URL.split('/').pop()?.split('?')[0];
    console.log('📊 Database name:', dbName);
    global.__mongoose_conn = mongoose.connect(URL);
    mongoose.connection.on('error', (err) => {
      console.error('[mongoose] connection error:', err);
});
    mongoose.connection.once('connected', async () => {
      console.log('✅ MongoDB connected successfully to:', dbName);
      await bootstrap();
});
}
  await global.__mongoose_conn;
  return mongoose;
}
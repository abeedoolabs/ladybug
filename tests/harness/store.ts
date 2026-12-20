/**
 * The database the suites run against.
 *
 * Connects through the GENERATED `@core/db/mongoose`, never through a fresh
 * `import mongoose`. That is not stylistic: a second mongoose instance has its own
 * connection and its own model registry, so queries issued by the generated models would
 * go to a connection this file never opened and time out buffering. `radish doctor`
 * checks apps for the same defect from the other direction.
 *
 * **A missing store is a failure, not a skip.** A suite that reports green having talked
 * to no database is worse than no suite, and skips accumulate until that is what you
 * have.
 */
import { connectMongo, mongoose } from '@core/db/mongoose';

let connected = false;

export async function connect() {
  if (connected) return mongoose;

  try {
    await Promise.race([
      connectMongo(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('timed out after 5s')), 5000).unref()
      )
    ]);
  } catch (err) {
    throw new Error(
      `tests: no store — ${process.env.MONGO_URL} (${(err as Error).message}). ` +
      'Start MongoDB or set MONGO_URL. This is a failure, not a skip: a suite that ' +
      'passes without a database has asserted nothing.'
    );
  }

  // Wait for the generated bootstrap to finish.
  //
  // `connectMongo()` resolves when the connection opens; `bootstrap()` runs from a
  // `once('connected')` handler with no promise to await. A suite that returned here
  // would race it — visibly, as "[bootstrap] Failed to ensure builtin roles: Operation
  // interrupted because client was closed" printed after the last test, and invisibly, as
  // a role lookup that depends on which won.
  //
  // Zero roles after the wait is a failure, not a shrug: this app has a roles blueprint,
  // so an empty collection means bootstrap did not run and every access-control
  // assertion below it would be vacuous.
  const { RoleModel } = await import('@core/models/role.model');
  const deadline = Date.now() + 5000;
  let roles = 0;
  while (Date.now() < deadline) {
    roles = await RoleModel.estimatedDocumentCount();
    if (roles > 0) break;
    await new Promise((r) => setTimeout(r, 25).unref());
  }
  if (roles === 0) {
    throw new Error('tests: bootstrap seeded no roles — every access-control test would be vacuous');
  }

  connected = true;
  return mongoose;
}

/** Empty every collection. Between tests, so each starts from nothing. */
export async function clear() {
  const db = mongoose.connection.db;
  if (!db) throw new Error('tests: clear() before connect()');
  const collections = await db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

/** Drop the run's database and disconnect. */
export async function teardown() {
  if (!connected) return;
  await mongoose.connection.db?.dropDatabase();
  await mongoose.disconnect();
  connected = false;
}

export { mongoose };

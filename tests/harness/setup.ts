/**
 * Runs before any test file is loaded, and the order is the whole point.
 *
 * The generated datalayer reads `process.env.MONGO_URL` at module scope — see
 * `.radish/lib/datalayer/core/db/mongoose.ts`, where the URL is captured into a `const` on
 * first import. So the database a suite talks to is decided by whatever is in the
 * environment at that moment, and a file that sets it after importing a service has set
 * nothing. Vitest loads `setupFiles` before the test module, which is why this works here
 * and would not work from inside a suite.
 *
 * **It redirects to a separate database, and refuses to run if it cannot.** Teardown drops
 * the database it connected to. Pointed at the development URL that is your data.
 */
import { config } from 'dotenv';

config();

const RAW = process.env.MONGO_URL || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/app';
const SUFFIX = '_test';

function redirect(url: string): string {
  // mongodb://host:port/dbname?opts  → mongodb://host:port/dbname_test?opts
  const match = url.match(/^(mongodb(?:\+srv)?:\/\/[^/]+\/)([^?]*)(\?.*)?$/);
  if (!match) {
    throw new Error(
      `tests: cannot read a database name out of MONGO_URL (${url}), so there is no way ` +
      'to be sure the suite is not about to drop your development data. Set MONGO_URL to ' +
      'a URL of the form mongodb://host:port/dbname.'
    );
  }
  const [, prefix, dbName, query = ''] = match;
  const target = dbName.endsWith(SUFFIX) ? dbName : dbName + SUFFIX;
  return `${prefix}${target}${query}`;
}

const TEST_URL = redirect(RAW);

if (TEST_URL === RAW && !RAW.includes(SUFFIX)) {
  throw new Error('tests: refusing to run — the test URL and the configured URL are the same database.');
}

process.env.MONGO_URL = TEST_URL;
process.env.MONGODB_URI = TEST_URL;

// Secrets the datalayer refuses to invent. Deliberately refuses: SESSION_SECRET throwing
// during first-run setup is what revealed that process.env was empty under vite at all.
process.env.SESSION_SECRET ||= 'test-session-secret-not-for-production';
process.env.NODE_ENV ||= 'test';

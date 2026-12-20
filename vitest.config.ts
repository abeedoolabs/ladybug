/**
 * The generated conformance suite's runner.
 *
 * **No `sveltekit()` plugin, deliberately.** These suites exercise the datalayer —
 * services, repositories, contracts, the permission registry — and none of it is a Svelte
 * component, so the plugin buys nothing and brings the well-known problems of running it
 * under vitest. The aliases below are the same ones `tsconfig.paths.json` declares; that
 * file is the TypeScript half of the answer and this is the bundler half.
 *
 * **`fileParallelism: false`, and it matters.** Every suite talks to one database and
 * clears it between tests. Run two files at once and one file's `clear()` deletes the
 * other's fixtures mid-test — a failure that moves around between runs and reads like
 * flakiness rather than like the configuration mistake it is. Radish's own harness hit
 * exactly this when `node --test` ran its suite files concurrently.
 */
import { defineConfig } from 'vite';
import path from 'node:path';

const datalayer = path.resolve('.radish/lib/datalayer');

export default defineConfig({
  resolve: {
    alias: [
      { find: '@generated/datalayer/metadata', replacement: path.join(datalayer, 'contracts/metadata') },
      { find: '@generated/datalayer/contracts', replacement: path.join(datalayer, 'contracts') },
      { find: '@generated/datalayer/services', replacement: path.join(datalayer, 'services') },
      { find: /^@core\//, replacement: path.join(datalayer, 'core/') },
      { find: /^@services\//, replacement: path.join(datalayer, 'services/') },
      { find: /^@datalayer\//, replacement: path.join(datalayer, '/') }
    ]
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    setupFiles: ['./tests/harness/setup.ts'],
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 20000
  }
});

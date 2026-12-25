import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    // A fast printer that never jams, so the e2e tests are quick and always give the same result
    setupFiles: ['./test/load-test-env.ts'],
  },
});

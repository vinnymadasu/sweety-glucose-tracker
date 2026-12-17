import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./test/setup.js'],
    // The API tests share one PostgreSQL test database, so test files run one at a time.
    fileParallelism: false,
  },
});

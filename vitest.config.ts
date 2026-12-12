import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Forks + file parallelism can hang in this environment; threads is reliable.
    pool: 'threads',
    fileParallelism: false,
  },
})

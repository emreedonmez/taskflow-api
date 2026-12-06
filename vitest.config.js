import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js'],
      reporter: ['text', 'html', 'json-summary', 'lcov'],
      thresholds: { statements: 85, lines: 85, functions: 80, branches: 75 },
    },
  },
});

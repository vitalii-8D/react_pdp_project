import { defineConfig } from 'vitest/config';

// Separate from vite.config.ts on purpose: the React Router plugin isn't needed (or wanted) in tests.
export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./app/test/setup.ts'],
    include: ['app/**/*.test.{ts,tsx}'],
    globals: false,
  },
});

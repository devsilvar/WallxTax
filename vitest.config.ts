/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    testTimeout: 30000,
    // `forks` (the vitest 5 default) cannot spawn here: every worker dies with
    // "[vitest-pool] Failed to start forks worker ... Timeout waiting for worker
    // to respond" after 60s, even for a single file. `threads` starts the same
    // file in 19s. Verified on this machine, not assumed.
    pool: 'threads',
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});

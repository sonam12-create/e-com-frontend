import path from 'node:path';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// No dev proxy on purpose: the API is called directly at VITE_API_URL with
// credentials, so the refresh cookie (Path=/auth) is sent back unchanged.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
  },
  server: { host: 'localhost', port: 5173, strictPort: true },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /node_modules\/(react|react-dom|scheduler|react-router)\//,
              priority: 3,
            },
            {
              name: 'ui',
              test: /node_modules\/(radix-ui|@radix-ui|lucide-react|sonner)\//,
              priority: 2,
            },
            {
              name: 'data',
              test: /node_modules\/(@tanstack|react-hook-form|@hookform|zod)\//,
              priority: 2,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    env: { VITE_API_URL: 'http://api.test' },
  },
});

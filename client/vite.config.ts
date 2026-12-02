/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
const dirname = typeof __dirname !== 'undefined' ? __dirname : path.dirname(fileURLToPath(import.meta.url));

// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    port: 3000,
    open: true
  },
  build: {
    outDir: 'dist',
    // The linked workspace package emits CommonJS outside node_modules.
    commonjsOptions: { include: [/node_modules/, /shared[\\/]dist/] },
  },
  optimizeDeps: {
    // Pre-bundle the workspace shared package so its CommonJS output is
    // converted to ESM for the browser. Without this, runtime named imports
    // from `@verbatim/shared/*` fail with "does not provide an export named ..."
    include: ['@verbatim/shared', '@verbatim/shared/response', '@verbatim/shared/game', '@verbatim/shared/player', '@verbatim/shared/tenses', '@verbatim/shared/conjugation_race', '@verbatim/shared/events']
  },
  test: {
    projects: [{
      extends: true,
      plugins: [
      // The plugin will run tests for the stories defined in your Storybook config
      // See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
      storybookTest({
        configDir: path.join(dirname, '.storybook')
      })],
      test: {
        name: 'storybook',
        browser: {
          enabled: true,
          headless: true,
          provider: playwright({}),
          instances: [{
            browser: 'chromium'
          }]
        }
      }
    }]
  }
});

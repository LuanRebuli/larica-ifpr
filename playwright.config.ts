import { defineConfig } from '@playwright/test';
const apiPort = 13001;
const webPort = 15173;
const apiURL = `http://127.0.0.1:${apiPort}`;
const baseURL = `http://127.0.0.1:${webPort}`;

export default defineConfig({
  testDir: './tests/e2e', workers: 1, timeout: 60000,
  use: { baseURL, trace: 'retain-on-failure' },
  webServer: [
    { command: 'bun scripts/test-api.ts', env: { LARICA_TEST_API_PORT: String(apiPort) }, url: `${apiURL}/restaurantes`, reuseExistingServer: false, stderr: 'pipe' },
    { command: `bun run --cwd apps/web build && bun run --cwd apps/web preview --port ${webPort} --strictPort`, env: { LARICA_API_TARGET: apiURL }, url: baseURL, reuseExistingServer: false, stderr: 'pipe', timeout: 180000 }
  ]
});

import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  workers: 1, // notebook com pouca RAM
  reporter: [['list']],
  use: { baseURL: 'http://localhost:8181', locale: 'pt-BR', serviceWorkers: 'block', trace: 'off' },
  webServer: { command: 'node scripts/serve.mjs 8181', url: 'http://localhost:8181', reuseExistingServer: true },
  projects: [
    { name: 'chromium-android', use: { ...devices['Pixel 7'] } },
    { name: 'webkit-iphone', use: { ...devices['iPhone 13'] } },
  ],
});

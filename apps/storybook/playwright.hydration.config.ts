import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.M3_HYDRATION_PORT ?? 4252);
export default defineConfig({
  testDir: './hydration-browser',
  outputDir: './hydration-test-results',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://127.0.0.1:${port}`,
    locale: 'en-US',
    colorScheme: 'light',
  },
  projects: [{ name: 'chromium-linux', use: { browserName: 'chromium' } }],
  webServer: {
    command: 'node hydration-browser/server.mjs',
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});

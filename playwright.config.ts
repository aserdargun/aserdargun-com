import { defineConfig } from '@playwright/test';
const remoteURL = process.env.DTR_BASE_URL;
export default defineConfig({
  testDir: 'tests',
  testMatch: 'ui.spec.ts',
  fullyParallel: false,
  workers: 1,
  timeout: 30000,
  reporter: 'list',
  use: {
    baseURL: remoteURL || 'http://127.0.0.1:8057',
    viewport: { width: 1440, height: 1000 },
    headless: true,
  },
  webServer: remoteURL
    ? undefined
    : {
        command: 'npm run dev',
        url: 'http://127.0.0.1:8057',
        reuseExistingServer: true,
        timeout: 15000,
      },
});

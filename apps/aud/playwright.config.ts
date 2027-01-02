import { defineConfig } from '@playwright/test'
const remote = process.env.LAB_BASE_URL
const baseURL = remote || 'http://127.0.0.1:18051/aud/'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  workers: 3,
  fullyParallel: true,
  timeout: 35000,
  reporter: 'list',
  use: { baseURL, headless: true, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  webServer: remote ? undefined : { command: 'npm run preview', url: baseURL, reuseExistingServer: false },
})

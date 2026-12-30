import { defineConfig } from '@playwright/test'
const production = !!process.env.WML_E2E_PRODUCTION
const remoteURL = process.env.WML_E2E_URL
const previewPort = process.env.WML_E2E_PORT || '5189'
const previewURL = `http://127.0.0.1:${previewPort}`
const devURL = 'http://127.0.0.1:5188'
const localDevelopment = !production && !remoteURL
const reuseExistingServer = !process.env.CI
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 45000,
  expect: { timeout: 20000 },
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: remoteURL || (production ? previewURL : devURL),
    viewport: { width: 1440, height: 1040 },
    headless: true,
    trace: 'retain-on-failure',
    launchOptions: {
      args: [
        '--enable-webgl',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
      ],
    },
  },
  // Vite's dev server has its own headers. The policy and WebAssembly checks
  // must exercise the exported files under the production headers in both modes.
  projects: localDevelopment ? [
    { name: 'development', testIgnore: '**/security-headers.spec.ts' },
    { name: 'release-headers', testMatch: '**/security-headers.spec.ts', use: { baseURL: previewURL } },
  ] : undefined,
  webServer: remoteURL ? undefined : [
    ...(localDevelopment ? [{ command: 'npm run dev', url: devURL, reuseExistingServer }] : []),
    {
      command: `${localDevelopment ? 'npm run build && ' : ''}npm run preview:release -- --port ${previewPort}`,
      url: previewURL,
      reuseExistingServer,
      timeout: 60000,
    },
  ],
})

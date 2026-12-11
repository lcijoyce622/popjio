import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  webServer: {
    command: 'npm run generate && npm run preview',
    url: 'http://localhost:8787',
    reuseExistingServer: !process.env.CI,
    timeout: 180000,
  },
  use: {
    baseURL: 'http://localhost:8787',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})

import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  webServer: {
    command: 'npm run generate && npm run preview',
    url: 'http://localhost:8787',
    reuseExistingServer: !process.env.CI,
    timeout: 180000,
    // e2e 一律用範例資料打包,不讀真試算表
    env: { NUXT_LISTINGS_SOURCE: 'sample' },
  },
  use: {
    baseURL: 'http://localhost:8787',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})

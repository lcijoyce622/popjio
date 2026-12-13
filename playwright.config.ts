import { defineConfig, devices } from '@playwright/test'

// E2E_DEV=1:接開發伺服器跑,不打包(平常開發用);沒設就打包後用 wrangler 起站(合併前的全套)
const isDev = process.env.E2E_DEV === '1'
// 開發模式另開一個 port,不沿用平常接真試算表的開發站(3001)
const baseURL = isDev ? 'http://localhost:3101' : 'http://localhost:8787'

export default defineConfig({
  testDir: 'tests/e2e',
  webServer: {
    command: isDev
      ? 'nuxt dev --port 3101 --envName e2e --no-tui'
      : 'npm run generate && npm run preview',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180000,
    // e2e 一律用範例資料,不讀真試算表
    // NUXT_IGNORE_LOCK:平常的開發站開著時 Nuxt 會拒絕再開一個;兩邊暫存資料夾已分開,不會互相寫壞
    env: { NUXT_LISTINGS_SOURCE: 'sample', ...(isDev && { NUXT_IGNORE_LOCK: '1' }) },
  },
  use: {
    baseURL,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})

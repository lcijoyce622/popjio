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
    // 表單網址用測試值(說明頁、詳情頁的入口要看得到);沒設定時隱藏由單元測試 reportLink('') 守住
    env: {
      NUXT_LISTINGS_SOURCE: 'sample',
      NUXT_PUBLIC_FORM_URL_REPORT: 'https://docs.google.com/forms/d/e/TEST-REPORT/viewform',
      NUXT_PUBLIC_FORM_URL_POST: 'https://docs.google.com/forms/d/e/TEST-POST/viewform',
      ...(isDev && { NUXT_IGNORE_LOCK: '1' }),
    },
  },
  use: {
    baseURL,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})

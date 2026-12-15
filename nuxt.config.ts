export default defineNuxtConfig({
  compatibilityDate: '2026-12-11',
  css: ['~/assets/css/fonts.css', '~/assets/css/tokens.css', '~/assets/css/base.css'],
  modules: ['@nuxt/eslint'],
  // 開發模式的 e2e(nuxt dev --envName e2e)用自己的暫存資料夾,跟平常開著的開發站分開
  $env: { e2e: { buildDir: '.nuxt-e2e', devtools: { enabled: false } } },
  app: {
    head: {
      htmlAttrs: { lang: 'zh-Hant-TW' },
      title: '揪學 Popjio',
      // 進站全畫面動畫:沒開「減少動態效果」才在 <html> 加 has-splash class(app/components/common/Splash.vue);
      // 寫在 <head> 讓第一次畫出畫面前就決定,CSP 雜湊由 scripts/csp-hash.mjs 自動算進去
      script: [
        {
          innerHTML:
            "if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('has-splash')",
        },
      ],
    },
  },
  // 字型切片維持獨立檔:CSP font-src 只允許 'self',且只下載用到的字
  vite: { build: { assetsInlineLimit: 0 } },
  runtimeConfig: {
    // 都是私有設定(不放 public);執行時由 NUXT_LISTINGS_SOURCE、NUXT_SHEET_ID、NUXT_GOOGLE_SA_READONLY_JSON 覆蓋
    listingsSource: 'google',
    sheetId: '',
    googleSaReadonlyJson: '',
    // GitHub Actions 的執行摘要檔路徑;本機為空字串,只印到打包輸出
    buildSummaryPath: process.env.GITHUB_STEP_SUMMARY ?? '',
    // 打包時把審核狀態寫回清單存到這個路徑(只在 GitHub Actions 設);空字串不寫
    reviewWritebackPath: process.env.REVIEW_WRITEBACK_PATH ?? '',
    public: {
      // 檢舉／下架申請表單網址;沒設定就不顯示入口。執行時由 NUXT_PUBLIC_FORM_URL_REPORT 覆蓋
      formUrlReport: '',
      // 自助刊登表單網址(T-007 建);沒設定就不顯示入口。執行時由 NUXT_PUBLIC_FORM_URL_POST 覆蓋
      formUrlPost: '',
      // 正式網址:分享預覽圖、每頁網址、sitemap 都從這裡組;預覽站打包時由 NUXT_PUBLIC_SITE_URL 換成預覽站網址
      siteUrl: 'https://popjio.com',
    },
  },
  nitro: {
    prerender: {
      routes: [
        '/',
        '/course',
        '/model',
        '/seeking',
        '/space',
        '/favorites',
        '/about',
        '/disclaimer',
        '/data/listings.json',
        '/sitemap.xml',
        '/robots.txt',
      ],
      crawlLinks: false,
      // 不加時 /course 會打包成 course/index.html,wrangler 會把 /course 轉到 /course/
      autoSubfolderIndex: false,
    },
  },
})

export default defineNuxtConfig({
  compatibilityDate: '2026-12-11',
  css: ['~/assets/css/fonts.css', '~/assets/css/tokens.css', '~/assets/css/base.css'],
  modules: ['@nuxt/eslint'],
  app: {
    head: {
      htmlAttrs: { lang: 'zh-Hant-TW' },
      title: '揪學 Popjio',
    },
  },
  // 字型切片維持獨立檔:CSP font-src 只允許 'self',且只下載用到的字
  vite: { build: { assetsInlineLimit: 0 } },
  nitro: {
    prerender: { routes: ['/'], crawlLinks: false },
  },
})

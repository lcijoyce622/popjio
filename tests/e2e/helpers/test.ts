import { test as base, type Page, type Response } from '@playwright/test'

export { expect } from '@playwright/test'
export type { Locator, Page } from '@playwright/test'

// 開發模式畫面接上互動(hydration)比打包版慢,沒等完就點會點空;打包版幾乎立即完成,等待不影響結果
async function waitForHydration(page: Page, response: Response | null): Promise<void> {
  const isHtml = response?.headers()['content-type']?.includes('text/html') ?? false
  if (!isHtml) return
  await page.waitForFunction(() => {
    const w = window as unknown as { useNuxtApp?: () => { isHydrating?: boolean } }
    return w.useNuxtApp !== undefined && w.useNuxtApp().isHydrating === false
  })
}

// 進站全畫面動畫會蓋住畫面 1.8 秒;預設在 <html> 被加上 has-splash class 時立刻拿掉(動畫就不顯示),
// 不往頁面插元素(太早插會打亂 <head>,手機版的 viewport 設定失效)。測動畫的測試用 test.use({ splash: true }) 打開
const HIDE_SPLASH = `new MutationObserver(() => {
  const html = document.documentElement
  if (html && html.classList.contains('has-splash')) html.classList.remove('has-splash')
}).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })`

// 所有 e2e 都從這裡拿 test:page.goto、page.reload 開完頁面後等畫面接上互動才往下
export const test = base.extend<{ splash: boolean }>({
  splash: [false, { option: true }],
  page: async ({ page, splash, javaScriptEnabled }, use) => {
    if (!splash) await page.addInitScript(HIDE_SPLASH)
    // 關掉 JavaScript 的頁面不會接上互動,也不能在頁面裡跑程式,不等
    const wait = javaScriptEnabled === false ? async () => {} : waitForHydration
    const goto = page.goto.bind(page)
    const reload = page.reload.bind(page)
    page.goto = async (...args) => {
      const response = await goto(...args)
      await wait(page, response)
      return response
    }
    page.reload = async (...args) => {
      const response = await reload(...args)
      await wait(page, response)
      return response
    }
    await use(page)
  },
})

// 開發模式跑時略過、只在打包版跑(合併前的全套):上線版才有的行為(網址補斜線、CSP、打包產物、靜態站回 404),
// 或開發模式本身做不到的情境
export function buildOnly(reason = '上線版限定'): void {
  test.skip(process.env.E2E_DEV === '1', `${reason}:只在打包版跑`)
}

// vue-router 開發版會載入 Vue 除錯工具,它一開始就讀 localStorage,儲存被停用時整頁出錯、畫面不會接上互動
export const STORAGE_BLOCKED_IN_DEV = '開發模式的 Vue 除錯工具在儲存停用時會出錯'

import type { Page } from '@playwright/test'

// 在打開第一個頁面前放好 localStorage;只在第一次載入時寫,重新整理不覆蓋
// (sessionStorage 的 __seeded 旗標擋掉,重新整理後讀到的是使用者自己按的結果)
export async function seedStorage(page: Page, values: Record<string, string>) {
  await page.addInitScript((v) => {
    if (sessionStorage.getItem('__seeded')) return
    sessionStorage.setItem('__seeded', '1')
    for (const [k, val] of Object.entries(v)) localStorage.setItem(k, val)
  }, values)
}

// 讀取 window.localStorage 就丟 SecurityError(瀏覽器停用儲存)
export async function blockStorage(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('denied', 'SecurityError')
      },
    })
  })
}

// 只有寫入丟 QuotaExceededError(空間滿),讀取照常
export async function failStorageWrite(page: Page) {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError')
    }
  })
}

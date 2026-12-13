import { buildOnly, expect, test } from './helpers/test'

test.describe('UI-06 已下架網址(AC-9)', () => {
  buildOnly()
  test('/p/SAMPLE05', async ({ page }) => {
    // 範例資料狀態「已下架」,沒有產生這頁,會先拿到 404.html 再由畫面顯示
    const response = await page.goto('/p/SAMPLE05')
    expect(response?.status()).toBe(404)
    await expect(page.locator('svg.psad')).toBeVisible()
    await expect(page.getByText('這則已下架', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '看其他內容' })).toBeVisible()
  })
})

test.describe('UI-07 不存在的網址(AC-9-1)', () => {
  for (const url of ['/abc', '/p']) {
    test(url, async ({ page }) => {
      await page.goto(url)
      await expect(page.locator('svg.psad')).toBeVisible()
      await expect(page.getByText('找不到這個頁面', { exact: true })).toBeVisible()
      await expect(page.getByRole('button', { name: '回首頁' })).toBeVisible()
      await expect(page.getByText('Page not found')).toHaveCount(0)
    })
  }
})

test.describe('ACT-06 錯誤頁的按鈕(AC-9、AC-9-1)', () => {
  test('/abc 按「回首頁」', async ({ page }) => {
    await page.goto('/abc')
    await page.getByRole('button', { name: '回首頁' }).click()
    await expect(page).toHaveURL('/')
  })

  test('從 /course 用網址列開 /p/SAMPLE05,按「看其他內容」', async ({ page }) => {
    await page.goto('/course')
    await page.goto('/p/SAMPLE05')
    await page.getByRole('button', { name: '看其他內容' }).click()
    await expect(page).toHaveURL('/')
  })
})

test.describe('REG-02 列表頁不存在的入口改由錯誤頁顯示(影響範圍:[type]/index.vue)', () => {
  test('/nope', async ({ page }) => {
    await page.goto('/nope')
    await expect(page.getByText('找不到這個頁面', { exact: true })).toBeVisible()
  })
})

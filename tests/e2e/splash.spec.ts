import { buildOnly, expect, test } from './helpers/test'

// T-014:進站全畫面 logo 動畫、首頁頁首 logo 播一次、空狀態哭臉;測試項目見 plan/T-014-plan.md
const splash = (page: import('@playwright/test').Page) => page.locator('.splash')
// 開發站畫面接上互動要好幾秒,打開頁面時 1.8 秒的動畫已經播完,看不到也點不到
const SLOW_HYDRATION = '開發站接上互動比進站動畫還久'
const headerLogo = (page: import('@playwright/test').Page) => page.locator('header .logo svg.plogo')

test.describe('進站全畫面動畫', () => {
  test.use({ splash: true, reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })

  test('SPL-01 整頁載入先看到全畫面動畫,播完消失(AC-1)', async ({ page }) => {
    buildOnly(SLOW_HYDRATION)
    await page.goto('/')
    await expect(splash(page)).toBeVisible()
    await expect(splash(page).locator('svg.plogo')).toHaveClass(/play/)
    await expect(splash(page)).toBeHidden({ timeout: 2500 })
  })

  test('SPL-02 站內換頁不再出現(AC-2)', async ({ page }) => {
    await page.goto('/')
    await expect(splash(page)).toBeHidden({ timeout: 2500 })
    await page.locator('header nav a[href^="/course"]').click()
    await expect(page).toHaveURL(/\/course$/)
    expect(await splash(page).isVisible()).toBe(false)
  })

  test('SPL-03 點一下跳過(AC-3)', async ({ page }) => {
    buildOnly(SLOW_HYDRATION)
    await page.goto('/')
    await expect(splash(page)).toBeVisible()
    await splash(page).click()
    await expect(splash(page)).toBeHidden({ timeout: 500 })
  })

  test('SPL-05 首頁頁首 logo 播一次,其他頁不播(AC-5)', async ({ page }) => {
    await page.goto('/')
    await expect(splash(page)).toBeHidden({ timeout: 2500 })
    // 遮罩收起後頁首 logo 要真的在頂球(動畫正在跑),不是直接跳到最後一格
    await expect(headerLogo(page)).toHaveClass(/play/)
    const state = await headerLogo(page)
      .locator('.pb')
      .evaluate((el) => el.getAnimations()[0]?.playState ?? 'none')
    expect(state).toBe('running')
    await page.locator('header nav a[href^="/course"]').click()
    await expect(page).toHaveURL(/\/course$/)
    await expect(headerLogo(page)).not.toHaveClass(/play/)
    await page.locator('header .logo').click()
    await expect(page).toHaveURL(/\/$/)
    await expect(headerLogo(page)).toHaveClass(/play/)
    const name = await headerLogo(page)
      .locator('.pb')
      .evaluate((el) => getComputedStyle(el).animationName)
    expect(name).toMatch(/^plogo-ball/)
  })
})

test.describe('SPL-04 減少動態效果不播(AC-4)', () => {
  test.use({ splash: true, reducedMotion: 'reduce' })

  test('一開始就沒有全畫面動畫', async ({ page }) => {
    await page.goto('/')
    expect(await splash(page).isVisible()).toBe(false)
    expect(
      await page.evaluate(() => document.documentElement.classList.contains('has-splash')),
    ).toBe(false)
  })
})

test.describe('SPL-08 關掉 JavaScript 內容照常看得到(AC-8)', () => {
  test.use({ splash: true, javaScriptEnabled: false })

  test('首頁', async ({ page }) => {
    buildOnly('開發站關掉程式不會畫出內容')
    await page.goto('/')
    expect(await splash(page).isVisible()).toBe(false)
    await expect(page.getByRole('heading', { name: '本週新收錄' })).toBeVisible()
  })
})

test.describe('空狀態哭臉', () => {
  test('SPL-06 沒結果有哭臉(AC-6)', async ({ page }) => {
    await page.goto('/seeking?cat=nail')
    const sad = page.locator('.state-empty svg.psad')
    const title = page.getByText('這個條件目前沒有刊登', { exact: true })
    await expect(sad).toBeVisible()
    const sadBox = (await sad.boundingBox())!
    const titleBox = (await title.boundingBox())!
    expect(sadBox.y).toBeLessThan(titleBox.y)
  })

  test('SPL-07 還沒有收藏有哭臉、去逛逛沒底線(AC-7)', async ({ page }) => {
    await page.goto('/favorites')
    await expect(page.locator('.state-empty svg.psad')).toBeVisible()
    const deco = await page
      .getByRole('link', { name: '去逛逛' })
      .evaluate((el) => getComputedStyle(el).textDecorationLine)
    expect(deco).toBe('none')
  })
})

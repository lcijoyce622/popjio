import { expect, test, type Page } from './helpers/test'
import { mockThreads } from './helpers/threads'

// 範例資料的組成見 .git/task/T-005/brief.md「測試資料」
const toast = (page: Page) => page.locator('.toast-region')
const shareResult = (page: Page) => page.getByRole('button', { name: '分享這個結果' })

const clipboardText = (page: Page) => page.evaluate(() => navigator.clipboard.readText())

test.describe('UI-03 詳情卡片右上角的分享、收藏與更多(需求 1、5;T-017 加「⋯」)', () => {
  test('兩顆按鈕在卡片右上角', async ({ page }) => {
    await mockThreads(page)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/p/SAMPLE01')
    const card = page.locator('.post-card')
    await expect(card).toBeVisible()
    const cardBox = (await card.boundingBox())!
    const boxOf = async (name: string) => {
      const btn = card.getByRole('button', { name, exact: true })
      await expect(btn).toBeVisible()
      return (await btn.boundingBox())!
    }
    const share = await boxOf('分享')
    const fav = await boxOf('收藏')
    // T-017:最右邊是「這則的更多選項」,順序分享、收藏、更多(使用者決定,2026-12-15)
    const more = await boxOf('這則的更多選項')
    expect(share.y - cardBox.y).toBeLessThanOrEqual(24)
    expect(fav.y - cardBox.y).toBeLessThanOrEqual(24)
    expect(cardBox.x + cardBox.width - (more.x + more.width)).toBeLessThanOrEqual(24)
    for (const [left, right] of [
      [share, fav],
      [fav, more],
    ]) {
      const gap = right.x - (left.x + left.width)
      expect(gap).toBeGreaterThanOrEqual(0)
      expect(gap).toBeLessThanOrEqual(8)
    }
  })
})

test.describe('UI-04 列表「分享這個結果」(需求 5)', () => {
  test('.list-head 裡有按鈕', async ({ page }) => {
    await page.goto('/course')
    await expect(
      page.locator('.list-head').getByRole('button', { name: '分享這個結果' }),
    ).toBeVisible()
  })
})

test.describe('電腦版分享(複製連結)', () => {
  test.beforeEach(async ({ context, page }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.setViewportSize({ width: 1280, height: 800 })
  })

  test('ACT-01 分享篩選結果 → 複製並提示(AC-5)', async ({ page }) => {
    await page.goto('/course?cat=nail')
    await shareResult(page).click()
    await expect(toast(page)).toHaveText('已複製')
    expect(await clipboardText(page)).toBe(page.url())
  })

  test('ACT-02 分享這一則(AC-5)', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/p/SAMPLE01')
    await page.locator('.post-card').getByRole('button', { name: '分享', exact: true }).click()
    expect(await clipboardText(page)).toBe(new URL('/p/SAMPLE01', page.url()).href)
    await expect(toast(page)).toHaveText('已複製')
  })

  test('ACT-05 提示條兩秒後消失(工程)', async ({ page }) => {
    await page.goto('/course?cat=nail')
    await shareResult(page).click()
    await page.waitForTimeout(1500)
    await expect(page.locator('.toast-region .toast')).toBeVisible()
    await page.waitForTimeout(1000)
    await expect(page.locator('.toast-region .toast')).toBeHidden({ timeout: 500 })
  })
})

test.describe('手機版分享(系統分享)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  // 瀏覽器沒回報觸控時,讓 (pointer: coarse) 回 true
  async function forceCoarse(page: Page) {
    await page.addInitScript(() => {
      const original = window.matchMedia.bind(window)
      window.matchMedia = (query: string) => {
        const result = original(query)
        if (query.replace(/\s/g, '') !== '(pointer:coarse)') return result
        return new Proxy(result, {
          get: (target, prop) => {
            if (prop === 'matches') return true
            const value = Reflect.get(target, prop, target)
            return typeof value === 'function' ? value.bind(target) : value
          },
        })
      }
    })
  }

  async function fakeShare(page: Page, mode: 'ok' | 'abort' | 'slow') {
    await page.addInitScript((m) => {
      const w = window as unknown as { __shares: unknown[]; __copies: string[] }
      w.__shares = []
      w.__copies = []
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: (data: unknown) => {
          w.__shares.push(data)
          if (m === 'abort') return Promise.reject(new DOMException('', 'AbortError'))
          if (m === 'slow') return new Promise<void>((resolve) => setTimeout(resolve, 500))
          return Promise.resolve()
        },
      })
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: (t: string) => {
            w.__copies.push(t)
            return Promise.resolve()
          },
        },
      })
    }, mode)
  }

  const read = (page: Page) =>
    page.evaluate(() => {
      const w = window as unknown as {
        __shares: { url: string; title: string }[]
        __copies: string[]
      }
      return { shares: w.__shares, copies: w.__copies, title: document.title }
    })

  test('ACT-03 手機用系統分享(AC-5)', async ({ page }) => {
    await forceCoarse(page)
    await fakeShare(page, 'ok')
    await page.goto('/course?cat=nail')
    expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true)
    await shareResult(page).click()
    await expect.poll(async () => (await read(page)).shares.length).toBe(1)
    const result = await read(page)
    expect(result.shares[0]!.url).toBe(page.url())
    expect(result.shares[0]!.title).toBe(result.title)
    await expect(page.locator('.toast-region .toast')).toHaveCount(0)
  })

  test('ACT-04 系統分享被取消:沒有提示條、沒有複製(AC-5)', async ({ page }) => {
    await forceCoarse(page)
    await fakeShare(page, 'abort')
    await page.goto('/course?cat=nail')
    await shareResult(page).click()
    await expect.poll(async () => (await read(page)).shares.length).toBe(1)
    await expect(page.locator('.toast-region .toast')).toHaveCount(0)
    expect((await read(page)).copies).toHaveLength(0)
  })

  test('ACT-04 系統分享進行中連按兩下:只呼叫 1 次(AC-5)', async ({ page }) => {
    await forceCoarse(page)
    await fakeShare(page, 'slow')
    await page.goto('/course?cat=nail')
    await shareResult(page).dblclick()
    await page.waitForTimeout(700)
    expect((await read(page)).shares).toHaveLength(1)
  })
})

test.describe('ERR-05 複製失敗(AC-5)', () => {
  test('提示請直接複製網址列', async ({ page }) => {
    const errors: Error[] = []
    page.on('pageerror', (e) => errors.push(e))
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error('denied')) },
      })
    })
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/course')
    await shareResult(page).click()
    await expect(toast(page)).toHaveText('複製失敗,請直接複製網址列的網址')
    expect(errors).toHaveLength(0)
  })
})

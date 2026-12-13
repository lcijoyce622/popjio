import { expect, test } from '@playwright/test'

test.describe('UI-02 頁首頁尾內容', () => {
  test('連結文字與 href 完全相等', async ({ page }) => {
    await page.goto('/')
    const header = page.locator('header')
    const footer = page.locator('footer')

    await expect(header.getByRole('link', { name: '揪學 Popjio 首頁' })).toHaveAttribute(
      'href',
      '/',
    )
    const entries: [string, string][] = [
      ['找老師', '/course'],
      ['徵模特', '/model'],
      ['找學生', '/seeking'],
      ['找空間', '/space'],
    ]
    for (const [text, href] of entries) {
      await expect(header.getByRole('link', { name: text })).toHaveAttribute('href', href)
    }
    await expect(header.getByRole('link', { name: '我的收藏' })).toHaveAttribute(
      'href',
      '/favorites',
    )
    await expect(footer.getByRole('link', { name: '免責聲明', exact: true })).toHaveAttribute(
      'href',
      '/disclaimer',
    )
    await expect(footer.getByRole('link', { name: '收錄與下架', exact: true })).toHaveAttribute(
      'href',
      '/about',
    )
  })
})

test.describe('UI-03 三種寬度外框', () => {
  for (const width of [375, 900, 1280]) {
    test(`寬 ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      const noOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      )
      expect(noOverflow).toBe(true)

      for (const text of ['找老師', '徵模特', '找學生', '找空間']) {
        const link = page.locator('header').getByRole('link', { name: text })
        await link.scrollIntoViewIfNeeded()
        expect(await link.isVisible()).toBe(true)
      }

      if (width === 375) {
        const overflowX = await page
          .locator('header nav')
          .evaluate((el) => getComputedStyle(el).overflowX)
        expect(overflowX).toBe('auto')
      }
    })
  }
})

test.describe('UI-04 主色與字型', () => {
  test('token 與標題字型', async ({ page }) => {
    await page.goto('/')
    const vars = await page.evaluate(() => {
      const cs = getComputedStyle(document.documentElement)
      return {
        pri: cs.getPropertyValue('--pri').trim().toLowerCase(),
        priText: cs.getPropertyValue('--pri-text').trim().toLowerCase(),
        ink: cs.getPropertyValue('--ink').trim().toLowerCase(),
      }
    })
    expect(vars.pri).toBe('#f0507f')
    expect(vars.priText).toBe('#bd2859')
    expect(vars.ink).toBe('#3b2030')

    const first = await page
      .locator('h1')
      .first()
      .evaluate((el) => getComputedStyle(el).fontFamily.split(',')[0]!.replace(/["']/g, '').trim())
    expect(first).toBe('Huninn')
  })
})

test.describe('UI-05 入口圖示與愛心顏色', () => {
  for (const [width, iconVisible] of [
    [1280, true],
    [900, false],
    [375, false],
  ] as const) {
    test(`寬 ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      const nav = page.getByRole('navigation', { name: '四個入口', exact: true })
      for (const name of ['找老師', '徵模特', '找學生', '找空間']) {
        const icon = nav.getByRole('link', { name }).locator('svg')
        await expect(icon).toHaveCount(1)
        expect(await icon.isVisible()).toBe(iconVisible)
      }
      const heart = page.getByRole('link', { name: '我的收藏' }).locator('svg')
      expect(await heart.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(240, 80, 127)')
    })
  }
})

test.describe('UI-07 頁首選單到得了免責與收錄說明(需求 9)', () => {
  for (const width of [375, 1280]) {
    test(`寬 ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/')
      const button = page.locator('header').getByRole('button', { name: '更多' })
      await button.click()
      const menu = page.locator('header .menu')
      await expect(menu.getByRole('link', { name: '收錄與下架', exact: true })).toHaveAttribute(
        'href',
        '/about',
      )
      await expect(menu.getByRole('link', { name: '免責聲明', exact: true })).toHaveAttribute(
        'href',
        '/disclaimer',
      )
      await page.keyboard.press('Escape')
      await expect(menu).toBeHidden()
      expect(await button.evaluate((el) => el === document.activeElement)).toBe(true)
    })
  }
})

test.describe('UI-08 頁尾網站最後更新(AC-16)', () => {
  test('等於 builtAt 的台北時間', async ({ page, request }) => {
    const { builtAt } = (await (await request.get('/data/listings.json')).json()) as {
      builtAt: string
    }
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Taipei',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
        .formatToParts(new Date(builtAt))
        .map((p) => [p.type, p.value]),
    )
    const expected = `網站最後更新:${parts.month}/${parts.day} ${parts.hour}:${parts.minute}`
    await page.goto('/')
    await expect(page.locator('footer').getByText(/^網站最後更新:/)).toHaveText(expected)
  })
})

test.describe('UI-18 手機按鈕可點範圍至少 44px', () => {
  test('寬 375', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/')
    const targets = {
      入口分頁: page.locator('nav.entries a').first(),
      篩選標籤: page.locator('.chip').first(),
      圖示按鈕: page.locator('.iconbtn').first(),
      頁尾連結: page.locator('footer .linkbtn').first(),
    }
    for (const [name, el] of Object.entries(targets)) {
      const height = await el.evaluate((node) =>
        parseFloat(getComputedStyle(node, '::after').height),
      )
      expect(height, name).toBeGreaterThanOrEqual(44)
    }
  })
})

test.describe('UI-19 頁首入口筆數', () => {
  test('每個入口後面的數字等於資料檔裡該類型的筆數', async ({ page, request }) => {
    const { items } = (await (await request.get('/data/listings.json')).json()) as {
      items: { type: string }[]
    }
    await page.goto('/')
    const nav = page.getByRole('navigation', { name: '四個入口', exact: true })
    for (const [type, name] of [
      ['course', '找老師'],
      ['model', '徵模特'],
      ['seeking', '找學生'],
      ['space', '找空間'],
    ]) {
      const expected = String(items.filter((i) => i.type === type).length)
      await expect(nav.getByRole('link', { name }).locator('.count')).toHaveText(expected)
    }
  })
})

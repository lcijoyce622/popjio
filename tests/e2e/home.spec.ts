import { expect, test, type Page } from '@playwright/test'

const cards = (page: Page) => page.locator('article.post')

async function cardHrefs(page: Page): Promise<string[]> {
  return cards(page)
    .locator('a[href^="/p/"]')
    .evaluateAll((els) => els.map((el) => el.getAttribute('href')!))
}

test.describe('UI-01 手機首頁四個入口與區塊(AC-1)', () => {
  test('寬 375', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/')
    const bubbles = page.locator('.bubbles')
    const widths: Record<string, number> = {}
    for (const [name, href] of [
      ['我想學', '/course'],
      ['徵模特', '/model'],
      ['有人想學', '/seeking'],
      ['找空間', '/space'],
    ] as const) {
      const link = bubbles.getByRole('link', { name })
      await expect(link).toHaveAttribute('href', href)
      widths[name] = await link.evaluate((el) => el.getBoundingClientRect().width)
    }
    for (const name of ['徵模特', '有人想學', '找空間']) {
      expect(widths['我想學']).toBeGreaterThan(widths[name]!)
    }
    await expect(page.getByText(/^本週更新於 /)).toBeVisible()
    await expect(cards(page)).toHaveCount(3)
    await expect(
      page.locator('main').getByRole('link', { name: '看完整免責聲明' }),
    ).toHaveAttribute('href', '/disclaimer')
  })
})

test.describe('UI-02 本週新收錄是最新三則(AC-1)', () => {
  test('依序 LIST001、SAMPLE01、LIST002', async ({ page }) => {
    await page.goto('/')
    expect(await cardHrefs(page)).toEqual(['/p/LIST001', '/p/SAMPLE01', '/p/LIST002'])
  })
})

test.describe('UI-03 依類別逛連到篩好的列表(AC-1)', () => {
  test('點美睫', async ({ page }) => {
    await page.goto('/')
    await page.locator('.browse').getByRole('link', { name: '美睫' }).click()
    await expect(page).toHaveURL(/\/course\?cat=lash$/)
    await expect(
      page.locator('.filters').getByRole('button', { name: '美睫', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true')
  })
})

test.describe('UI-09 關掉 JavaScript 也看得到卡片(AC-14)', () => {
  test('首頁與 /course', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto('/')
    await expect(cards(page)).toHaveCount(3)
    await page.goto('/course')
    await expect(cards(page)).toHaveCount(20)
    await expect(cards(page).first()).toContainText('範例:第 001 則課程')
    await context.close()
  })
})

test.describe('UI-10 字級與三種寬度排法(AC-15)', () => {
  for (const [width, height, hero, title, cols] of [
    [1280, 800, '36px', '24px', 3],
    [768, 1024, null, null, 2],
    [375, 812, '30px', '20px', 1],
  ] as const) {
    test(`寬 ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      if (hero) {
        await page.goto('/')
        expect(await page.locator('main h1').evaluate((el) => getComputedStyle(el).fontSize)).toBe(
          hero,
        )
      }
      await page.goto('/course')
      if (title) {
        expect(await page.locator('main h1').evaluate((el) => getComputedStyle(el).fontSize)).toBe(
          title,
        )
      }
      const tops = await cards(page).evaluateAll((els) =>
        els.map((el) => Math.round(el.getBoundingClientRect().top)),
      )
      expect(tops.filter((t) => t === tops[0]).length).toBe(cols)
      // 篩選列:平板、電腦搜尋與縣市同一排;手機各占一排
      const searchTop = await page
        .getByRole('searchbox', { name: '搜尋關鍵字' })
        .evaluate((el) => Math.round(el.getBoundingClientRect().top))
      const countyTop = await page
        .getByRole('combobox', { name: '縣市' })
        .evaluate((el) => Math.round(el.getBoundingClientRect().top))
      if (width >= 768) expect(countyTop).toBe(searchTop)
      else expect(countyTop).toBeGreaterThan(searchTop)
      // 標題在篩選列下面,「共 N 則」跟標題同一行
      const titleBox = await page.locator('main h1').boundingBox()
      const countBox = await page.getByText(/共 \d+ 則/).boundingBox()
      expect(titleBox!.y).toBeGreaterThan(searchTop)
      expect(
        Math.abs(countBox!.y + countBox!.height - (titleBox!.y + titleBox!.height)),
      ).toBeLessThan(8)
    })
  }
})

test.describe('UI-11 每頁只帶自己需要的資料(作法選擇)', () => {
  test('/model 與首頁的資料', async ({ request }) => {
    const model = await (await request.get('/model/_payload.json')).text()
    for (const id of ['SAMPLE02', 'SAMPLE08', 'LIST050']) expect(model).toContain(id)
    for (const id of ['LIST003', 'SAMPLE04']) expect(model).not.toContain(id)

    const home = await (await request.get('/_payload.json')).text()
    for (const id of ['LIST001', 'SAMPLE01', 'LIST002']) expect(home).toContain(id)
    for (const id of ['LIST003', 'SAMPLE04']) expect(home).not.toContain(id)
  })
})

test.describe('UI-12 網址不會被補上結尾斜線(AC-3)', () => {
  test('/course 直接 200', async ({ request }) => {
    const res = await request.get('/course', { maxRedirects: 0 })
    expect(res.status()).toBe(200)
  })
})

test.describe('ERR-07 首頁資料下載失敗(AC-13)', () => {
  test('從 /course 點 logo 回首頁,資料讀不到', async ({ page }) => {
    await page.goto('/course')
    await expect(cards(page).first()).toBeVisible()
    await page.route('**/_payload.json*', (r) => r.abort())
    await page.route('**/data/listings.json', (r) => r.abort())
    await page.getByRole('link', { name: '揪學 Popjio 首頁' }).click()
    await expect(page.locator('svg.psad')).toBeVisible()
    await expect(page.getByText('資料暫時讀不到')).toBeVisible()
    await expect(page.getByRole('button', { name: '重新整理' })).toBeVisible()
  })
})

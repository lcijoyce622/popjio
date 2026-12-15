import { buildOnly, expect, test, type Page } from './helpers/test'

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
      ['找老師', '/course'],
      ['徵模特', '/model'],
      ['找學生', '/seeking'],
      ['找空間', '/space'],
    ] as const) {
      const link = bubbles.getByRole('link', { name })
      await expect(link).toHaveAttribute('href', href)
      widths[name] = await link.evaluate((el) => el.getBoundingClientRect().width)
    }
    for (const name of ['徵模特', '找學生', '找空間']) {
      expect(widths['找老師']).toBeGreaterThan(widths[name]!)
    }
    for (const name of ['找老師', '徵模特', '找學生', '找空間']) {
      await expect(bubbles.getByRole('link', { name }).locator('svg')).toHaveCount(1)
    }
    await expect(
      bubbles.getByRole('link', { name: '找學生' }).getByText('老師看這裡', { exact: true }),
    ).toBeVisible()
    await expect(page.getByText(/^本週更新於 /)).toBeVisible()
    await expect(page.getByText(/^本週更新於 /)).toContainText('每週一更新')
    await expect(cards(page)).toHaveCount(4)
    await expect(
      page.locator('main').getByRole('link', { name: '看完整免責聲明' }),
    ).toHaveAttribute('href', '/disclaimer')
  })
})

test.describe('UI-02 本週新收錄是四種各最新一則(AC-1)', () => {
  test('依序找老師、徵模特、找學生、找空間', async ({ page }) => {
    await page.goto('/')
    expect(await cardHrefs(page)).toEqual([
      '/p/LIST001',
      '/p/LIST050',
      '/p/SAMPLE03',
      '/p/SAMPLE04',
    ])
    // 電腦寬度四張卡片排同一排
    const tops = await cards(page).evaluateAll((els) =>
      els.map((el) => Math.round(el.getBoundingClientRect().top)),
    )
    expect(new Set(tops).size).toBe(1)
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
    await expect(cards(page)).toHaveCount(4)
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
      // 縣市下拉:不用瀏覽器內建箭頭,換站內箭頭並留右邊空間
      const select = await page.getByRole('combobox', { name: '縣市' }).evaluate((el) => {
        const cs = getComputedStyle(el)
        return {
          appearance: cs.appearance,
          pr: parseFloat(cs.paddingRight),
          bg: cs.backgroundImage,
        }
      })
      expect(select.appearance).toBe('none')
      expect(select.pr).toBeGreaterThanOrEqual(40)
      expect(select.bg).toContain('svg')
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
    for (const id of ['LIST001', 'LIST050', 'SAMPLE03', 'SAMPLE04']) expect(home).toContain(id)
    for (const id of ['LIST003', 'SAMPLE01', 'SAMPLE02']) expect(home).not.toContain(id)
  })
})

test.describe('UI-12 網址不會被補上結尾斜線(AC-3)', () => {
  buildOnly()
  test('/course 直接 200', async ({ request }) => {
    const res = await request.get('/course', { maxRedirects: 0 })
    expect(res.status()).toBe(200)
  })
})

test.describe('ERR-07 首頁資料下載失敗(AC-13)', () => {
  test('從 /course 點 logo 回首頁,資料讀不到', async ({ page }) => {
    // 首頁資料要在打開列表頁之前就擋:列表頁的 logo 連結會先預先下載首頁資料,晚擋就可能拿到已下載的那份
    await page.route(/\/_payload\.json(\?.*)?$/, (r) =>
      new URL(r.request().url()).pathname === '/_payload.json' ? r.abort() : r.continue(),
    )
    await page.goto('/course')
    await expect(cards(page).first()).toBeVisible()
    await page.route('**/data/listings.json', (r) => r.abort())
    await page.getByRole('link', { name: '揪學 Popjio 首頁' }).click()
    await expect(page.locator('svg.psad')).toBeVisible()
    await expect(page.getByText('資料暫時讀不到')).toBeVisible()
    await expect(page.getByRole('button', { name: '重新整理' })).toBeVisible()
  })
})

test.describe('UI-16 首頁泡泡滑過回饋(使用者要求)', () => {
  test('寬 1280 滑過找老師放大', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    const bubble = page.locator('.bubbles').getByRole('link', { name: '找老師' })
    await bubble.hover({ force: true })
    await expect.poll(() => bubble.evaluate((el) => getComputedStyle(el).scale)).toBe('1.06')
    // 顏色漸變:變亮且有過渡,不是瞬間切換
    const look = await bubble.evaluate((el) => {
      const cs = getComputedStyle(el)
      return { filter: cs.filter, transition: cs.transitionProperty }
    })
    expect(look.filter).toBe('brightness(1.06)')
    expect(look.transition).toContain('filter')
  })
})

test.describe('UI-22 首頁大圖類別圖示背景(使用者要求)', () => {
  test('hero 底紋是類別圖示磁磚,手機磁磚較小', async ({ page }) => {
    const look = () =>
      page.locator('section.hero').evaluate((el) => {
        const s = getComputedStyle(el, '::before')
        return { image: decodeURIComponent(s.backgroundImage), size: s.backgroundSize }
      })
    await page.goto('/')
    const desktop = await look()
    expect(desktop.image).toContain('data:image/svg+xml')
    // 美甲圖示的第一段線條
    expect(desktop.image).toContain('M20.0 16.2L15.1 11.2')
    expect(desktop.size).toBe('260px 260px')

    await page.setViewportSize({ width: 375, height: 812 })
    await expect.poll(async () => (await look()).size).toBe('160px 160px')
  })
})

test.describe('E2E-11 首頁「依類別逛」下方有刊登那一行,按鈕開自助刊登表單(AC-15)', () => {
  test('/', async ({ page }) => {
    await page.goto('/')
    const browse = page.locator('.browse')
    await expect(browse).toContainText('你也在招生、徵模特或出租空間？')
    const go = browse.getByRole('link', { name: '免費刊登' })
    await expect(go).toHaveAttribute('href', 'https://docs.google.com/forms/d/e/TEST-POST/viewform')
    await expect(go).toHaveAttribute('target', '_blank')
    await expect(go).toHaveAttribute('rel', /noopener/)
    await expect(browse.locator('svg.plogo.idle')).toHaveCount(1)
  })
})

test.describe('E2E-12 手機版刊登那一行:logo 與文字同一行、按鈕在下一行、置中、不超出畫面(AC-17)', () => {
  test('寬 390', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    const cta = page.locator('.post-cta')
    const logo = (await cta.locator('svg.plogo').boundingBox())!
    const ask = (await cta.getByText('你也在招生、徵模特或出租空間？').boundingBox())!
    const btn = (await cta.getByRole('link', { name: '免費刊登' }).boundingBox())!
    const browse = (await page.locator('.browse').boundingBox())!
    expect(logo.y).toBeLessThan(ask.y + ask.height)
    expect(ask.y).toBeLessThan(logo.y + logo.height)
    expect(btn.y).toBeGreaterThanOrEqual(ask.y + ask.height)
    expect(Math.abs(btn.x + btn.width / 2 - (browse.x + browse.width / 2))).toBeLessThanOrEqual(2)
    expect(btn.x + btn.width).toBeLessThanOrEqual(390)
  })
})

test.describe('E2E-13 P 會動、減少動態效果時不動(AC-18)', () => {
  test('/', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const ball = page.locator('.browse .idle .pb')
    expect(await ball.evaluate((el) => getComputedStyle(el).animationName)).not.toBe('none')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.reload()
    expect(await ball.evaluate((el) => getComputedStyle(el).animationName)).toBe('none')
  })
})

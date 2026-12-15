import fs from 'node:fs'
import path from 'node:path'
import { unflatten } from 'devalue'
import { buildOnly, expect, STORAGE_BLOCKED_IN_DEV, test, type Page } from './helpers/test'
import { mockThreads } from './helpers/threads'

// 範例資料的組成見 .git/task/T-004/brief.md「測試資料」;e2e 的 Threads 一律攔截,不打真的網路
const OUTPUT = path.resolve('.output/public')
const LEAVE_TITLE = '要離開揪學了,小心詐騙'
const MAIN_BUTTON = '看原貼文,在 Threads 聯絡對方'

function taipeiDate(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

function shiftDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

const headBadges = (page: Page) => page.locator('.post-card .head .badge:not(.info)')
const infoTags = (page: Page) => page.locator('.post-card .head .badge.info')

const embedFrame = (page: Page) => page.locator('.embed-box iframe')
const contactButtons = (page: Page) => page.locator('.contact a.btn')
const cards = (page: Page) => page.locator('article.post')

const SELF_BASE = {
  source: 'self',
  type: 'course',
  subtype: 'class',
  categories: ['nail'],
  county: 'taipei',
  district: null,
  permalink: null as string | null,
  fee: null,
  isOrg: false,
  listedAt: '2026-12-11',
  postedOn: '2026-12-11',
  images: [] as { src: string; width: number; height: number }[],
}

type ExtraListing = typeof SELF_BASE & {
  id: string
  excerpt: string
  threads: string | null
  ig: string | null
}

// 攔截 /data/listings.json,讀真回應後把自造的刊登加進去(這些網址沒有預先產生)
async function addListings(page: Page, getItems: () => ExtraListing[]) {
  await page.route('**/data/listings.json', async (route) => {
    const response = await route.fetch()
    const body = (await response.json()) as { items: unknown[] }
    body.items.push(...getItems())
    await route.fulfill({ response, json: body })
  })
}

const selfListing = (over: Partial<ExtraListing> & { id: string }): ExtraListing => ({
  ...SELF_BASE,
  excerpt: '週末美甲體驗課,材料費另計,歡迎私訊詢問',
  threads: 'self.tester',
  ig: null,
  ...over,
})

test.describe('UI-01 整理的貼文:嵌入與各欄位(AC-1)', () => {
  test('/p/SAMPLE01', async ({ page }, testInfo) => {
    await mockThreads(page)
    await page.goto('/p/SAMPLE01')
    // 2026-12-15 起拿掉提醒行,改在貼文上蓋保護層:點貼文先跳離站提醒(使用者決定)
    await expect(page.locator('.embed-note')).toHaveCount(0)
    await expect(
      page.getByRole('button', { name: '到 Threads 看原貼文', exact: true }),
    ).toBeVisible()
    await expect(embedFrame(page)).toBeVisible()
    expect(await embedFrame(page).evaluate((el) => (el as HTMLElement).offsetHeight)).toBe(300)

    await expect(headBadges(page)).toHaveText(['新', '課程', '美甲', '美睫'])
    await expect(infoTags(page)).toHaveText(['臺北市大安區', '整理自 Threads'])
    // 右下角是發文日(整理的貼文 = 收錄日,範例資料是昨天;使用者決定 2026-12-15)
    const yesterday = shiftDays(taipeiDate(new Date()), -1).replaceAll('-', '/')
    await expect(page.locator('.post-card .posted')).toHaveText(yesterday)
    await expect(page.locator('.post-card')).not.toContainText('天前收錄')
    await expect(page.locator('.post-card .fee')).toHaveText('每堂 1,200 元')
    await page.screenshot({ path: testInfo.outputPath('UI-01.png'), fullPage: true })
  })
})

test.describe('UI-11 貼文載入中先顯示開頭一小段與「貼文載入中…」(T-004 使用者決定)', () => {
  test('/p/SAMPLE01', async ({ page }) => {
    const threads = await mockThreads(page, 'zero')
    await page.goto('/p/SAMPLE01')
    const loading = page.locator('.embed-loading')
    await expect(loading).toBeVisible()
    await expect(loading).toContainText('貼文載入中…')
    await expect(loading).toContainText('範例:新手美甲小班')
    await threads.set('ok')
    await page.reload()
    await expect(embedFrame(page)).toBeVisible()
    await expect(loading).toBeHidden()
  })
})

test.describe('UI-02 沒寫費用就沒有費用欄(需求 1)', () => {
  test('/p/SAMPLE03', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/p/SAMPLE03')
    await expect(headBadges(page).first()).toBeVisible()
    await expect(page.locator('.post-card .fee')).toHaveCount(0)
  })
})

test.describe('UI-03 自助刊登:本人說明、沒有嵌入(AC-2)', () => {
  buildOnly()
  test('/p/S-20261211-153045', async ({ page }) => {
    const embedRequests: string[] = []
    page.on('request', (req) => {
      if (req.url().includes('embed.js')) embedRequests.push(req.url())
    })
    await mockThreads(page)
    const excerpt = '週末美甲體驗課,材料費另計,歡迎私訊詢問'
    await addListings(page, () => [selfListing({ id: 'S-20261211-153045', excerpt })])
    await page.goto('/p/S-20261211-153045')
    const self = page.locator('section.self')
    await expect(self).toBeVisible()
    await expect(self).toContainText(excerpt)
    await expect(infoTags(page)).toContainText(['自助刊登'])
    await expect(page.locator('blockquote.text-post-media')).toHaveCount(0)
    // 沒附貼文:沒有按鈕,帳號在卡片底部(使用者決定,2026-12-15)
    await expect(page.getByRole('link', { name: 'Threads 帳號 self.tester' })).toBeVisible()
    await expect(contactButtons(page)).toHaveCount(0)
    expect(embedRequests.join(',')).not.toContain('embed.js')
  })
})

test.describe('UI-04 聯絡:看原貼文按鈕+卡片底部帳號(AC-1、需求 5;2026-12-15 改)', () => {
  test('/p/SAMPLE02', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/p/SAMPLE02')
    const accounts = page.locator('.card-foot .accounts a')
    await expect(accounts).toHaveCount(2)
    await expect(page.getByRole('link', { name: 'Threads 帳號 sample.model' })).toHaveAttribute(
      'href',
      'https://www.threads.com/@sample.model',
    )
    await expect(page.getByRole('link', { name: 'IG 帳號 sample.model.ig' })).toHaveAttribute(
      'href',
      'https://www.instagram.com/sample.model.ig/',
    )
    await expect(accounts.locator('img, svg')).toHaveCount(2)
    await expect(contactButtons(page)).toHaveCount(1)
    await expect(contactButtons(page)).toHaveText([MAIN_BUTTON])
  })
})

test.describe('UI-05 詐騙警語與免責連結(需求 6)', () => {
  test('/p/SAMPLE01', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/p/SAMPLE01')
    const warn = page.locator('section.warn')
    await expect(warn.getByText('小心詐騙,聯絡前先看')).toBeVisible()
    await expect(warn.locator('li')).toHaveCount(5)
    await expect(warn.getByRole('link', { name: '看完整免責聲明' })).toHaveAttribute(
      'href',
      '/disclaimer',
    )
  })
})

test.describe('UI-08 不收錄標記(AC-10)', () => {
  test('原始碼有 noindex', async ({ page }) => {
    const html = fs.readFileSync(path.join(OUTPUT, 'p/SAMPLE01.html'), 'utf8')
    expect(html).toContain('<meta name="robots" content="noindex, nofollow">')
    await mockThreads(page)
    await page.goto('/p/SAMPLE01')
    await expect(page.locator('section.warn')).toBeVisible()
  })
})

// T-017:卡片右上角「⋯」三項,開下架與檢舉表單並預填;e2e 帶測試用表單網址,siteUrl 用預設 https://popjio.com
const MORE_LABEL = '這則的更多選項'
const REPORT_BASE = 'https://docs.google.com/forms/d/e/TEST-REPORT/viewform'
const ENTRY_TYPE = 'entry.912360268'
const ENTRY_LISTING = 'entry.1338877597'
const MORE_ITEMS = [
  ['檢舉這則內容', '檢舉不當內容或疑似詐騙'],
  ['申請下架這則', '下架我的貼文'],
  ['申請修改這則', '修改我的貼文'],
] as const
const moreButton = (page: Page) =>
  page.locator('.card-actions').getByRole('button', { name: MORE_LABEL })

async function expectMoreMenu(page: Page, id: string) {
  await moreButton(page).click()
  const links = page.locator('#detail-more-menu a')
  await expect(links).toHaveText(MORE_ITEMS.map(([label]) => label))
  for (const [i, [, type]] of MORE_ITEMS.entries()) {
    const link = links.nth(i)
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', /noopener/)
    const url = new URL((await link.getAttribute('href'))!)
    expect(`${url.origin}${url.pathname}`).toBe(REPORT_BASE)
    expect(url.searchParams.get(ENTRY_TYPE)).toBe(type)
    expect(url.searchParams.get(ENTRY_LISTING)).toBe(`https://popjio.com/p/${id}`)
  }
}

test.describe('E2E-01 詳情頁右上角三個點有三項,各自預填(AC-2、AC-5)', () => {
  test('SAMPLE01', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/p/SAMPLE01')
    await expectMoreMenu(page, 'SAMPLE01')
  })
})

test.describe('E2E-02 三顆按鈕的順序是分享、收藏、更多', () => {
  test('SAMPLE01', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/p/SAMPLE01')
    const labels = await page
      .locator('.card-actions button')
      .evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')))
    expect(labels).toEqual(['分享', '收藏', MORE_LABEL])
  })
})

test.describe('E2E-03 詐騙提醒下方的小字連結拿掉(需求 4)', () => {
  test('SAMPLE01', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/p/SAMPLE01')
    await expect(page.locator('section.warn')).toBeVisible()
    await expect(page.getByRole('link', { name: '檢舉／這是我的貼文,申請下架' })).toHaveCount(0)
    await expect(page.locator('.report')).toHaveCount(0)
  })
})

test.describe('E2E-04 選單 Esc 關閉、焦點回按鈕;點外面關閉', () => {
  test('SAMPLE01', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/p/SAMPLE01')
    const button = moreButton(page)
    const menu = page.locator('#detail-more-menu')
    await button.click()
    await expect(menu).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(button).toBeFocused()
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await button.click()
    await expect(menu).toBeVisible()
    await page.getByRole('heading', { name: '刊登內容' }).click()
    await expect(menu).toBeHidden()
  })
})

test.describe('E2E-05 點選單裡的項目後選單關閉、先跳提示框', () => {
  test('申請下架這則', async ({ page, context }) => {
    await mockThreads(page)
    await context.route('https://docs.google.com/**', (route) => route.abort())
    await page.goto('/p/SAMPLE01')
    await moreButton(page).click()
    await page.getByRole('link', { name: '申請下架這則' }).click()
    await expect(page.locator('#detail-more-menu')).toBeHidden()
    await expect(page.getByRole('dialog', { name: '要前往申請表單' })).toBeVisible()
  })
})

test.describe('E2E-18 「⋯」三項先跳提示框,前往後帶入預填(AC-20)', () => {
  test('檢舉這則內容 → 前往表單', async ({ page, context }) => {
    await mockThreads(page)
    await context.route('https://docs.google.com/**', (route) => route.abort())
    await page.goto('/p/SAMPLE01')
    await moreButton(page).click()
    await page.getByRole('link', { name: '檢舉這則內容' }).click()
    const dialog = page.getByRole('dialog', { name: '要前往申請表單' })
    await expect(dialog).toBeVisible()
    // 測試裡擋掉 Google,新分頁停在空白頁;改讀它送出的網址
    const [request] = await Promise.all([
      context.waitForEvent('request', (r) => r.url().startsWith('https://docs.google.com/')),
      dialog.getByRole('button', { name: '前往表單' }).click(),
    ])
    const url = new URL(request.url())
    expect(url.searchParams.get('entry.912360268')).toBe('檢舉不當內容或疑似詐騙')
    expect(url.searchParams.get('entry.1338877597')).toBe('https://popjio.com/p/SAMPLE01')
    await expect(dialog).toBeHidden()
  })

  test('先不要 → 不開新分頁、焦點回到「⋯」', async ({ page, context }) => {
    await mockThreads(page)
    await page.goto('/p/SAMPLE01')
    await moreButton(page).click()
    await page.getByRole('link', { name: '申請修改這則' }).click()
    const dialog = page.getByRole('dialog', { name: '要前往申請表單' })
    await expect(dialog).toBeVisible()
    const pagesBefore = context.pages().length
    await dialog.getByRole('button', { name: '先不要' }).click()
    await expect(dialog).toBeHidden()
    expect(context.pages().length).toBe(pagesBefore)
    await expect(moreButton(page)).toBeFocused()
  })
})

test.describe('E2E-06 手機版標籤不被三顆按鈕壓到(AC-12)', () => {
  test('寬 360,SAMPLE01', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await mockThreads(page)
    await page.goto('/p/SAMPLE01')
    const actions = (await page.locator('.card-actions').boundingBox())!
    const tags = page.locator('.fields .tags > *')
    const count = await tags.count()
    let sameRow = 0
    for (let i = 0; i < count; i++) {
      const box = (await tags.nth(i).boundingBox())!
      const overlapsRow = box.y < actions.y + actions.height && box.y + box.height > actions.y
      if (!overlapsRow) continue
      sameRow++
      expect(box.x + box.width).toBeLessThanOrEqual(actions.x)
    }
    expect(sameRow).toBeGreaterThan(0)
  })
})

test.describe('E2E-07 自助刊登那則也有三個點', () => {
  test('S-20260920-090000', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/p/S-20260920-090000')
    await expectMoreMenu(page, 'S-20260920-090000')
  })
})

test.describe('E2E-10 離站提醒的文字指向右上角「⋯」', () => {
  test('SAMPLE01', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/p/SAMPLE01')
    await page.evaluate(() => localStorage.clear())
    await page.getByRole('link', { name: MAIN_BUTTON }).click()
    const dialog = page.getByRole('dialog', { name: LEAVE_TITLE })
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('回來按右上角「⋯」檢舉')
    await expect(dialog).not.toContainText('按「檢舉」')
  })
})

test.describe('UI-09 詳情頁只帶一則資料(效能、AC-1)', () => {
  buildOnly()
  test('SAMPLE01 的 _payload.json', () => {
    const raw = fs.readFileSync(path.join(OUTPUT, 'p/SAMPLE01/_payload.json'), 'utf8')
    const payload = unflatten(JSON.parse(raw), { ShallowReactive: (v: unknown) => v }) as {
      data: Record<string, { item: { id: string } }>
    }
    expect(payload.data['listing:SAMPLE01']!.item.id).toBe('SAMPLE01')
    expect(raw).not.toContain('SAMPLE02')
  })
})

test.describe('STATE-01 讀資料狀態(規格:錯誤)', () => {
  test('從列表點進 /p/LIST001,資料下載失敗', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/course')
    await expect(cards(page).first()).toBeVisible()
    await page.route('**/p/LIST001/_payload.json*', (route) => route.fulfill({ status: 500 }))
    await page.route('**/data/listings.json', (route) => route.fulfill({ status: 500 }))
    await cards(page).locator('a[href="/p/LIST001"]').click()
    await expect(page.getByText('資料暫時讀不到', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '重新整理' })).toBeVisible()
  })
})

test.describe('STATE-02 每一則上架的都有產生詳情頁(AC-1)', () => {
  buildOnly()
  test('逐一檢查 .output/public/p', () => {
    const body = JSON.parse(fs.readFileSync(path.join(OUTPUT, 'data/listings.json'), 'utf8')) as {
      items: { id: string }[]
    }
    expect(body.items.length).toBeGreaterThan(0)
    for (const { id } of body.items) {
      expect(fs.existsSync(path.join(OUTPUT, `p/${id}.html`)), id).toBe(true)
    }
    expect(fs.existsSync(path.join(OUTPUT, 'p/SAMPLE05.html'))).toBe(false)
  })
})

test.describe('ACT-01 詳情來回五次,每次嵌入都顯示(AC-3)', () => {
  test('LIST001 ~ LIST005', async ({ page }) => {
    const threads = await mockThreads(page)
    await page.goto('/course')
    await expect(cards(page).first()).toBeVisible()
    for (const id of ['LIST001', 'LIST002', 'LIST003', 'LIST004', 'LIST005']) {
      await cards(page).locator(`a[href="/p/${id}"]`).click()
      await expect(page).toHaveURL(new RegExp(`/p/${id}$`))
      await expect
        .poll(() => embedFrame(page).evaluate((el) => (el as HTMLElement).offsetHeight))
        .toBe(300)
      await page.goBack()
      await expect(page).toHaveURL(/\/course$/)
      await expect(cards(page).first()).toBeVisible()
    }
    expect(threads.embedRequests()).toBe(1)
  })
})

test.describe('ACT-02 擋掉 Threads → 8 秒後換備用內容,按重新載入會再試(AC-4)', () => {
  test('等、重新載入、再擋一次', async ({ page }) => {
    test.setTimeout(60_000)
    const threads = await mockThreads(page, 'block')
    const failTitle = page.getByText('Threads 的貼文暫時顯示不出來')
    await page.goto('/p/SAMPLE01')
    // 1. 7 秒時還沒有備用內容,之後 2 秒內出現
    await page.waitForTimeout(7000)
    await expect(failTitle).toBeHidden()
    await expect(failTitle).toBeVisible({ timeout: 2000 })
    await expect(page.locator('.embedfail')).toContainText(
      '範例:新手美甲小班,一班四人,零基礎可報名',
    )
    await expect(page.getByRole('link', { name: MAIN_BUTTON })).toBeVisible()
    await expect(page.locator('section.warn')).toBeVisible()
    await expect(
      page.getByRole('button', { name: '到 Threads 看原貼文', exact: true }),
    ).toHaveCount(0)

    // 2、3. 放行、按重新載入
    await threads.set('ok')
    await page.getByRole('button', { name: '重新載入' }).click()
    await expect
      .poll(() => embedFrame(page).evaluate((el) => (el as HTMLElement).offsetHeight))
      .toBe(300)

    // 4. 再擋一次、重新打開頁面
    await threads.set('block')
    await page.goto('/p/SAMPLE01')
    await expect(failTitle).toBeVisible({ timeout: 12_000 })
    const openOriginal = page.getByRole('button', { name: '直接到 Threads 看原貼文' })
    await openOriginal.click()
    await expect(page.getByRole('dialog', { name: LEAVE_TITLE })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(openOriginal).toBeFocused()
  })
})

test.describe('ACT-03 今天第一次按「看原貼文」→ 提醒 → 確認開新分頁(AC-5)', () => {
  test('SAMPLE01', async ({ page, context }) => {
    await mockThreads(context)
    let opened = 0
    context.on('page', () => opened++)
    await page.goto('/p/SAMPLE01')
    await page.evaluate(() => localStorage.clear())
    await page.getByRole('link', { name: MAIN_BUTTON }).click()
    await expect(page.getByRole('dialog', { name: LEAVE_TITLE })).toBeVisible()
    expect(opened).toBe(0)
    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      page.getByRole('button', { name: '我知道了,前往' }).click(),
    ])
    expect(popup.url()).toBe('https://www.threads.com/@sample.nail/post/SAMPLE01')
    expect(await page.evaluate(() => localStorage.getItem('popjio:leave-confirmed-on'))).toBe(
      taipeiDate(new Date()),
    )
  })
})

test.describe('ACT-11 點嵌入的貼文也先跳離站提醒(使用者決定,2026-12-15)', () => {
  test('SAMPLE01', async ({ page, context }) => {
    await mockThreads(context)
    let opened = 0
    context.on('page', () => opened++)
    await page.goto('/p/SAMPLE01')
    await page.evaluate(() => localStorage.clear())
    await expect(embedFrame(page)).toBeVisible()
    const cover = page.getByRole('button', { name: '到 Threads 看原貼文', exact: true })
    const frameBox = (await embedFrame(page).boundingBox())!
    const coverBox = (await cover.boundingBox())!
    expect(coverBox.width).toBeGreaterThanOrEqual(frameBox.width - 1)
    expect(coverBox.height).toBeGreaterThanOrEqual(frameBox.height - 1)
    // 點貼文正中間:蓋在上面的保護層收到點擊,不是 Threads 的畫面
    await page.mouse.click(frameBox.x + frameBox.width / 2, frameBox.y + frameBox.height / 2)
    await expect(page.getByRole('dialog', { name: LEAVE_TITLE })).toBeVisible()
    expect(opened).toBe(0)
    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      page.getByRole('button', { name: '我知道了,前往' }).click(),
    ])
    expect(popup.url()).toBe('https://www.threads.com/@sample.nail/post/SAMPLE01')
  })
})

test.describe('UI-12 自助刊登 5 張縮圖一排左右滑(使用者決定,2026-12-15)', () => {
  buildOnly()
  test('手機 375:一排、可滑、沒有捲軸;電腦拖曳不會誤開放大', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await mockThreads(page)
    const img = { src: '/images/self/S-20261001-160000-1.jpg', width: 1200, height: 800 }
    await addListings(page, () => [
      selfListing({
        id: 'S-20261212-100000',
        permalink: 'https://www.threads.com/@self.tester/post/FIVEIMG1',
        images: [img, img, img, img, img],
      }),
    ])
    await page.goto('/p/S-20261212-100000')
    const row = page.locator('section.self .thumbs')
    const thumbs = row.locator('.thumb')
    await expect(thumbs).toHaveCount(5)
    const tops = await thumbs.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top))
    expect(new Set(tops.map(Math.round)).size).toBe(1)
    const m = await row.evaluate((el) => ({
      scroll: el.scrollWidth,
      client: el.clientWidth,
      offsetH: el.offsetHeight,
      clientH: el.clientHeight,
    }))
    expect(m.scroll).toBeGreaterThan(m.client)
    expect(m.offsetH).toBe(m.clientH)
    // 滑鼠按住往左拖:往右捲、放開後不開放大視窗
    const box = (await row.boundingBox())!
    await page.mouse.move(box.x + box.width - 20, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + 40, box.y + box.height / 2, { steps: 8 })
    await page.mouse.up()
    await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBeGreaterThan(50)
    await expect(page.getByRole('dialog', { name: '刊登者附的圖片' })).toBeHidden()
    // 沒拖曳的單純點擊照樣放大
    await thumbs.nth(4).click()
    await expect(page.getByRole('dialog', { name: '刊登者附的圖片' })).toBeVisible()
    await expect(page.locator('.viewer .gallery-count')).toHaveText('5 / 5')
  })
})

test.describe('ACT-04 同一天直接前往、隔天又跳(AC-6)', () => {
  const setConfirmed = (page: Page, value: string) =>
    page.addInitScript((v) => localStorage.setItem('popjio:leave-confirmed-on', v), value)

  test('今天確認過:直接開新分頁', async ({ page, context }) => {
    await mockThreads(context)
    await setConfirmed(page, taipeiDate(new Date()))
    await page.goto('/p/SAMPLE01')
    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      page.getByRole('link', { name: 'Threads 帳號 sample.nail' }).click(),
    ])
    expect(popup.url()).toBe('https://www.threads.com/@sample.nail')
    await expect(page.getByRole('dialog')).toBeHidden()
  })

  test('昨天確認過:又出現提醒', async ({ page, context }) => {
    await mockThreads(context)
    await setConfirmed(page, shiftDays(taipeiDate(new Date()), -1))
    await page.goto('/p/SAMPLE01')
    await page.getByRole('link', { name: 'Threads 帳號 sample.nail' }).click()
    await expect(page.getByRole('dialog', { name: LEAVE_TITLE })).toBeVisible()
  })
})

test.describe('ACT-05 Esc 關閉、焦點回按鈕(AC-7)', () => {
  test('SAMPLE02 卡片底部的 IG 帳號', async ({ page, context }) => {
    await mockThreads(context)
    let opened = 0
    context.on('page', () => opened++)
    await page.goto('/p/SAMPLE02')
    const ig = page.getByRole('link', { name: 'IG 帳號 sample.model.ig' })
    await ig.click()
    await expect(page.getByRole('dialog', { name: LEAVE_TITLE })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(ig).toBeFocused()
    expect(opened).toBe(0)
  })
})

test.describe('ACT-10 鍵盤操作彈窗(規格:體驗)', () => {
  test('Tab、Enter、Shift+Tab', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/p/SAMPLE01')
    const main = page.getByRole('link', { name: MAIN_BUTTON })
    await expect(main).toBeVisible()
    for (let i = 0; i < 40; i++) {
      if (await main.evaluate((el) => el === document.activeElement)) break
      await page.keyboard.press('Tab')
    }
    await expect(main).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: '我知道了,前往' })).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(page.getByRole('button', { name: '先不要' })).toBeFocused()
    await page.keyboard.press('Tab')
    const outside = await page.evaluate(() => {
      const active = document.activeElement
      const dialog = document.querySelector('dialog')
      const mainEl = document.querySelector('main')
      return Boolean(mainEl?.contains(active) && !dialog?.contains(active))
    })
    expect(outside).toBe(false)
  })
})

test.describe('ERR-01 只擋貼文小視窗、程式載得到(AC-4)', () => {
  test('iframe 高度維持 0', async ({ page }) => {
    test.setTimeout(30_000)
    await mockThreads(page, 'zero')
    await page.goto('/p/SAMPLE01')
    await expect(page.getByText('Threads 的貼文暫時顯示不出來')).toBeVisible({ timeout: 12_000 })
  })
})

test.describe('ERR-02 離開詳情頁時嵌入計時器停掉(規格:狀態)', () => {
  test('擋 Threads,2 秒後回列表,檢查計時器已清掉', async ({ page }) => {
    const errors: Error[] = []
    page.on('pageerror', (e) => errors.push(e))
    // 記下嵌入檢查用的計時器(每 200 毫秒一次,EMBED_POLL_MS)還有幾個在跑
    await page.addInitScript(() => {
      const live = new Set<number>()
      const w = window as unknown as { __embedTimers: Set<number> }
      w.__embedTimers = live
      const origSet = window.setInterval.bind(window)
      const origClear = window.clearInterval.bind(window)
      window.setInterval = ((fn: TimerHandler, ms?: number, ...args: unknown[]) => {
        const id = origSet(fn, ms, ...args)
        if (ms === 200) live.add(id)
        return id
      }) as typeof window.setInterval
      window.clearInterval = ((id?: number) => {
        if (id !== undefined) live.delete(id)
        origClear(id)
      }) as typeof window.clearInterval
    })
    await mockThreads(page, 'block')
    await page.goto('/course')
    await expect(cards(page).first()).toBeVisible()
    await cards(page).locator('a[href="/p/SAMPLE01"]').click()
    await expect(page).toHaveURL(/\/p\/SAMPLE01$/)
    const timers = () =>
      page.evaluate(() => (window as unknown as { __embedTimers: Set<number> }).__embedTimers.size)
    await expect.poll(timers).toBe(1)
    await page.waitForTimeout(2000)
    await page.goBack()
    await expect(page).toHaveURL(/\/course$/)
    await expect.poll(timers, { timeout: 1000 }).toBe(0)
    expect(errors).toHaveLength(0)
  })
})

test.describe('ERR-03 瀏覽器儲存不能用(AC-5、規格:錯誤)', () => {
  test('localStorage 丟錯,照樣提醒、照樣開新分頁', async ({ page, context }) => {
    buildOnly(STORAGE_BLOCKED_IN_DEV)
    const errors: Error[] = []
    page.on('pageerror', (e) => errors.push(e))
    await mockThreads(context)
    await page.addInitScript(() => {
      Storage.prototype.getItem = () => {
        throw new Error('storage disabled')
      }
      Storage.prototype.setItem = () => {
        throw new Error('storage disabled')
      }
    })
    await page.goto('/p/SAMPLE01')
    await page.getByRole('link', { name: MAIN_BUTTON }).click()
    await expect(page.getByRole('dialog', { name: LEAVE_TITLE })).toBeVisible()
    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      page.getByRole('button', { name: '我知道了,前往' }).click(),
    ])
    expect(popup.url()).toBe('https://www.threads.com/@sample.nail/post/SAMPLE01')
    expect(errors).toHaveLength(0)
  })
})

test.describe('ERR-04 所有外部連結格式(AC-11、規格:安全)', () => {
  const FORMATS = [
    /^https:\/\/www\.threads\.com\/@[a-z0-9._]+\/post\/[A-Za-z0-9_-]+$/,
    /^https:\/\/www\.threads\.com\/@[a-z0-9._]+$/,
    /^https:\/\/www\.instagram\.com\/[a-z0-9._]+\/$/,
    // AC-11:設定提供的表單網址除外(e2e 帶的測試值,見 playwright.config.ts);
    // 詳情頁右上角「⋯」的三項會預填申請類型與是哪一則(T-017)
    /^https:\/\/docs\.google\.com\/forms\/d\/e\/TEST-REPORT\/viewform(\?usp=pp_url&entry\.\d+=[^&]+&entry\.\d+=[^&]+)?$/,
  ]

  async function expectLinksValid(page: Page) {
    // 選單裡的連結平常收著,打開後一起檢查
    await page.getByRole('button', { name: '這則的更多選項' }).click()
    const links = page.locator('main a[href^="http"]')
    await expect(links.first()).toBeVisible()
    const info = await links.evaluateAll((els) =>
      els.map((el) => ({
        href: el.getAttribute('href')!,
        target: el.getAttribute('target'),
        rel: el.getAttribute('rel') ?? '',
      })),
    )
    for (const link of info) {
      expect(
        FORMATS.some((f) => f.test(link.href)),
        link.href,
      ).toBe(true)
      expect(link.target).toBe('_blank')
      expect(link.rel).toContain('noopener')
    }
  }

  test('SAMPLE01、SAMPLE02', async ({ page }) => {
    await mockThreads(page)
    for (const id of ['SAMPLE01', 'SAMPLE02']) {
      await page.goto(`/p/${id}`)
      await expectLinksValid(page)
    }
  })

  test('自助刊登(有 Threads)、自助刊登(只有 IG)', async ({ page }) => {
    buildOnly()
    await mockThreads(page)
    await addListings(page, () => [
      selfListing({ id: 'S-20261211-153045' }),
      selfListing({ id: 'S-20261211-160000', threads: null, ig: 'only.ig' }),
    ])
    await page.goto('/p/S-20261211-153045')
    await expectLinksValid(page)
    await page.goto('/p/S-20261211-160000')
    await expectLinksValid(page)
    await expect(contactButtons(page)).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'IG 帳號 only.ig' })).toBeVisible()
  })
})

test.describe('ERR-05 自助說明裡的角括號照原樣顯示(規格:安全)', () => {
  buildOnly()
  test('excerpt 含 <b>', async ({ page }) => {
    await mockThreads(page)
    let excerpt = '一般文字測試文字十個字以上'
    await addListings(page, () => [selfListing({ id: 'S-20261211-153045', excerpt })])
    await page.goto('/p/S-20261211-153045')
    await expect(page.locator('section.self')).toContainText(excerpt)
    const before = await page.locator('main b').count()

    excerpt = '<b>粗體</b>測試文字十個字以上'
    await page.goto('/p/S-20261211-153045')
    await expect(page.locator('section.self')).toContainText('<b>粗體</b>')
    await expect(page.locator('main b')).toHaveCount(before)
  })
})

test.describe('REG-01 卡片連結(影響範圍:ListingCard.vue)', () => {
  test('/course 第一張卡片連到 /p/<該則 id>', async ({ page }) => {
    await page.goto('/course')
    await expect(cards(page).first().locator('a')).toHaveAttribute('href', '/p/LIST001')
  })
})

test.describe('REG-03 CSP 下詳情頁正常(影響範圍:scripts/csp-hash.mjs)', () => {
  buildOnly()
  test('/p/SAMPLE01 沒有 CSP 違規訊息', async ({ page }) => {
    const messages: string[] = []
    page.on('console', (msg) => messages.push(msg.text()))
    await mockThreads(page)
    await page.goto('/p/SAMPLE01')
    await expect(embedFrame(page)).toBeVisible()
    expect(messages.filter((m) => m.includes('Content Security Policy'))).toEqual([])
  })
})

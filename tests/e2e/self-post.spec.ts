import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { buildOnly, expect, test, type Page } from './helpers/test'
import { mockThreads } from './helpers/threads'

// 範例待審清單的組成見 .git/task/T-007/brief.md「測試資料」;id 由送出時間產生
const OUTPUT = path.resolve('.output/public')
const ID = {
  brokenImage: 'S-20261001-090000', // 第 2 列:只附 BROKENIMG1
  pending: 'S-20261001-093000', // 第 3 列:沒勾通過
  model: 'S-20261001-101500', // 第 4 列:徵模特、沒圖
  twoImages: 'S-20261001-110000', // 第 5 列:找空間、兩張圖
  rejected: 'S-20261001-130000', // 第 6 列:退回
  blocked: 'S-20261001-140000', // 第 7 列:排除名單
  phone: 'S-20261001-150000', // 第 8 列:說明含電話
  oneImage: 'S-20261001-160000', // 第 9 列:找學生、一張圖
  processedListed: 'S-20260920-090000', // 已處理 A:勾通過
  processedOff: 'S-20260921-090000', // 已處理 B:取消勾選
} as const

const card = (page: Page, id: string) =>
  page.locator('article.post').filter({ has: page.locator(`a[href="/p/${id}"]`) })
const metaContent = (html: string, name: string) =>
  html.match(new RegExp(`<meta[^>]*property="${name}"[^>]*content="([^"]*)"`))?.[1] ??
  html.match(new RegExp(`<meta[^>]*content="([^"]*)"[^>]*property="${name}"`))?.[1]

test.describe('E2E-01 通過的自助刊登出現在網站(AC-2)', () => {
  test('/model 的卡片與詳情', async ({ page, request }) => {
    await mockThreads(page)
    // 收錄日 = 通過日期(範例資料是 20 天前);列表卡片改版後不再顯示收錄天數,改看資料檔
    const approvedOn = new Date(Date.now() - 20 * 86_400_000).toLocaleDateString('en-CA', {
      timeZone: 'Asia/Taipei',
    })
    const data = await (await request.get('/data/listings.json')).json()
    const item = data.items.find((i: { id: string }) => i.id === ID.model)
    expect(item.listedAt).toBe(approvedOn)
    await page.goto('/model')
    // 卡片底部:帳號與發文日(送出表單那天,AC-16)
    // E2E-19(T-017):帳號前面有官方標誌,不帶 @
    await expect(card(page, ID.model).locator('.account')).toContainText('abc.def')
    await expect(card(page, ID.model).locator('.account')).not.toContainText('@')
    await expect(card(page, ID.model).locator('.account .brand')).not.toHaveCount(0)
    await expect(card(page, ID.model).locator('.posted')).toHaveText('2026/10/01')
    await card(page, ID.model).locator('a[href^="/p/"]').click()
    await expect(page).toHaveURL(`/p/${ID.model}`)
    await expect(page.locator('.post-card .head .badge.info')).toContainText(['自助刊登'])
    // 詳情右下角也是送出表單那天,不是通過日期(AC-16,使用者決定 2026-12-15)
    await expect(page.locator('.post-card .posted')).toHaveText('2026/10/01')
  })
})

test.describe('T-016 E2E-01 已處理裡勾通過的有詳情頁、取消勾選的沒有(AC-5、AC-6)', () => {
  test('/p/<A>、/p/<B>', async ({ page }) => {
    await mockThreads(page)
    await page.goto(`/p/${ID.processedListed}`)
    await expect(page.locator('.post-card')).toContainText('已處理範例:週末美甲小班課')
    await expect(page.locator('.post-card .head .badge.info')).toContainText(['自助刊登'])
    await page.goto(`/p/${ID.processedOff}`)
    await expect(page.getByText('這則已下架', { exact: true })).toBeVisible()
  })
})

test.describe('E2E-02 沒通過、退回、排除名單、不合格的都不在網站(AC-1、AC-4、AC-7)', () => {
  test('/data/listings.json', async ({ request }) => {
    const text = await (await request.get('/data/listings.json')).text()
    expect(text).toContain(ID.model)
    for (const id of [ID.pending, ID.rejected, ID.blocked, ID.phone]) {
      expect(text).not.toContain(id)
    }
    expect(text).not.toContain('self.sample@example.com')
  })
})

test.describe('E2E-03 帳號 @ABC.Def 顯示 abc.def(AC-5)', () => {
  test('詳情的帳號與 Threads 按鈕', async ({ page }) => {
    await mockThreads(page)
    await page.goto(`/p/${ID.model}`)
    await expect(page.getByRole('link', { name: 'Threads 帳號 abc.def' })).toHaveAttribute(
      'href',
      'https://www.threads.com/@abc.def',
    )
  })
})

test.describe('E2E-04 有圖的卡片與詳情(AC-10)', () => {
  const detailImages = (page: Page) => page.locator('.post-card section.self img')

  async function expectLoaded(images: ReturnType<typeof detailImages>) {
    for (const img of await images.all()) {
      await expect(img).toHaveAttribute('alt', /刊登者提供的圖片/)
      await expect
        .poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth))
        .toBeGreaterThan(0)
    }
  }

  test('第 5 列:卡片一張、詳情兩張、顯示「1 / 2」', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/space')
    const images = card(page, ID.twoImages).locator('img')
    await expect.soft(images).toHaveCount(1)
    await expect.soft(images).toHaveAttribute('src', `/images/self/${ID.twoImages}-1.jpg`)
    await expectLoaded(images)

    await page.goto(`/p/${ID.twoImages}`)
    await expect(detailImages(page)).toHaveCount(2)
    await expect(detailImages(page).nth(0)).toHaveAttribute(
      'src',
      `/images/self/${ID.twoImages}-1.jpg`,
    )
    await expect(detailImages(page).nth(1)).toHaveAttribute(
      'src',
      `/images/self/${ID.twoImages}-2.jpg`,
    )
    await expect(page.getByText('1 / 2')).toBeVisible()
    await expectLoaded(detailImages(page))
  })

  test('第 9 列:詳情一張、沒有「1 / 1」與上一張下一張', async ({ page }) => {
    await mockThreads(page)
    await page.goto(`/p/${ID.oneImage}`)
    await expect(detailImages(page)).toHaveCount(1)
    await expect(page.getByText('1 / 1')).toHaveCount(0)
    await expect(page.getByRole('button', { name: '上一張' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: '下一張' })).toHaveCount(0)
    await expectLoaded(detailImages(page))
  })

  test('第 4 列:卡片與詳情沒有圖', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/model')
    await expect(card(page, ID.model)).toHaveCount(1)
    await expect(card(page, ID.model).locator('img')).toHaveCount(0)
    await page.goto(`/p/${ID.model}`)
    await expect(detailImages(page)).toHaveCount(0)
  })
})

test.describe('E2E-05 網站上的圖是縮過的 JPEG、沒有照片資訊(AC-10、AC-12)', () => {
  test('第 5 列第 1 張', async ({ request }) => {
    const response = await request.get(`/images/self/${ID.twoImages}-1.jpg`)
    expect(response.headers()['content-type']).toBe('image/jpeg')
    const body = await response.body()
    expect(body.length).toBeLessThan(fs.statSync('server/sample/images/SAMPLEIMG1.jpg').size)
    expect((await sharp(body).metadata()).width).toBe(1200)
    expect(body.indexOf('Exif')).toBe(-1)
  })
})

test.describe('E2E-07 自助刊登嵌入本人貼文(AC-13)', () => {
  test('第 9 列', async ({ page }) => {
    await mockThreads(page)
    await page.goto(`/p/${ID.oneImage}`)
    await expect(page.locator('section.self')).toBeVisible()
    await expect(page.locator('section.embed')).toBeVisible()
    await expect(page.getByRole('link', { name: '看原貼文,在 Threads 聯絡對方' })).toHaveAttribute(
      'href',
      'https://www.threads.com/@self.learn/post/SELFPOST1',
    )
  })
})

test.describe('E2E-08 貼文不是本人時不嵌入(AC-14)', () => {
  test('第 5 列', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/space')
    await expect(card(page, ID.twoImages)).toHaveCount(1)
    await page.goto(`/p/${ID.twoImages}`)
    await expect(page.locator('section.self')).toBeVisible()
    await expect(page.locator('section.embed')).toHaveCount(0)
    await expect(page.getByRole('link', { name: '看原貼文,在 Threads 聯絡對方' })).toHaveCount(0)
    // 沒有聯絡按鈕,帳號在卡片底部(使用者決定,2026-12-15)
    await expect(page.locator('.contact a.btn')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Threads 帳號 self.space' })).toHaveAttribute(
      'href',
      'https://www.threads.com/@self.space',
    )
  })
})

test.describe('E2E-06 圖片壞掉那則照常上架(規格:錯誤)', () => {
  test('第 2 列', async ({ page, request }) => {
    await mockThreads(page)
    await page.goto('/space')
    await expect(card(page, ID.brokenImage)).toHaveCount(1)
    await expect(card(page, ID.brokenImage).locator('img')).toHaveCount(0)
    await page.goto(`/p/${ID.brokenImage}`)
    await expect(page.locator('section.self')).toBeVisible()
    await expect(page.locator('.post-card section.self img')).toHaveCount(0)
    const response = await request.get(`/images/self/${ID.brokenImage}-1.jpg`)
    expect(response.status()).toBe(404)
  })
})

test.describe('UI-03 詳情圖片不跑版(AC-10)', () => {
  test('手機 375:一次一張、沒有橫向捲動', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await mockThreads(page)
    await page.goto(`/p/${ID.twoImages}`)
    const track = page.locator('.gallery-track')
    const first = track.locator('img').first()
    await expect(first).toBeVisible()
    const trackBox = (await track.boundingBox())!
    const imageBox = (await first.boundingBox())!
    expect(Math.abs(imageBox.width - trackBox.width)).toBeLessThanOrEqual(1)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    )
    expect(overflow).toBe(true)
  })
})

test.describe('UI-04 詳情換張(AC-10)', () => {
  test('電腦 1280:下一張、上一張、鍵盤', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await mockThreads(page)
    await page.goto(`/p/${ID.twoImages}`)
    const images = page.locator('.gallery-track img')
    const count = page.locator('.gallery-count')
    const next = page.getByRole('button', { name: '下一張' })
    const prev = page.getByRole('button', { name: '上一張' })

    await next.click()
    await expect(count).toHaveText('2 / 2')
    await expect(images.nth(1)).toBeInViewport({ ratio: 0.9 })

    await prev.click()
    await expect(count).toHaveText('1 / 2')

    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Tab')
      const label = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))
      if (label === '下一張') break
    }
    await expect(next).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(count).toHaveText('2 / 2')
  })
})

test.describe('UI-05 有附貼文:分段標題、縮圖、點圖放大(使用者決定,2026-12-15)', () => {
  test('第 9 列(一張圖+本人貼文)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await mockThreads(page)
    await page.goto(`/p/${ID.oneImage}`)
    // 2026-12-15 起不加小標題、不加框(使用者決定)
    await expect(page.getByRole('heading', { name: '刊登者附的圖片與說明' })).toHaveCount(0)
    await expect(page.locator('.embed-note')).toHaveCount(0)
    await expect(page.locator('section.self .gallery-track')).toHaveCount(0)
    const thumb = page.getByRole('button', { name: '放大第 1 張圖' })
    await expect(thumb).toBeVisible()
    const box = (await thumb.boundingBox())!
    expect(Math.abs(box.width - box.height)).toBeLessThanOrEqual(1)
    expect(box.width).toBeLessThan(120)
    await thumb.click()
    const dialog = page.getByRole('dialog', { name: '刊登者附的圖片' })
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('.gallery-track img').first()).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    // 點遮罩(視窗外面)也會關;點圖片本身不會關(使用者決定,2026-12-15)
    await thumb.click()
    await expect(dialog).toBeVisible()
    await dialog.locator('.gallery-track img').first().click()
    await expect(dialog).toBeVisible()
    await page.mouse.click(5, 5)
    await expect(dialog).toBeHidden()
  })
})

test.describe('UI-06 沒附貼文:維持原本的大圖左右滑(使用者決定,2026-12-15)', () => {
  test('第 5 列(兩張圖、沒嵌入貼文)', async ({ page }) => {
    await mockThreads(page)
    await page.goto(`/p/${ID.twoImages}`)
    await expect(page.locator('section.self .gallery-track img')).toHaveCount(2)
    await expect(page.getByRole('heading', { name: '刊登者附的圖片與說明' })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Threads 原貼文' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: '放大第 1 張圖' })).toHaveCount(0)
  })
})

test.describe('SEO-01 有圖那則的分享預覽圖(AC-11)', () => {
  test('讀打包產物', () => {
    buildOnly('讀打包產物')
    const withImage = fs.readFileSync(path.join(OUTPUT, `p/${ID.twoImages}.html`), 'utf8')
    expect(metaContent(withImage, 'og:image')).toBe(
      `https://popjio.com/images/self/${ID.twoImages}-1.jpg`,
    )
    const noImage = fs.readFileSync(path.join(OUTPUT, `p/${ID.model}.html`), 'utf8')
    expect(metaContent(noImage, 'og:image')).toBe('https://popjio.com/og.png')
  })
})

test.describe('ERR-04 圖片網址亂打(規格:安全)', () => {
  test('都是 404', async ({ request }) => {
    for (const url of [
      '/images/self/..%2F..%2Fnuxt.config.ts',
      '/images/self/S-NOPE.jpg',
      '/images/self/S-20261001-110000-9.jpg',
    ]) {
      expect((await request.get(url)).status(), url).toBe(404)
    }
  })
})

test.describe('UI-02 有圖的卡片不跑版(AC-10)', () => {
  for (const width of [375, 768, 1280]) {
    test(`${width} 寬的 /space`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/space')
      const withImage = card(page, ID.twoImages)
      const plain = card(page, ID.brokenImage)
      await expect(withImage.locator('img')).toHaveCount(1)
      const a = await withImage.boundingBox()
      const b = await plain.boundingBox()
      const img = await withImage.locator('img').boundingBox()
      expect(a && b && img).toBeTruthy()
      expect(Math.abs(a!.width - b!.width)).toBeLessThanOrEqual(1)
      expect(img!.x).toBeGreaterThanOrEqual(a!.x)
      // 圖不超出卡片內距:內距 12 + 邊框 2(列表卡片改版後的尺寸)
      expect(img!.x + img!.width).toBeLessThanOrEqual(a!.x + a!.width - 14)
    })
  }
})

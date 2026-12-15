import fs from 'node:fs'
import path from 'node:path'
import { buildOnly, expect, test } from './helpers/test'

// T-006:說明頁、表單入口、每頁標題描述、分享預覽、sitemap;測試項目見 plan/T-006-plan.md
const OUTPUT = path.resolve('.output/public')
const REPORT_URL = 'https://docs.google.com/forms/d/e/TEST-REPORT/viewform'
const POST_URL = 'https://docs.google.com/forms/d/e/TEST-POST/viewform'
const cardTitles = (page: import('@playwright/test').Page) => page.locator('.info-card h2')
const read = (file: string) => fs.readFileSync(path.join(OUTPUT, file), 'utf8')
const metaContent = (html: string, attr: string, name: string) =>
  html.match(new RegExp(`<meta[^>]*${attr}="${name}"[^>]*content="([^"]*)"`))?.[1] ??
  html.match(new RegExp(`<meta[^>]*content="([^"]*)"[^>]*${attr}="${name}"`))?.[1]

test.describe('INFO-01 從頁首選單打開收錄與下架(AC-1)', () => {
  test('六段說明與盡快處理', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: '更多' }).click()
    await page.getByRole('link', { name: '收錄與下架' }).first().click()
    await expect(page).toHaveURL(/\/about$/)
    await expect(page.locator('h1')).toHaveText('收錄與下架')
    await expect(cardTitles(page)).toHaveText([
      '這裡的資料怎麼來的',
      '收錄標準',
      '我們不收錄的',
      '這是我的貼文,我想下架或修改',
      '我想自己刊登',
      '看到可疑內容',
    ])
    await expect(page.getByText(/盡快處理/).first()).toBeVisible()
  })
})

test.describe('INFO-02 刊登入口開到設定的表單;下架表單不放這頁(AC-3、規格:安全)', () => {
  test('新分頁、網址等於設定', async ({ page }) => {
    await page.goto('/about')
    // T-017:下架、修改、檢舉只從每則貼文右上角的「⋯」進
    await expect(page.getByRole('link', { name: '填寫下架／修改申請' })).toHaveCount(0)
    await expect(page.locator(`a[href^="${REPORT_URL}"]`)).toHaveCount(0)
    const post = page.getByRole('link', { name: '填寫刊登表單' })
    await expect(post).toHaveAttribute('href', POST_URL)
    await expect(post).toHaveAttribute('target', '_blank')
    await expect(post).toHaveAttribute('rel', /noopener/)
  })
})

test.describe('INFO-03 免責聲明六段(AC-2)', () => {
  test('/disclaimer', async ({ page }) => {
    await page.goto('/disclaimer')
    await expect(page.locator('h1')).toHaveText('免責聲明')
    await expect(cardTitles(page)).toHaveText([
      '一、平台的角色',
      '二、內容來源與真實性',
      '三、交易風險自負',
      '四、按摩、整復類特別說明',
      '五、檢舉與下架',
      '六、個人資料',
    ])
  })
})

test.describe('INFO-04 三種寬度沒有左右捲動(規格:顯示)', () => {
  for (const width of [375, 768, 1280]) {
    for (const url of ['/about', '/disclaimer']) {
      test(`寬 ${width} ${url}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(url)
        await expect(page.locator('h1')).toBeVisible()
        const ok = await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        )
        expect(ok).toBe(true)
      })
    }
  }
})

test.describe('SEO-01 每頁有自己的標題與描述(需求 4)', () => {
  test('打包產物', () => {
    buildOnly('讀打包產物')
    const pages = [
      ['index.html', '揪學'],
      ['course.html', '找老師'],
      ['about.html', '收錄與下架'],
      ['disclaimer.html', '免責聲明'],
    ] as const
    const descriptions = pages.map(([file, title]) => {
      const html = read(file)
      expect(html.match(/<title>([^<]*)<\/title>/)?.[1]).toContain(title)
      const description = metaContent(html, 'name', 'description')
      expect(description).toBeTruthy()
      return description
    })
    expect(new Set(descriptions).size).toBe(pages.length)
  })
})

test.describe('SEO-02 分享預覽(AC-4)', () => {
  test('首頁 og 標籤與預覽圖', () => {
    buildOnly('讀打包產物')
    const html = read('index.html')
    expect(metaContent(html, 'property', 'og:image')).toBe('https://popjio.com/og.png')
    expect(metaContent(html, 'property', 'og:site_name')).toBe('揪學 Popjio')
    expect(metaContent(html, 'property', 'og:url')).toBe('https://popjio.com/')
    expect(metaContent(html, 'name', 'twitter:card')).toBe('summary_large_image')
    expect(fs.existsSync(path.join(OUTPUT, 'og.png'))).toBe(true)
  })
})

test.describe('SEO-03 sitemap 與 robots(AC-5)', () => {
  test('只有固定頁面、正式網域', () => {
    buildOnly('讀打包產物')
    const xml = read('sitemap.xml')
    const locs = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1])
    expect(locs).toHaveLength(7)
    for (const loc of locs) expect(loc?.startsWith('https://popjio.com')).toBe(true)
    expect(xml).not.toContain('/p/')
    expect(xml).not.toContain('/favorites')
    expect(read('robots.txt')).toContain('Sitemap: https://popjio.com/sitemap.xml')
  })
})

test.describe('E2E-08 收錄與下架頁:盡快處理、導到貼文右上角「⋯」、沒有下架表單按鈕(AC-3、AC-8)', () => {
  test('/about', async ({ page }) => {
    await page.goto('/about')
    const mine = page.locator('.info-card', { hasText: '這是我的貼文,我想下架或修改' })
    await expect(mine).toContainText(
      '到那則貼文右上角的「⋯」，選「申請下架這則」或「申請修改這則」，我們會盡快處理。',
    )
    await expect(mine).toContainText('想下架：我們會直接下架。')
    await expect(mine).toContainText('自己刊登的想修改：在表單寫要改成什麼，我們幫你改。')
    await expect(mine).toContainText(
      '我們整理收錄的貼文想修改：沒辦法直接改，請先申請下架，再用自助刊登表單自己刊登。',
    )
    const suspicious = page.locator('.info-card', { hasText: '看到可疑內容' })
    await expect(suspicious).toContainText(
      '到那則貼文右上角的「⋯」，選「檢舉這則內容」告訴我們，確認後我們會直接下架。',
    )
    await expect(mine.getByRole('link')).toHaveCount(0)
    await expect(suspicious.getByRole('link')).toHaveCount(0)
    await expect(page.getByRole('link', { name: '填寫下架／修改申請' })).toHaveCount(0)
  })
})

test.describe('E2E-09 免責聲明「五、檢舉與下架」只導到貼文右上角、盡快處理(AC-9、AC-13)', () => {
  test('/disclaimer', async ({ page }) => {
    await page.goto('/disclaimer')
    const card = page.locator('.info-card', { hasText: '五、檢舉與下架' })
    await expect(card).toContainText('右上角的「⋯」')
    await expect(card).toContainText('盡快處理')
    await expect(card).not.toContainText('三天')
    await expect(card).not.toContainText('填表')
    await expect(card.getByRole('link')).toHaveCount(0)
  })
})

test.describe('E2E-16 收錄與下架頁文案(AC-14、AC-16)', () => {
  test('/about', async ({ page }) => {
    await page.goto('/about')
    const mine = page.locator('.info-card', { hasText: '這是我的貼文,我想下架或修改' })
    await expect(mine).toContainText('想下架：我們會直接下架。')
    await expect(mine).toContainText('自己刊登的想修改：')
    await expect(mine).toContainText('我們整理收錄的貼文想修改：')
    await expect(mine).not.toContainText('檢舉')
    const own = page.locator('.info-card', { hasText: '我想自己刊登' })
    await expect(own).toContainText('通常在每週更新時出現。')
    await expect(own).toContainText('可以附最多 5 張圖')
    await expect(page.locator('main')).not.toContainText('下次更新')
  })
})

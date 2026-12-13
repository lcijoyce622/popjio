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
  test('六段說明與三天內處理', async ({ page }) => {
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
    await expect(page.getByText(/三天內處理/).first()).toBeVisible()
  })
})

test.describe('INFO-02 下架與刊登入口開到設定的表單(AC-3、規格:安全)', () => {
  test('新分頁、網址等於設定', async ({ page }) => {
    await page.goto('/about')
    const report = page.getByRole('link', { name: '填寫下架／修改申請' })
    await expect(report).toHaveAttribute('href', REPORT_URL)
    await expect(report).toHaveAttribute('target', '_blank')
    await expect(report).toHaveAttribute('rel', /noopener/)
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

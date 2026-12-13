import fs from 'node:fs'
import path from 'node:path'
import {
  buildOnly,
  expect,
  STORAGE_BLOCKED_IN_DEV,
  test,
  type Locator,
  type Page,
} from './helpers/test'
import { mockThreads } from './helpers/threads'
import { blockStorage, failStorageWrite, seedStorage } from './helpers/storage'

// 範例資料的組成見 .git/task/T-005/brief.md「測試資料」
const FAV = 'popjio:favorites'
const SEEN = 'popjio:seen'
const OUTPUT = path.resolve('.output/public')

const cards = (page: Page) => page.locator('article.post')
const cardOf = (page: Page, id: string) =>
  cards(page).filter({ has: page.locator(`a[href="/p/${id}"]`) })
const favBtn = (scope: Page | Locator) => scope.getByRole('button', { name: '收藏', exact: true })
const hrefs = (page: Page) =>
  cards(page)
    .locator('a.post-link')
    .evaluateAll((els) => els.map((el) => el.getAttribute('href')))
const stored = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key)
const favIds = (ids: string[]) => JSON.stringify(ids)

function collectErrors(page: Page): Error[] {
  const errors: Error[] = []
  page.on('pageerror', (e) => errors.push(e))
  return errors
}

test.describe('UI-01 卡片愛心(AC-1)', () => {
  test('按下後 aria-pressed 與愛心填色', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/course')
    const btn = favBtn(cards(page).first())
    await expect(btn).toHaveAttribute('aria-pressed', 'false')
    await btn.click()
    await expect(btn).toHaveAttribute('aria-pressed', 'true')
    const fill = await btn.locator('path').evaluate((el) => getComputedStyle(el).fill)
    expect(fill).toBe('rgb(240, 80, 127)')
  })
})

test.describe('UI-02 收藏頁畫面(需求 2)', () => {
  test('標題、說明、一張卡片', async ({ page }) => {
    await seedStorage(page, { [FAV]: favIds(['SAMPLE01']) })
    await page.goto('/favorites')
    await expect(page.locator('h1')).toHaveText('我的收藏')
    await expect(page.locator('.notice')).toHaveText(
      '收藏只存在這個瀏覽器裡,不用登入。換手機、換瀏覽器或清除瀏覽資料後會不見。',
    )
    // 說明前面的提醒圖示:純裝飾,螢幕閱讀器不唸
    await expect(page.locator('.notice svg.info-icon')).toHaveAttribute('aria-hidden', 'true')
    await expect(cards(page)).toHaveCount(1)
    await expect(cards(page).locator('a.post-link')).toHaveAttribute('href', '/p/SAMPLE01')
  })
})

test.describe('UI-05 三種寬度沒有左右捲動(規格:顯示)', () => {
  for (const width of [375, 768, 1280]) {
    for (const url of ['/favorites', '/course', '/p/SAMPLE01']) {
      test(`寬 ${width} ${url}`, async ({ page }) => {
        await mockThreads(page)
        await seedStorage(page, { [FAV]: favIds(['SAMPLE01', 'GONE1']) })
        await page.setViewportSize({ width, height: 800 })
        await page.goto(url)
        await expect(page.locator('h1')).toBeVisible()
        const noOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        )
        expect(noOverflow).toBe(true)
      })
    }
  }
})

// 相對亮度與對比
function channel(c: number): number {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}
function luminance(rgb: string): number {
  const [r, g, b] = (rgb.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number) as [number, number, number]
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

test.describe('UI-06 看過的卡片(AC-7)', () => {
  test('標記、變淡、對比', async ({ page }) => {
    await seedStorage(page, { [SEEN]: favIds(['LIST001']) })
    await page.goto('/course')
    const seen = cardOf(page, 'LIST001')
    const other = cardOf(page, 'LIST002')
    await expect(seen).toContainText('看過')
    await expect(other).not.toContainText('看過')
    const bg = (el: Locator) => el.evaluate((n) => getComputedStyle(n).backgroundColor)
    const seenBg = await bg(seen)
    const otherBg = await bg(other)
    expect(seenBg).not.toBe(otherBg)
    expect(otherBg).toBe('rgba(255, 255, 255, 0.92)')
    const tagColor = await seen
      .getByText('看過', { exact: true })
      .evaluate((n) => getComputedStyle(n).color)
    expect(contrast(tagColor, 'rgb(255, 255, 255)')).toBeGreaterThanOrEqual(4.5)
  })
})

test.describe('UI-09 滑鼠按下卡片不畫焦點框(使用者回報)', () => {
  test('按住卡片時卡片外框是 none,鍵盤焦點才畫框', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/course')
    const card = cards(page).first()
    await expect(card).toBeVisible()
    const box = (await card.locator('.snip').boundingBox())!
    await page.mouse.move(box.x + 20, box.y + 10)
    await page.mouse.down()
    const outline = await card.evaluate((el) => getComputedStyle(el).outlineStyle)
    expect(outline).toBe('none')
  })
})

test.describe('UI-07 收藏的回饋動畫(規格:體驗)', () => {
  test('按愛心後 animation-name 是 btn-pop', async ({ page }) => {
    await page.goto('/course')
    const btn = favBtn(cards(page).first())
    await btn.click()
    const name = await btn.evaluate((el) => getComputedStyle(el).animationName)
    expect(name).toMatch(/^btn-pop/)
  })

  test('減少動態時是 none', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/course')
    const btn = favBtn(cards(page).first())
    await btn.click()
    const name = await btn.evaluate((el) => getComputedStyle(el).animationName)
    expect(name).toBe('none')
  })
})

test.describe('STATE-01 收藏後重新整理還在(AC-1)', () => {
  test('按愛心、重新整理', async ({ page }) => {
    await page.goto('/course')
    const first = cards(page).first()
    const href = await first.locator('a.post-link').getAttribute('href')
    const id = href!.replace('/p/', '')
    await favBtn(first).click()
    expect(await stored(page, FAV)).toBe(favIds([id]))
    await page.reload()
    await expect(favBtn(cardOf(page, id))).toHaveAttribute('aria-pressed', 'true')
  })
})

test.describe('STATE-02 收藏頁列出剛收藏的(AC-2)', () => {
  test('新的在前', async ({ page }) => {
    await page.goto('/course')
    await favBtn(cardOf(page, 'LIST001')).click()
    await expect(favBtn(cardOf(page, 'LIST001'))).toHaveAttribute('aria-pressed', 'true')
    await page.goto('/model')
    await favBtn(cardOf(page, 'SAMPLE02')).click()
    await expect(favBtn(cardOf(page, 'SAMPLE02'))).toHaveAttribute('aria-pressed', 'true')
    await page.locator('header').getByRole('link', { name: '我的收藏' }).click()
    await expect(page).toHaveURL(/\/favorites$/)
    await expect.poll(() => hrefs(page)).toEqual(['/p/SAMPLE02', '/p/LIST001'])
  })
})

const removedNotice = (page: Page) => page.locator('.removed')

test.describe('STATE-03 下架的收藏自動移除並提示(AC-3)', () => {
  test('提示 1 則、只剩其他卡片、重新整理後不再提示', async ({ page }) => {
    await seedStorage(page, { [FAV]: favIds(['SAMPLE01', 'SAMPLE02']) })
    await page.route('**/data/listings.json', async (route) => {
      const response = await route.fetch()
      const body = (await response.json()) as { items: { id: string }[] }
      body.items = body.items.filter((i) => i.id !== 'SAMPLE01')
      await route.fulfill({ response, json: body })
    })
    await page.goto('/favorites')
    await expect(removedNotice(page)).toHaveText('有 1 則收藏已經下架,已幫你從收藏移除')
    await expect(cards(page)).toHaveCount(1)
    await expect(cards(page).locator('a.post-link')).toHaveAttribute('href', '/p/SAMPLE02')
    expect(await stored(page, FAV)).toBe(favIds(['SAMPLE02']))
    await removedNotice(page).getByRole('button', { name: '關閉提示' }).click()
    await expect(removedNotice(page)).toHaveCount(0)
    await expect(cards(page)).toHaveCount(1)
    await page.reload()
    await expect(cards(page)).toHaveCount(1)
    await expect(removedNotice(page)).toHaveCount(0)
  })
})

test.describe('STATE-10 收藏全部下架(AC-3、需求 4)', () => {
  test('提示 2 則,並顯示還沒有收藏', async ({ page }) => {
    await seedStorage(page, { [FAV]: favIds(['GONE1', 'GONE2']) })
    await page.goto('/favorites')
    await expect(removedNotice(page)).toHaveText('有 2 則收藏已經下架,已幫你從收藏移除')
    await expect(page.getByText('還沒有收藏', { exact: true })).toBeVisible()
    expect(await stored(page, FAV)).toBe(favIds([]))
  })
})

test.describe('STATE-04 取消所有收藏 → 還沒有收藏(AC-4)', () => {
  test('按卡片愛心後出現空狀態', async ({ page }) => {
    await seedStorage(page, { [FAV]: favIds(['SAMPLE01']) })
    await page.goto('/favorites')
    await expect(cards(page)).toHaveCount(1)
    await favBtn(cards(page).first()).click()
    await expect(cards(page)).toHaveCount(0)
    await expect(page.getByText('還沒有收藏', { exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: '去逛逛' })).toHaveAttribute('href', '/course')
  })
})

test.describe('STATE-05 沒收藏直接進收藏頁(需求 4)', () => {
  test('還沒有收藏、沒有讀取中 logo', async ({ page }) => {
    await page.goto('/favorites')
    await expect(page.getByText('還沒有收藏', { exact: true })).toBeVisible()
    await expect(page.locator('.loading-box')).toHaveCount(0)
  })
})

test.describe('STATE-06 詳情頁收藏,回列表同步(需求 1)', () => {
  test('詳情按收藏後回列表', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/course')
    await cardOf(page, 'LIST001').locator('a.post-link').click()
    await expect(page.getByRole('heading', { name: '刊登內容' })).toBeVisible()
    await favBtn(page.locator('.post-card')).click()
    await page.getByRole('button', { name: '回列表' }).click()
    await expect(favBtn(cardOf(page, 'LIST001'))).toHaveAttribute('aria-pressed', 'true')
  })
})

test.describe('STATE-07 看過(AC-7)', () => {
  test('點進詳情後回列表與重新整理都有看過', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/course')
    await cardOf(page, 'LIST002').locator('a.post-link').click()
    await expect(page.getByRole('heading', { name: '刊登內容' })).toBeVisible()
    await page.getByRole('button', { name: '回列表' }).click()
    for (const step of ['回列表', '重新整理']) {
      if (step === '重新整理') await page.reload()
      await expect(cardOf(page, 'LIST002')).toContainText('看過')
      await expect(cardOf(page, 'LIST001')).not.toContainText('看過')
      expect(await stored(page, SEEN)).toBe(favIds(['LIST002']))
    }
  })
})

test.describe('STATE-08 收藏頁分批顯示(規格:資料量)', () => {
  test('先 20 張、捲到底 25 張', async ({ page }) => {
    const ids = Array.from({ length: 25 }, (_, i) => `LIST${String(i + 1).padStart(3, '0')}`)
    await seedStorage(page, { [FAV]: favIds(ids) })
    await page.goto('/favorites')
    await expect.poll(() => cards(page).count()).toBe(20)
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect.poll(() => cards(page).count()).toBe(25)
  })
})

test.describe('STATE-09 先畫空心、讀完才補實心(工程)', () => {
  test('沒有 Hydration 警告', async ({ page }) => {
    const messages: string[] = []
    page.on('console', (m) => messages.push(m.text()))
    await seedStorage(page, { [FAV]: favIds(['LIST001']), [SEEN]: favIds(['LIST001']) })
    await page.goto('/course')
    const card = cardOf(page, 'LIST001')
    await expect(favBtn(card)).toHaveAttribute('aria-pressed', 'true')
    await expect(card).toContainText('看過')
    expect(messages.filter((m) => m.includes('Hydration'))).toHaveLength(0)
  })
})

test.describe('ACT-06 鍵盤收藏(規格:體驗)', () => {
  test('Tab 到愛心、Enter 收藏', async ({ page }) => {
    await page.goto('/course')
    const first = cards(page).first()
    await first.locator('a.post-link').focus()
    await page.keyboard.press('Tab')
    const btn = favBtn(first)
    await expect(btn).toBeFocused()
    const cardOutline = await first.evaluate((el) => getComputedStyle(el).outlineStyle)
    const btnOutline = await btn.evaluate((el) => getComputedStyle(el).outlineStyle)
    expect(cardOutline).toBe('none')
    expect(btnOutline).toBe('solid')
    await page.keyboard.press('Enter')
    await expect(btn).toHaveAttribute('aria-pressed', 'true')
  })
})

test.describe('ACT-07 按愛心不會打開詳情(需求 1)', () => {
  test('網址仍是 /course', async ({ page }) => {
    await page.goto('/course')
    await favBtn(cards(page).first()).click()
    await expect(page).toHaveURL(/\/course$/)
  })
})

const STORAGE_TOAST = '這個瀏覽器不能儲存收藏'

test.describe('ERR-01 瀏覽器儲存被停用(AC-6)', () => {
  test('提示、愛心不變、仍能進詳情', async ({ page }) => {
    buildOnly(STORAGE_BLOCKED_IN_DEV)
    await mockThreads(page)
    const errors = collectErrors(page)
    await blockStorage(page)
    await page.goto('/course')
    const first = cards(page).first()
    await favBtn(first).click()
    await expect(page.locator('.toast-region')).toHaveText(STORAGE_TOAST)
    await expect(favBtn(first)).toHaveAttribute('aria-pressed', 'false')
    await first.locator('a.post-link').click()
    await expect(page).toHaveURL(/\/p\//)
    expect(errors).toHaveLength(0)
  })
})

test.describe('ERR-02 只有寫入失敗(空間滿)(AC-6)', () => {
  test('提示、愛心不變', async ({ page }) => {
    await mockThreads(page)
    const errors = collectErrors(page)
    await failStorageWrite(page)
    await page.goto('/course')
    const first = cards(page).first()
    await favBtn(first).click()
    await expect(page.locator('.toast-region')).toHaveText(STORAGE_TOAST)
    await expect(favBtn(first)).toHaveAttribute('aria-pressed', 'false')
    await first.locator('a.post-link').click()
    await expect(page).toHaveURL(/\/p\//)
    expect(errors).toHaveLength(0)
  })
})

test.describe('ERR-03 儲存內容壞掉(規格:錯誤)', () => {
  test('收藏頁空、列表沒有看過', async ({ page }) => {
    const errors = collectErrors(page)
    await seedStorage(page, { [FAV]: 'not json', [SEEN]: '{"a":1}' })
    await page.goto('/favorites')
    await expect(page.getByText('還沒有收藏', { exact: true })).toBeVisible()
    await page.goto('/course')
    await expect(cards(page).first()).toBeVisible()
    await expect(page.getByText('看過', { exact: true })).toHaveCount(0)
    expect(errors).toHaveLength(0)
  })
})

test.describe('ERR-04 收藏頁讀不到資料(規格:錯誤)', () => {
  test('資料暫時讀不到、重新整理', async ({ page }) => {
    await seedStorage(page, { [FAV]: favIds(['SAMPLE01']) })
    await page.route('**/data/listings.json', (route) => route.abort())
    await page.goto('/favorites')
    await expect(page.getByText('資料暫時讀不到', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '重新整理' })).toBeVisible()
    // 讀不到資料時不能把收藏當成下架清掉
    await expect(removedNotice(page)).toHaveCount(0)
    expect(await stored(page, FAV)).toBe(favIds(['SAMPLE01']))
  })
})

test.describe('ERR-06 儲存只放 id(規格:安全)', () => {
  test('收藏與看過的值只有 id', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/course')
    await favBtn(cards(page).first()).click()
    await cards(page).first().locator('a.post-link').click()
    await expect(page.getByRole('heading', { name: '刊登內容' })).toBeVisible()
    await page.getByRole('button', { name: '回列表' }).click()
    await expect(cards(page).first()).toBeVisible()
    const re = /^\["[A-Za-z0-9-]+"\]$/
    expect(await stored(page, FAV)).toMatch(re)
    expect(await stored(page, SEEN)).toMatch(re)
  })
})

test.describe('ERR-07 儲存停用時打開詳情頁(AC-6)', () => {
  test('詳情正常、沒有提示條', async ({ page }) => {
    buildOnly(STORAGE_BLOCKED_IN_DEV)
    await mockThreads(page)
    const errors = collectErrors(page)
    await blockStorage(page)
    await page.goto('/p/SAMPLE01')
    await expect(page.getByRole('heading', { name: '刊登內容' })).toBeVisible()
    await expect(page.locator('.toast-region .toast')).toHaveCount(0)
    expect(errors).toHaveLength(0)
  })
})

test.describe('REG-02 首頁本週新收錄的卡片也有愛心(影響範圍)', () => {
  test('每張卡片都有收藏按鈕', async ({ page }) => {
    await page.goto('/')
    const count = await page.locator('.latest article.post').count()
    expect(count).toBeGreaterThan(0)
    await expect(
      page.locator('.latest article.post').getByRole('button', { name: '收藏' }),
    ).toHaveCount(count)
  })
})

test.describe('REG-03 收藏頁的打包結果不含刊登資料(工程完成條件)', () => {
  buildOnly()
  test('favorites.html 存在且不含 SAMPLE01、LIST001', () => {
    const file = path.join(OUTPUT, 'favorites.html')
    expect(fs.existsSync(file)).toBe(true)
    const html = fs.readFileSync(file, 'utf8')
    expect(html.includes('SAMPLE01')).toBe(false)
    expect(html.includes('LIST001')).toBe(false)
  })
})

test.describe('REG-04 頁首「我的收藏」打得開(影響範圍)', () => {
  test('200 且 h1 是我的收藏', async ({ page }) => {
    await page.goto('/')
    await page.locator('header').getByRole('link', { name: '我的收藏' }).click()
    await expect(page).toHaveURL(/\/favorites$/)
    const response = await page.request.get('/favorites')
    expect(response.status()).toBe(200)
    await expect(page.locator('h1')).toHaveText('我的收藏')
  })
})

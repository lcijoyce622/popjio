import fs from 'node:fs'
import path from 'node:path'
import { buildOnly, expect, test } from './helpers/test'
import { mockThreads } from './helpers/threads'

// T-015:離站提醒打開時的焦點、標題帶站名;測試項目見 plan/T-015-plan.md
const OUTPUT = path.resolve('.output/public')
const MAIN_BUTTON = '看原貼文,在 Threads 聯絡對方'
const GO = '我知道了,前往'
const metaContent = (html: string, name: string) =>
  html.match(new RegExp(`<meta[^>]*property="${name}"[^>]*content="([^"]*)"`))?.[1] ??
  html.match(new RegExp(`<meta[^>]*content="([^"]*)"[^>]*property="${name}"`))?.[1]

test.describe('DLG-01 點擊打開時焦點不在按鈕上(AC-1)', () => {
  test('滑鼠點聯絡按鈕', async ({ page }) => {
    await mockThreads(page)
    await page.goto('/p/SAMPLE01')
    await page.getByRole('link', { name: MAIN_BUTTON }).click()
    const dialog = page.locator('dialog.leave')
    await expect(dialog).toBeVisible()
    await expect(page.getByRole('button', { name: GO })).not.toBeFocused()
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('DIALOG')
    expect(await dialog.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none')
  })
})

test.describe('DLG-02 鍵盤打開時焦點在按鈕上、有焦點框(AC-2)', () => {
  test('Tab 到聯絡按鈕按 Enter', async ({ page }) => {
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
    const go = page.getByRole('button', { name: GO })
    await expect(go).toBeFocused()
    expect(await go.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid')
  })
})

test.describe('TTL-01 頁面與預覽標題帶站名(AC-4)', () => {
  test('打包產物', () => {
    buildOnly('讀打包產物')
    const course = fs.readFileSync(path.join(OUTPUT, 'course.html'), 'utf8')
    expect(course.match(/<title>([^<]*)<\/title>/)?.[1]).toBe('找老師｜揪學 Popjio')
    expect(metaContent(course, 'og:title')).toBe('找老師｜揪學 Popjio')
    const home = fs.readFileSync(path.join(OUTPUT, 'index.html'), 'utf8')
    expect(home.match(/<title>([^<]*)<\/title>/)?.[1]).toBe('揪學 Popjio')
    expect(metaContent(home, 'og:title')).toBe('揪學 Popjio')
  })
})

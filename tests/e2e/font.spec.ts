import fs from 'node:fs'
import { buildOnly, expect, test } from './helpers/test'

// 整個檔都是上線版限定(標頭、打包產物)
buildOnly()

const SLICE = /huninn-(\d+|latin|latin-ext|cyrillic|vietnamese)-400-normal\.[\w-]+\.woff2$/

function countSlices(): number {
  const files = fs.readdirSync('.output/public', { recursive: true }) as string[]
  return files.filter((f) => SLICE.test(String(f))).length
}

test.describe('ACT-04 / ERR-04 粉圓體只載切片', () => {
  test('Huninn 已載入;請求數 ≥ 1 且小於切片總數;沒有整套檔', async ({ page }) => {
    const fontUrls: string[] = []
    page.on('request', (req) => {
      if (/\.woff2?(\?|$)/.test(req.url())) fontUrls.push(req.url())
    })

    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)

    const loaded = await page.evaluate(() =>
      [...document.fonts].some(
        (f) => f.family.replace(/["']/g, '') === 'Huninn' && f.status === 'loaded',
      ),
    )
    expect(loaded).toBe(true)

    const total = countSlices()
    expect(total).toBeGreaterThan(0)
    expect(fontUrls.length).toBeGreaterThanOrEqual(1)
    expect(fontUrls.length).toBeLessThan(total)

    for (const url of fontUrls) {
      expect(url).toMatch(SLICE)
      expect(url).not.toContain('chinese-traditional')
    }
  })
})

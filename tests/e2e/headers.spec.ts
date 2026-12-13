import fs from 'node:fs'
import { buildOnly, expect, test } from './helpers/test'

// 整個檔都是上線版限定(標頭、打包產物)
buildOnly()

test.describe('ACT-03 內容安全政策', () => {
  test('標頭含 default-src self;注入外部程式被擋', async ({ page }) => {
    const messages: string[] = []
    page.on('console', (msg) => messages.push(msg.text()))

    const response = await page.goto('/')
    const csp = response!.headers()['content-security-policy']
    expect(csp).toContain("default-src 'self'")

    await page.evaluate(() => {
      const s = document.createElement('script')
      s.src = 'https://example.com/x.js'
      document.head.appendChild(s)
    })
    await expect.poll(() => messages.some((m) => m.includes('Content Security Policy'))).toBe(true)
  })
})

test.describe('ACT-09 嚴格 CSP 下頁面正常運作', () => {
  test('沒有 CSP 違規;Vue 已接手;_headers 已填雜湊', async ({ page }) => {
    const messages: string[] = []
    page.on('console', (msg) => messages.push(msg.text()))

    for (const path of ['/', '/course']) {
      await page.goto(path)
      await page.waitForLoadState('networkidle')

      expect(messages.filter((m) => m.includes('Content Security Policy'))).toEqual([])
      const hasVue = await page.evaluate(() => {
        const el = document.querySelector('#__nuxt') as
          (HTMLElement & { __vue_app__?: unknown }) | null
        return Boolean(el && el.__vue_app__)
      })
      expect(hasVue).toBe(true)
    }

    const headers = fs.readFileSync('.output/public/_headers', 'utf8')
    expect(headers).not.toContain('__INLINE_SCRIPT_HASHES__')
    expect(headers).toContain("'sha256-")
  })
})

test.describe('ERR-08 內嵌程式被擋', () => {
  test('注入的內嵌程式不執行,主控台有 CSP 違規', async ({ page }) => {
    const messages: string[] = []
    page.on('console', (msg) => messages.push(msg.text()))

    await page.goto('/')
    await page.addScriptTag({ content: 'window.__injected = 1' }).catch((e: Error) => {
      if (!e.message.includes('Content Security Policy')) throw e
    })
    const injected = await page.evaluate(
      () => (window as unknown as { __injected?: number }).__injected,
    )
    expect(injected).toBeUndefined()
    await expect.poll(() => messages.some((m) => m.includes('Content Security Policy'))).toBe(true)
  })
})

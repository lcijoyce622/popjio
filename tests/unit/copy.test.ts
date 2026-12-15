import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// 網站文字與產品規劃不再寫固定天數(T-017 AC-9)
describe('T-017 UNIT-05 網站文字與產品規劃沒有「三天內」(AC-9)', () => {
  it('app/ 底下的 .vue、.ts 都不含「三天內」', () => {
    const files = (fs.readdirSync('app', { recursive: true }) as string[]).filter((f) =>
      /\.(vue|ts)$/.test(f),
    )
    expect(files.length).toBeGreaterThan(0)
    for (const f of files) {
      expect(fs.readFileSync(path.join('app', f), 'utf8'), f).not.toContain('三天內')
    }
  })

  it('docs/product.md 決策紀錄之前不含「三天內」,決策紀錄有這張單的一條', () => {
    const text = fs.readFileSync('docs/product.md', 'utf8')
    expect(text.split('## 決策紀錄')[0]).not.toContain('三天內')
    expect(text).toContain('2026-12-15(T-017)')
  })

  it('收錄與下架、免責聲明寫「盡快處理」', () => {
    expect(fs.readFileSync('app/pages/about.vue', 'utf8')).toContain('盡快處理')
    expect(fs.readFileSync('app/pages/disclaimer.vue', 'utf8')).toContain('盡快處理')
  })
})

const appFiles = () =>
  (fs.readdirSync('app', { recursive: true }) as string[]).filter((f) => /\.(vue|ts)$/.test(f))

// logo 的 idle 動畫在減少動態效果時關閉(T-017 AC-18)
describe('T-017 UNIT-06 logo 的 idle 動畫在減少動態效果時關閉', () => {
  it('prefers-reduced-motion 區塊含 .idle .pp 與 .idle .pb', () => {
    const text = fs.readFileSync('app/components/common/PopjioLogo.vue', 'utf8')
    const block = text.slice(text.indexOf('@media (prefers-reduced-motion: reduce)'))
    expect(block).toContain('.idle .pp')
    expect(block).toContain('.idle .pb')
  })
})

// 刊登內容不再說「下次更新時出現」(T-017 AC-16)
describe('T-017 UNIT-07 網站文字沒有「下次更新時出現」(AC-16)', () => {
  it('app/ 底下的 .vue、.ts 都不含「下次更新時出現」', () => {
    const files = appFiles()
    expect(files.length).toBeGreaterThan(0)
    for (const f of files) {
      expect(fs.readFileSync(path.join('app', f), 'utf8'), f).not.toContain('下次更新時出現')
    }
  })
})

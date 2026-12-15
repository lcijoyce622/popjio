import { describe, expect, it } from 'vitest'
import { heroPatternUrl } from '../../app/utils/hero-pattern'

const decode = (url: string) =>
  decodeURIComponent(url.replace(/^url\("data:image\/svg\+xml,/, '').replace(/"\)$/, ''))

describe('heroPatternUrl', () => {
  it('回傳可以直接放進 background-image 的 SVG 網址', () => {
    const url = heroPatternUrl([['M1 1h2']])
    expect(url).toMatch(/^url\("data:image\/svg\+xml,[^"]+"\)$/)
    expect(decode(url)).toContain("<svg xmlns='http://www.w3.org/2000/svg'")
  })

  it('每個傳入的圖示都畫進磁磚', () => {
    const svg = decode(heroPatternUrl([['M1 1h2'], ['M3 3v4', 'M5 5h1']]))
    for (const d of ['M1 1h2', 'M3 3v4', 'M5 5h1']) expect(svg).toContain(`d='${d}'`)
  })

  it('圖示比位置少時輪流重複,七個位置都有圖示', () => {
    const svg = decode(heroPatternUrl([['M1 1h2']]))
    expect(svg.match(/<path /g)).toHaveLength(7)
  })
})

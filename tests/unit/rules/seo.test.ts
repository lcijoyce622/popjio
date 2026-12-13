import { describe, expect, it } from 'vitest'
import { SITEMAP_PATHS } from '../../../shared/constants/seo'
import { absoluteUrl, robotsTxt, sitemapXml } from '../../../shared/rules/seo'

describe('UNIT-01 網址組法與 sitemap', () => {
  it('absoluteUrl 去掉結尾斜線再接路徑', () => {
    expect(absoluteUrl('https://popjio.com/', '/about')).toBe('https://popjio.com/about')
    expect(absoluteUrl('https://popjio.com', '/')).toBe('https://popjio.com/')
  })

  it('sitemapXml', () => {
    const xml = sitemapXml('https://x.test', ['/', '/about'])
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true)
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
    expect(xml).toContain('<loc>https://x.test/</loc>')
    expect(xml).toContain('<loc>https://x.test/about</loc>')
  })

  it('sitemap 只列固定頁面', () => {
    expect(SITEMAP_PATHS).toEqual([
      '/',
      '/course',
      '/model',
      '/seeking',
      '/space',
      '/about',
      '/disclaimer',
    ])
  })
})

describe('UNIT-02 robots', () => {
  it('允許全部並指向 sitemap', () => {
    expect(robotsTxt('https://popjio.com')).toBe(
      'User-agent: *\nAllow: /\nSitemap: https://popjio.com/sitemap.xml\n',
    )
  })
})

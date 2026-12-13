// 正式網址接路徑:網址結尾的斜線先拿掉
export function absoluteUrl(siteUrl: string, path: string): string {
  return siteUrl.replace(/\/+$/, '') + path
}

// sitemaps.org 0.9 格式;路徑都是固定的站內路徑,不含需要跳脫的字元
export function sitemapXml(siteUrl: string, paths: readonly string[]): string {
  const urls = paths.map((p) => `  <url><loc>${absoluteUrl(siteUrl, p)}</loc></url>`).join('\n')
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls +
    '\n</urlset>\n'
  )
}

// 允許搜尋引擎收錄全部(詳情頁另外用 noindex 擋),並指向 sitemap
export function robotsTxt(siteUrl: string): string {
  return `User-agent: *\nAllow: /\nSitemap: ${absoluteUrl(siteUrl, '/sitemap.xml')}\n`
}

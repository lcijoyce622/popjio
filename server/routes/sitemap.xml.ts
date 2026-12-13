import { SITEMAP_PATHS } from '../../shared/constants/seo'
import { sitemapXml } from '../../shared/rules/seo'

// 打包時產生固定的 sitemap.xml;網址從設定 siteUrl 來(換網址只改設定)
export default defineEventHandler((event) => {
  setResponseHeader(event, 'content-type', 'application/xml; charset=utf-8')
  return sitemapXml(useRuntimeConfig().public.siteUrl, SITEMAP_PATHS)
})

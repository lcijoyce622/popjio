import { robotsTxt } from '../../shared/rules/seo'

// 打包時產生固定的 robots.txt,指向 sitemap
export default defineEventHandler((event) => {
  setResponseHeader(event, 'content-type', 'text/plain; charset=utf-8')
  return robotsTxt(useRuntimeConfig().public.siteUrl)
})

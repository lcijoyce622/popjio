import { OG_IMAGE_PATH, SITE_NAME } from '#shared/constants/seo'
import { absoluteUrl, pageTitle } from '#shared/rules/seo'

// 每頁的標題、描述與分享預覽(og:*、twitter:*);網址都從設定的正式網址 siteUrl 組
export function usePageSeo(input: { title: MaybeRefOrGetter<string>; description: string }) {
  const siteUrl = useRuntimeConfig().public.siteUrl
  const route = useRoute()
  // 分頁標題由 app.vue 的 titleTemplate 加站名;分享預覽的 og:title 在這裡加
  useSeoMeta({
    title: input.title,
    description: input.description,
    ogTitle: () => pageTitle(toValue(input.title)),
    ogDescription: input.description,
    ogSiteName: SITE_NAME,
    ogType: 'website',
    ogUrl: () => absoluteUrl(siteUrl, route.path),
    ogImage: absoluteUrl(siteUrl, OG_IMAGE_PATH),
    twitterCard: 'summary_large_image',
  })
}

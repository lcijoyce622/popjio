import { buildListingsFile, attachImages } from '../../shared/rules/publish'
import { formatBuildError, formatSummary } from '../../shared/rules/summary'
import { devCache } from './dev-cache'
import { writeBuildSummary } from './build-summary'
import { loadSelfImages } from './self-images'
import { prerenderOnce } from './prerender-once'
import { readSheet } from './sheet-source'

// 讀試算表 → 檢查每一列 → 下載轉檔自助刊登的圖 → 寫執行摘要;資料檔與圖片路由共用同一份結果
async function build() {
  if (import.meta.dev) console.info('[listings] 讀試算表')
  const config = useRuntimeConfig()
  const now = new Date()
  const result = await readSheet({
    source: config.listingsSource,
    sheetId: config.sheetId,
    credentialsJson: config.googleSaReadonlyJson,
    now,
  })
  if (!result.ok) {
    await writeBuildSummary(formatBuildError(result.error), config.buildSummaryPath)
    throw createError({
      statusCode: 500,
      statusMessage: result.error.code,
      message: result.error.message,
    })
  }
  const { file, summary, imageRequests } = buildListingsFile({ rows: result.rows, now })
  const { images, skipped } = await loadSelfImages(
    { source: config.listingsSource, credentialsJson: config.googleSaReadonlyJson },
    imageRequests,
  )
  const sizes = new Map([...images].map(([src, i]) => [src, { width: i.width, height: i.height }]))
  summary.partialSkipped.push(...skipped)
  await writeBuildSummary(formatSummary(summary), config.buildSummaryPath)
  return { file: attachImages(file, imageRequests, sizes), images }
}

// 打包期間每個頁面都會來要,只做一次;開發站記住 30 秒(DEV_SHEET_CACHE_MS)
export function loadListingsBuild() {
  return prerenderOnce('listings', () => devCache('listings', build))
}

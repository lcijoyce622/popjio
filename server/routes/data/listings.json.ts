import { devCache } from '../../services/dev-cache'
import { prerenderOnce } from '../../services/prerender-once'
import { writeBuildSummary } from '../../services/build-summary'
import { readSheet } from '../../services/sheet-source'
import { buildListingsFile } from '../../../shared/rules/publish'
import { formatBuildError, formatSummary } from '../../../shared/rules/summary'

// 打包期間每個頁面都會來要資料,只讀一次試算表;開發站讀到的結果記住 30 秒(DEV_SHEET_CACHE_MS)
export default defineEventHandler(() =>
  prerenderOnce('listings', () => devCache('listings', loadListings)),
)

async function loadListings() {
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
  const { file, summary } = buildListingsFile({ rows: result.rows, now })
  await writeBuildSummary(formatSummary(summary), config.buildSummaryPath)
  return file
}

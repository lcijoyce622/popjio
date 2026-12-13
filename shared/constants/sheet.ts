import {
  CATEGORIES_COUNT,
  DISTRICT_MAX_LENGTH,
  EXCERPT_LENGTH,
  EXCERPT_MAX_LINE_BREAKS,
  FEE_MAX_LENGTH,
} from './listing'

export const SHEET_NAMES = { main: '總表', blocklist: '排除名單' } as const

export interface SheetColumn {
  header: string
  field: string
  required: boolean
}

// header = 試算表標題;field = 解析時用的欄位名。沒列到的欄位(備註、按讚數…)一律不讀
export const MAIN_COLUMNS = [
  { header: '貼文網址', field: 'permalink', required: true },
  { header: '收錄日', field: 'listedAt', required: true },
  { header: '類型', field: 'type', required: true },
  { header: '細項', field: 'subtype', required: true },
  { header: '類別', field: 'categories', required: true },
  { header: '縣市', field: 'county', required: true },
  { header: '行政區', field: 'district', required: false },
  { header: '開頭一小段', field: 'excerpt', required: true },
  { header: 'Threads 帳號', field: 'threads', required: false },
  { header: 'IG 帳號', field: 'ig', required: false },
  { header: '費用', field: 'fee', required: false },
  { header: '機構', field: 'isOrg', required: false },
  { header: '狀態', field: 'status', required: true },
] as const satisfies readonly SheetColumn[]

export const BLOCKLIST_COLUMNS = [
  { header: '帳號', field: 'account', required: true },
  { header: '原因', field: 'reason', required: false },
  { header: '日期', field: 'date', required: false },
] as const satisfies readonly SheetColumn[]

export const LISTING_STATUS = ['待審', '上架', '退回', '已下架', '失效'] as const
export const ACTIVE_STATUS = '上架'

// 讀試算表 API 的逾時
export const SHEET_FETCH_TIMEOUT_MS = 20000

// 空白視為否
export const ORG_VALUES = { yes: '是', no: '否' } as const

export const SKIP_REASONS = {
  status: `狀態不在清單(${LISTING_STATUS.join('、')})`,
  permalink: '貼文網址不是 Threads 貼文',
  listedAt: '收錄日格式不對(要 YYYY-MM-DD)',
  listedAtFuture: '收錄日在未來',
  type: '類型不在清單',
  subtype: '細項不在這個類型的清單',
  subtypeForModel: '徵模特不用填細項',
  categoriesCount: `類別要 ${CATEGORIES_COUNT.min} 到 ${CATEGORIES_COUNT.max} 個`,
  category: '類別不在清單',
  county: '縣市不在清單(全台 22 縣市或「未提」)',
  district: `行政區最多 ${DISTRICT_MAX_LENGTH} 字,不能有網址、電話、LINE、信箱或角括號`,
  excerptLength: `開頭一小段要 ${EXCERPT_LENGTH.min} 到 ${EXCERPT_LENGTH.max} 字`,
  excerptLineBreaks: `開頭一小段最多換行 ${EXCERPT_MAX_LINE_BREAKS} 次`,
  excerptForbidden: '開頭一小段不能有網址、電話、LINE、信箱或角括號',
  threads: 'Threads 帳號格式不對',
  ig: 'IG 帳號格式不對',
  fee: `費用最多 ${FEE_MAX_LENGTH} 字,不能有網址、電話、LINE、信箱或角括號`,
  isOrg: '機構只能填「是」「否」或空白',
  duplicate: (firstRow: number) => `id 重複(同第 ${firstRow} 列)`,
} as const

export type SkipReasonKey = Exclude<keyof typeof SKIP_REASONS, 'duplicate'>

// 開發站讀到試算表後記住多久(毫秒):連開多頁不會一直重讀、被 Google 限流;打包和上線不記
export const DEV_SHEET_CACHE_MS = 30000

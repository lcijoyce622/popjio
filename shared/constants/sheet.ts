import { FORM_QUESTIONS, IMAGE_MAX_MB } from './form'
import {
  CATEGORIES_COUNT,
  COUNTIES,
  DISTRICT_MAX_LENGTH,
  EXCERPT_LENGTH,
  EXCERPT_MAX_LINE_BREAKS,
  SELF_EXCERPT_LENGTH,
  FEE_MAX_LENGTH,
} from './listing'

export const SHEET_NAMES = {
  main: '總表',
  blocklist: '排除名單',
  pending: '待審清單',
  processed: '已處理',
} as const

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

// 待審清單(Google 表單的回應分頁):標題 = 表單題目,見 form.ts;「電子郵件地址」等沒列到的欄一律不讀
const pending = (header: string, field: string, required = true): SheetColumn => ({
  header,
  field,
  required,
})

export const PENDING_COLUMNS: readonly SheetColumn[] = [
  pending(FORM_QUESTIONS.submittedAt, 'submittedAt'),
  pending(FORM_QUESTIONS.type, 'type'),
  pending(FORM_QUESTIONS.subtype.course, 'subtype_course'),
  pending(FORM_QUESTIONS.subtype.seeking, 'subtype_seeking'),
  pending(FORM_QUESTIONS.subtype.space, 'subtype_space'),
  pending(FORM_QUESTIONS.categories, 'categories'),
  pending(FORM_QUESTIONS.county, 'county'),
  ...COUNTIES.map((c) => pending(FORM_QUESTIONS.district(c.label), `district_${c.code}`)),
  pending(FORM_QUESTIONS.excerpt, 'excerpt'),
  pending(FORM_QUESTIONS.threads, 'threads'),
  pending(FORM_QUESTIONS.ig, 'ig'),
  // 後加的題目(只有 IG、貼文網址、上傳圖片):欄位不存在時當空白
  pending(FORM_QUESTIONS.igOnly, 'igOnly', false),
  pending(FORM_QUESTIONS.post, 'post', false),
  pending(FORM_QUESTIONS.image, 'image', false),
  pending(FORM_QUESTIONS.approved, 'approved'),
  pending(FORM_QUESTIONS.approvedAt, 'approvedAt'),
  pending(FORM_QUESTIONS.rejectReason, 'rejectReason'),
]

// 審核狀態寫回(T-016):待審清單、已處理的「狀態」欄由程式寫
export const REVIEW_STATUS = {
  waiting: '待審核',
  listed: '已上架',
  rejected: '已退回',
  unlisted: '已下架',
} as const

export const reviewSkippedStatus = (reason: string): string => `沒上架:${reason}`

// 待審清單多的一欄、已處理多的兩欄(已處理其他欄跟待審清單一樣)
export const PENDING_STATUS_HEADER = '狀態'
export const PROCESSED_EXTRA_HEADERS = { status: '狀態', listedOn: '上架日期' } as const

// 打包時讀每列目前的狀態,寫回時比對有沒有變;都選填
export const REVIEW_STATE_COLUMNS: readonly SheetColumn[] = [
  { header: PROCESSED_EXTRA_HEADERS.status, field: 'reviewStatus', required: false },
  { header: PROCESSED_EXTRA_HEADERS.listedOn, field: 'listedOn', required: false },
]

export const BLOCKED_REASON = '帳號在排除名單'
export const NOT_LISTED_REASON = '沒放上網站'
export const PROCESSED_MISSING_WARNING = '找不到「已處理」分頁,這次當成沒有已處理的列'
export const WRITEBACK_FILE_WARNING = '寫回清單沒寫成,這次不會寫回試算表'
export const duplicateOfProcessed = (row: number): string => `跟已處理第 ${row} 列重複`
export const UNIDENTIFIED_REASON = '時間戳記看不懂,無法寫回'
export const ROW_NOT_FOUND_REASON = '找不到這列'
export const rowAmbiguousReason = (count: number): string => `同一個時間戳記有 ${count} 列`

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
  selfExcerptLength: `說明要 ${SELF_EXCERPT_LENGTH.min} 到 ${SELF_EXCERPT_LENGTH.max} 字`,
  submittedAt: '送出時間格式不對',
  approvedAt: '通過日期格式不對(要 YYYY-MM-DD)',
  approvedAtFuture: '通過日期在未來',
  noAccount: 'Threads 和 IG 帳號至少要填一個',
  districtNotInCounty: '行政區不在這個縣市',
  duplicate: (firstRow: number) => `id 重複(同第 ${firstRow} 列)`,
} as const

// 圖片、貼文沒放上網站的原因;摘要裡前面再帶「第 N 張:」或「貼文:」
export const IMAGE_PROBLEMS = {
  unreachable: (detail: string) => `圖片讀不到(${detail})`,
  tooLarge: `圖片超過 ${IMAGE_MAX_MB} MB`,
  notImage: '圖片不是圖片檔',
} as const

export const POST_PROBLEMS = {
  notThreadsPost: '貼文:不是 Threads 貼文網址',
  notOwner: '貼文:不是這個 Threads 帳號發的',
} as const

export type SkipReasonKey = Exclude<keyof typeof SKIP_REASONS, 'duplicate'>

// 開發站讀到試算表後記住多久(毫秒):連開多頁不會一直重讀、被 Google 限流;打包和上線不記
export const DEV_SHEET_CACHE_MS = 30000

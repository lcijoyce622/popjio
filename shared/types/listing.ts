import type { CategoryCode, CountyCode, ListingType } from '../constants/listing'

export type Source = 'curated' | 'self'

export interface ListingImage {
  src: string
  width: number
  height: number
}

export interface Listing {
  id: string
  source: Source
  type: ListingType
  subtype: string | null
  categories: CategoryCode[]
  county: CountyCode
  district: string | null
  excerpt: string
  permalink: string | null
  threads: string | null
  ig: string | null
  fee: string | null
  isOrg: boolean
  listedAt: string
  // 發文日(YYYY-MM-DD):整理的貼文 = 收錄日(匯入時就是 Threads 發文日期);自助刊登 = 送出表單那天
  postedOn: string
  // 自助刊登的圖(網站自己的路徑);沒圖或整理的貼文是空陣列
  images: ListingImage[]
}

export interface ListingsFile {
  items: Listing[]
  updatedOn: string | null
  builtAt: string
  // 只有 meta 範圍會填:每種入口的刊登數
  counts?: Partial<Record<ListingType, number>>
}

export interface SkippedRow {
  sheet: string
  row: number
  id: string | null
  reason: string
}

export type RowResult = { ok: true; listing: Listing } | { ok: false; skipped: SkippedRow }

// 待審清單一列:postProblem 有值表示貼文網址沒放(那則照常上架)
export type PendingRowResult =
  | { ok: true; listing: Listing; imageFileIds: string[]; postProblem: string | null }
  | { ok: false; skipped: SkippedRow }

// 要下載的一張圖:第 index 張(從 1 起算)、雲端硬碟檔案代碼、待審清單列號
export interface ImageRequest {
  id: string
  index: number
  fileId: string
  row: number
  // 這列在哪個分頁(待審清單或已處理),摘要寫跳過原因用
  sheet: string
}

export interface BuildError {
  code: 'SHEET_UNREACHABLE' | 'SHEET_FORMAT'
  message: string
}

// values 的 key 是欄位名(SheetColumn.field),row 是試算表上的列號(標題是第 1 列)
export interface SheetRecord {
  row: number
  values: Record<string, string>
}

export interface SheetRows {
  main: SheetRecord[]
  blocklist: SheetRecord[]
  pending: SheetRecord[]
  // 已處理(審完搬過來的自助刊登);分頁不存在時是空陣列
  processed: SheetRecord[]
  // 待審清單、已處理每列目前的「狀態」「上架日期」(欄位名 reviewStatus、listedOn),寫回時比對有沒有變
  reviewState: { pending: SheetRecord[]; processed: SheetRecord[] }
}

// warnings:不擋打包、但要寫進摘要的提醒(例如找不到「已處理」分頁)
export type SheetResult =
  { ok: true; rows: SheetRows; warnings: string[] } | { ok: false; error: BuildError }

export type ReviewSheet = 'pending' | 'processed'

// 寫回清單一筆:status = 只寫狀態;move = 搬到已處理;dropLeftover = 上次搬到一半留下的,刪掉待審清單那列
export interface ReviewWritebackEntry {
  sheet: ReviewSheet
  id: string
  row: number
  action: 'status' | 'move' | 'dropLeftover'
  status: string
  listedOn: string | null
}

// 打包時算好、正式站部署成功後照著寫回試算表;只放分頁、列號、id、狀態、日期
export interface ReviewWritebackPlan {
  builtOn: string
  entries: ReviewWritebackEntry[]
  unidentified: { sheet: ReviewSheet; row: number; reason: string }[]
}

export interface BuildSummary {
  read: number
  listed: number
  notActive: number
  blocked: number
  skipped: SkippedRow[]
  // 那則上架了、但圖片或貼文沒放上網站的(原因前面帶「第 N 張:」或「貼文:」)
  partialSkipped: SkippedRow[]
  // 排除名單擋下的列(寫回時當成沒上架的原因)
  blockedRows: SkippedRow[]
  // 不擋打包的提醒,摘要每則一行
  warnings: string[]
}

export interface ListFilters {
  categories: CategoryCode[]
  county: CountyCode | ''
  q: string
  subtype: string | ''
  onlyNew: boolean
}

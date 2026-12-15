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
}

export type SheetResult = { ok: true; rows: SheetRows } | { ok: false; error: BuildError }

export interface BuildSummary {
  read: number
  listed: number
  notActive: number
  blocked: number
  skipped: SkippedRow[]
  // 那則上架了、但圖片或貼文沒放上網站的(原因前面帶「第 N 張:」或「貼文:」)
  partialSkipped: SkippedRow[]
}

export interface ListFilters {
  categories: CategoryCode[]
  county: CountyCode | ''
  q: string
  subtype: string | ''
  onlyNew: boolean
}

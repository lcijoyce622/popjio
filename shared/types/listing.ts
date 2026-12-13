import type { CategoryCode, CountyCode, ListingType } from '../constants/listing'

export type Source = 'curated' | 'self'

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
}

export type SheetResult = { ok: true; rows: SheetRows } | { ok: false; error: BuildError }

export interface BuildSummary {
  read: number
  listed: number
  notActive: number
  blocked: number
  skipped: SkippedRow[]
}

export interface ListFilters {
  categories: CategoryCode[]
  county: CountyCode | ''
  q: string
  subtype: string | ''
  onlyNew: boolean
}

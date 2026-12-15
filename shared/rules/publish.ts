import { APPROVED_VALUE } from '../constants/form'
import {
  ACTIVE_STATUS,
  BLOCKED_REASON,
  LISTING_STATUS,
  SHEET_NAMES,
  SKIP_REASONS,
  duplicateOfProcessed,
} from '../constants/sheet'
import type {
  BuildSummary,
  ImageRequest,
  Listing,
  ListingsFile,
  SheetRecord,
  SheetRows,
  SkippedRow,
} from '../types/listing'
import { normalizeAccount } from './account'
import { toTaipeiDate } from './date'
import { parseMainRow } from './parse'
import { parsePendingRow, parseSubmittedAt, selfImagePath, selfListingId } from './pending'
import { parsePermalink } from './permalink'

function blockedAccounts(rows: SheetRecord[]): Set<string> {
  const accounts = new Set<string>()
  for (const row of rows) {
    const account = normalizeAccount(row.values.account ?? '')
    if (account) accounts.add(account)
  }
  return accounts
}

// 比對 Threads 帳號、IG 帳號,以及貼文網址裡的帳號
function isBlocked(listing: Listing, blocked: Set<string>): boolean {
  const postAccount = listing.permalink ? parsePermalink(listing.permalink)?.account : undefined
  return [listing.threads, listing.ig, postAccount].some((a) => a != null && blocked.has(a))
}

// 只放「上架、格式合格、id 不重複、帳號不在排除名單」的列;內容不到期
// 總表之後處理已處理、待審清單(勾通過、沒填退回原因的列);總表跟表單兩邊 id 前綴不同,不會撞
export function buildListingsFile(input: { rows: SheetRows; now: Date }): {
  file: ListingsFile
  summary: BuildSummary
  imageRequests: ImageRequest[]
} {
  const today = toTaipeiDate(input.now)
  const blocked = blockedAccounts(input.rows.blocklist)
  const firstRowById = new Map<string, number>()
  const items: Listing[] = []
  const skipped: SkippedRow[] = []
  const partialSkipped: SkippedRow[] = []
  const imageRequests: ImageRequest[] = []
  const summary: BuildSummary = {
    read: 0,
    listed: 0,
    notActive: 0,
    blocked: 0,
    skipped,
    partialSkipped,
    blockedRows: [],
    warnings: [],
  }

  // id 重複、排除名單、放進資料檔:兩個分頁同一套;回 true 表示放進去了
  function accept(listing: Listing, sheet: string, row: number): boolean {
    const firstRow = firstRowById.get(listing.id)
    if (firstRow !== undefined) {
      skipped.push({ sheet, row, id: listing.id, reason: SKIP_REASONS.duplicate(firstRow) })
      return false
    }
    firstRowById.set(listing.id, row)
    if (isBlocked(listing, blocked)) {
      summary.blocked += 1
      summary.blockedRows.push({ sheet, row, id: listing.id, reason: BLOCKED_REASON })
      return false
    }
    items.push(listing)
    summary.listed += 1
    return true
  }

  const mainSheet = SHEET_NAMES.main
  for (const record of input.rows.main) {
    summary.read += 1
    const status = (record.values.status ?? '').trim()
    if (!(LISTING_STATUS as readonly string[]).includes(status)) {
      skipped.push({ sheet: mainSheet, row: record.row, id: null, reason: SKIP_REASONS.status })
      continue
    }
    if (status !== ACTIVE_STATUS) {
      summary.notActive += 1
      continue
    }

    const result = parseMainRow(record, mainSheet, today)
    if (!result.ok) {
      skipped.push(result.skipped)
      continue
    }
    accept(result.listing, mainSheet, record.row)
  }

  const idOf = (record: SheetRecord): string | null => {
    const parsed = parseSubmittedAt(record.values.submittedAt ?? '')
    return parsed ? selfListingId(parsed) : null
  }
  // 已處理裡每個 id 在第幾列(不管有沒有勾通過):待審清單有同一筆時,網站只認已處理那份
  const processedRowById = new Map<string, number>()
  for (const record of input.rows.processed) {
    const id = idOf(record)
    if (id !== null && !processedRowById.has(id)) processedRowById.set(id, record.row)
  }

  // 已處理、待審清單同一套:勾通過、沒填退回原因的列才放進資料檔
  function publishFormRows(records: SheetRecord[], sheet: string) {
    for (const record of records) {
      const approved = (record.values.approved ?? '').trim() === APPROVED_VALUE
      // 腳本預先放了勾選框的空列:時間戳記空白、沒勾通過,不算讀到
      if ((record.values.submittedAt ?? '').trim() === '' && !approved) continue
      summary.read += 1
      if (sheet === SHEET_NAMES.pending) {
        const id = idOf(record)
        const twinRow = id === null ? undefined : processedRowById.get(id)
        if (twinRow !== undefined) {
          skipped.push({ sheet, row: record.row, id, reason: duplicateOfProcessed(twinRow) })
          continue
        }
      }
      if (!approved || (record.values.rejectReason ?? '').trim() !== '') {
        summary.notActive += 1
        continue
      }

      const result = parsePendingRow(record, sheet, today)
      if (!result.ok) {
        skipped.push(result.skipped)
        continue
      }
      const { listing } = result
      if (!accept(listing, sheet, record.row)) continue

      if (result.postProblem !== null) {
        partialSkipped.push({
          sheet,
          row: record.row,
          id: listing.id,
          reason: result.postProblem,
        })
      }
      result.imageFileIds.forEach((fileId, i) => {
        imageRequests.push({ id: listing.id, index: i + 1, fileId, row: record.row, sheet })
      })
    }
  }

  // 已處理先、待審清單後:同一個 id 以已處理為準
  publishFormRows(input.rows.processed, SHEET_NAMES.processed)
  publishFormRows(input.rows.pending, SHEET_NAMES.pending)

  const updatedOn = items.reduce<string | null>(
    (latest, item) => (latest === null || item.listedAt > latest ? item.listedAt : latest),
    null,
  )
  return { file: { items, updatedOn, builtAt: input.now.toISOString() }, summary, imageRequests }
}

// 把下載成功的圖照原本順序放進對應那則(失敗的那張跳過,後面的往前補);回新的資料檔,不改原物件
export function attachImages(
  file: ListingsFile,
  requests: readonly ImageRequest[],
  images: ReadonlyMap<string, { width: number; height: number }>,
): ListingsFile {
  const byId = new Map<string, ImageRequest[]>()
  for (const request of requests) {
    byId.set(request.id, [...(byId.get(request.id) ?? []), request])
  }
  const items = file.items.map((item) => {
    const mine = [...(byId.get(item.id) ?? [])].sort((a, b) => a.index - b.index)
    const attached = mine.flatMap((request) => {
      const src = selfImagePath(request.id, request.index)
      const size = images.get(src)
      return size ? [{ src, width: size.width, height: size.height }] : []
    })
    return { ...item, images: attached }
  })
  return { ...file, items }
}

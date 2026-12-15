// 審核狀態寫回(T-016):打包時算「每列該寫什麼」,寫回時依目前分頁內容算出要對試算表做的操作;不碰網路
import { APPROVED_VALUE, FORM_QUESTIONS, UNAPPROVED_VALUE } from '../constants/form'
import {
  NOT_LISTED_REASON,
  PENDING_COLUMNS,
  PENDING_STATUS_HEADER,
  PROCESSED_EXTRA_HEADERS,
  REVIEW_STATUS,
  ROW_NOT_FOUND_REASON,
  SHEET_NAMES,
  UNIDENTIFIED_REASON,
  duplicateOfProcessed,
  reviewSkippedStatus,
  rowAmbiguousReason,
} from '../constants/sheet'
import type {
  ReviewSheet,
  ReviewWritebackEntry,
  ReviewWritebackPlan,
  SheetRecord,
  SheetRows,
  SkippedRow,
} from '../types/listing'
import { parseSubmittedAt, selfListingId } from './pending'
import { columnLetter, quoteSheet } from './sheet-merge'

export interface ComputeReviewWritebackInput {
  rows: SheetRows
  listedIds: ReadonlySet<string>
  skipped: readonly SkippedRow[]
  blockedRows: readonly SkippedRow[]
  today: string
}

function idOf(submittedAt: string): string | null {
  const parsed = parseSubmittedAt(submittedAt)
  return parsed ? selfListingId(parsed) : null
}

const isApproved = (r: SheetRecord) => (r.values.approved ?? '').trim() === APPROVED_VALUE
const isRejected = (r: SheetRecord) => (r.values.rejectReason ?? '').trim() !== ''
// 腳本預先放了勾選框的空列:時間戳記空白、沒勾通過
const isBlank = (r: SheetRecord) => (r.values.submittedAt ?? '').trim() === '' && !isApproved(r)

function sameFormValues(a: SheetRecord, b: SheetRecord): boolean {
  return PENDING_COLUMNS.every(
    (c) => (a.values[c.field] ?? '').trim() === (b.values[c.field] ?? '').trim(),
  )
}

function stateByRow(
  records: readonly SheetRecord[],
): Map<number, { status: string; listedOn: string }> {
  return new Map(
    records.map((r) => [
      r.row,
      { status: (r.values.reviewStatus ?? '').trim(), listedOn: (r.values.listedOn ?? '').trim() },
    ]),
  )
}

// 待審清單:退回 → 搬(已退回);上架 → 搬(已上架);勾通過沒上架 → 狀態寫原因;其他 → 待審核
// 已處理:上架中 → 已上架;原本已上架、現在沒上 → 已下架;狀態沒變的不寫
export function computeReviewWriteback(input: ComputeReviewWritebackInput): ReviewWritebackPlan {
  const entries: ReviewWritebackEntry[] = []
  const unidentified: ReviewWritebackPlan['unidentified'] = []
  const pendingState = stateByRow(input.rows.reviewState.pending)
  const processedState = stateByRow(input.rows.reviewState.processed)

  const reasonFor = (row: number): string => {
    const hit = [...input.skipped, ...input.blockedRows].find(
      (s) => s.sheet === SHEET_NAMES.pending && s.row === row,
    )
    return hit ? hit.reason : NOT_LISTED_REASON
  }

  const processedById = new Map<string, SheetRecord>()
  for (const record of input.rows.processed) {
    if (isBlank(record)) continue
    const id = idOf(record.values.submittedAt ?? '')
    if (id === null) {
      unidentified.push({ sheet: 'processed', row: record.row, reason: UNIDENTIFIED_REASON })
      continue
    }
    if (!processedById.has(id)) processedById.set(id, record)
  }

  for (const record of input.rows.pending) {
    if (isBlank(record)) continue
    const id = idOf(record.values.submittedAt ?? '')
    if (id === null) {
      unidentified.push({ sheet: 'pending', row: record.row, reason: UNIDENTIFIED_REASON })
      continue
    }
    const base = { sheet: 'pending' as const, id, row: record.row }
    const twin = processedById.get(id)
    let entry: ReviewWritebackEntry
    if (twin) {
      entry = sameFormValues(record, twin)
        ? { ...base, action: 'dropLeftover', status: '', listedOn: null }
        : {
            ...base,
            action: 'status',
            status: reviewSkippedStatus(duplicateOfProcessed(twin.row)),
            listedOn: null,
          }
    } else if (isRejected(record)) {
      entry = { ...base, action: 'move', status: REVIEW_STATUS.rejected, listedOn: null }
    } else if (isApproved(record) && input.listedIds.has(id)) {
      entry = { ...base, action: 'move', status: REVIEW_STATUS.listed, listedOn: input.today }
    } else if (isApproved(record)) {
      entry = {
        ...base,
        action: 'status',
        status: reviewSkippedStatus(reasonFor(record.row)),
        listedOn: null,
      }
    } else {
      entry = { ...base, action: 'status', status: REVIEW_STATUS.waiting, listedOn: null }
    }
    if (entry.action === 'status' && pendingState.get(record.row)?.status === entry.status) continue
    entries.push(entry)
  }

  for (const [id, record] of processedById) {
    const current = processedState.get(record.row)?.status ?? ''
    const base = { sheet: 'processed' as const, id, row: record.row, action: 'status' as const }
    if (input.listedIds.has(id)) {
      if (current !== REVIEW_STATUS.listed) {
        entries.push({ ...base, status: REVIEW_STATUS.listed, listedOn: input.today })
      }
    } else if (current === REVIEW_STATUS.listed) {
      entries.push({ ...base, status: REVIEW_STATUS.unlisted, listedOn: null })
    }
  }

  return { builtOn: input.today, entries, unidentified }
}

// ---- 寫回當下:依目前兩個分頁的內容,算出要對試算表做的操作 ----

export interface StatusCell {
  sheet: ReviewSheet
  kind: 'status' | 'listedOn'
  a1: string
  value: string
}

export interface SheetOps {
  // 已處理不存在時要建的標題列;存在時 null
  createProcessed: string[] | null
  // 第 1 列最右邊要補的標題(名稱)與要寫的格子
  headerAdds: { pending: string[]; processed: string[] }
  headerCells: { a1: string; value: string }[]
  // 已處理補過標題後的欄位順序,與「通過」「退回原因」在第幾欄(0 起算;沒有這欄是 -1)
  processedCols: string[]
  approvedCol: number
  rejectCol: number
  statusCells: StatusCell[]
  // 依 processedCols 排好的整列
  appends: string[][]
  // 「通過」欄每列要寫的勾選值(TRUE/FALSE,跟 appends 同順序)
  appendApproved: string[]
  // 待審清單要刪的列號,由大到小
  deleteRows: number[]
  notFound: { sheet: ReviewSheet; id: string; row: number; reason: string }[]
}

export const REVIEW_SHEET_TITLE: Record<ReviewSheet, string> = {
  pending: SHEET_NAMES.pending,
  processed: SHEET_NAMES.processed,
}

function a1(sheet: ReviewSheet, column: number, row: number): string {
  return `${quoteSheet(REVIEW_SHEET_TITLE[sheet])}!${columnLetter(column)}${row}`
}

// 依時間戳記換 id,記下每個 id 在哪幾列
function rowsById(table: readonly string[][]): Map<string, number[]> {
  const header = (table[0] ?? []).map((h) => h.trim())
  const col = header.indexOf(FORM_QUESTIONS.submittedAt)
  const map = new Map<string, number[]>()
  if (col === -1) return map
  table.slice(1).forEach((cells, i) => {
    const id = idOf(cells[col] ?? '')
    if (id !== null) map.set(id, [...(map.get(id) ?? []), i + 2])
  })
  return map
}

export function planSheetOps(input: {
  pendingTable: readonly string[][]
  processedTable: readonly string[][] | null
  plan: ReviewWritebackPlan
}): SheetOps {
  const pendingHeader = (input.pendingTable[0] ?? []).map((h) => h.trim())
  const pendingAdds = pendingHeader.includes(PENDING_STATUS_HEADER) ? [] : [PENDING_STATUS_HEADER]
  const pendingCols = [...pendingHeader, ...pendingAdds]

  const formHeaders = pendingHeader.filter((h) => h !== PENDING_STATUS_HEADER)
  const extra = [PROCESSED_EXTRA_HEADERS.status, PROCESSED_EXTRA_HEADERS.listedOn]
  const createProcessed = input.processedTable === null ? [...formHeaders, ...extra] : null
  const processedHeader = (createProcessed ?? input.processedTable?.[0] ?? []).map((h) => h.trim())
  const processedAdds = [...formHeaders, ...extra].filter((h) => !processedHeader.includes(h))
  const processedCols = [...processedHeader, ...processedAdds]

  const headerCells = [
    ...pendingAdds.map((value, i) => ({ a1: a1('pending', pendingHeader.length + i, 1), value })),
    ...processedAdds.map((value, i) => ({
      a1: a1('processed', processedHeader.length + i, 1),
      value,
    })),
  ]

  const ids: Record<ReviewSheet, Map<string, number[]>> = {
    pending: rowsById(input.pendingTable),
    processed: rowsById(input.processedTable ?? []),
  }
  const cols: Record<ReviewSheet, string[]> = { pending: pendingCols, processed: processedCols }

  const ops: SheetOps = {
    createProcessed,
    headerAdds: { pending: pendingAdds, processed: processedAdds },
    headerCells,
    processedCols,
    approvedCol: processedCols.indexOf(FORM_QUESTIONS.approved),
    rejectCol: processedCols.indexOf(FORM_QUESTIONS.rejectReason),
    statusCells: [],
    appends: [],
    appendApproved: [],
    deleteRows: [],
    notFound: [],
  }

  for (const entry of input.plan.entries) {
    const found = ids[entry.sheet].get(entry.id) ?? []
    if (found.length !== 1) {
      const reason = found.length === 0 ? ROW_NOT_FOUND_REASON : rowAmbiguousReason(found.length)
      ops.notFound.push({ sheet: entry.sheet, id: entry.id, row: entry.row, reason })
      continue
    }
    const row = found[0]!
    if (entry.action === 'dropLeftover') {
      ops.deleteRows.push(row)
    } else if (entry.action === 'move') {
      const cells = input.pendingTable[row - 1] ?? []
      const valueOf = (h: string) => {
        if (h === PROCESSED_EXTRA_HEADERS.status) return entry.status
        if (h === PROCESSED_EXTRA_HEADERS.listedOn) return entry.listedOn ?? ''
        const i = pendingHeader.indexOf(h)
        return i === -1 ? '' : (cells[i] ?? '')
      }
      ops.appends.push(processedCols.map(valueOf))
      const approved = valueOf(FORM_QUESTIONS.approved).trim().toUpperCase() === APPROVED_VALUE
      ops.appendApproved.push(approved ? APPROVED_VALUE : UNAPPROVED_VALUE)
      ops.deleteRows.push(row)
    } else {
      const statusCol = cols[entry.sheet].indexOf(PROCESSED_EXTRA_HEADERS.status)
      ops.statusCells.push({
        sheet: entry.sheet,
        kind: 'status',
        a1: a1(entry.sheet, statusCol, row),
        value: entry.status,
      })
      if (entry.sheet === 'processed' && entry.listedOn !== null) {
        const dateCol = cols.processed.indexOf(PROCESSED_EXTRA_HEADERS.listedOn)
        ops.statusCells.push({
          sheet: 'processed',
          kind: 'listedOn',
          a1: a1('processed', dateCol, row),
          value: entry.listedOn,
        })
      }
    }
  }
  ops.deleteRows = [...new Set(ops.deleteRows)].sort((a, b) => b - a)
  return ops
}

// 寫回清單檔讀進來後先檢查形狀(檔案是打包時寫的,但仍不直接相信)
export function isReviewWritebackPlan(value: unknown): value is ReviewWritebackPlan {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return typeof v.builtOn === 'string' && Array.isArray(v.entries) && Array.isArray(v.unidentified)
}

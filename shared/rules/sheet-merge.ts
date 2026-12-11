// 轉好的列和總表現有內容比對,算出要更新哪些格、要新增哪些列(不碰網路)
import { INTERNAL_HEADERS, LOCKED_STATUS } from '../constants/muse'
import { parseSheetDate } from './date'
import { IMPORT_HEADERS, type ConvertedRow, type ImportHeader } from './muse'
import { parsePermalink } from './permalink'

export interface CellChange {
  header: ImportHeader
  column: number // 0 起算
  before: string
  after: string
}

export interface RowUpdate {
  rowNumber: number // 試算表列號(標題是第 1 列)
  line: number // CSV 列號
  changes: CellChange[]
}

export interface RowAppend {
  line: number
  values: string[] // 依總表欄位順序
}

export type MergePlan =
  | {
      ok: true
      updates: RowUpdate[]
      appends: RowAppend[]
      unchanged: number
      // 總表裡同一則貼文有好幾列:只更新第一列,其他列號列出來
      sheetDuplicates: { rowNumber: number; firstRowNumber: number }[]
    }
  | { ok: false; missingHeaders: string[] }

function sheetKey(raw: string): string {
  return parsePermalink(raw)?.url ?? raw.trim()
}

// 日期寫法不同(2026/1/5 與 2026-01-05)視為相同
function sameValue(header: ImportHeader, before: string, after: string): boolean {
  if (before.trim() === after.trim()) return true
  if (header === '收錄日') {
    const a = parseSheetDate(before)
    return a !== null && a === parseSheetDate(after)
  }
  return false
}

export function planMerge(table: string[][], rows: ConvertedRow[]): MergePlan {
  const headerRow = (table[0] ?? []).map((h) => h.trim())
  const columnOf = new Map<string, number>()
  headerRow.forEach((h, i) => {
    if (h && !columnOf.has(h)) columnOf.set(h, i)
  })
  const missingHeaders = IMPORT_HEADERS.filter((h) => !columnOf.has(h))
  if (missingHeaders.length > 0) return { ok: false, missingHeaders }
  const col = (h: ImportHeader) => columnOf.get(h)!

  const existing = new Map<string, number>() // key → 試算表列號
  const sheetDuplicates: { rowNumber: number; firstRowNumber: number }[] = []
  table.slice(1).forEach((cells, index) => {
    const rowNumber = index + 2
    const raw = cells[col('貼文網址')] ?? ''
    if (!raw.trim()) return
    const key = sheetKey(raw)
    const first = existing.get(key)
    if (first === undefined) existing.set(key, rowNumber)
    else sheetDuplicates.push({ rowNumber, firstRowNumber: first })
  })

  const updates: RowUpdate[] = []
  const appends: RowAppend[] = []
  let unchanged = 0
  for (const row of rows) {
    const rowNumber = existing.get(row.key)
    if (rowNumber === undefined) {
      const values = headerRow.map(() => '')
      for (const h of IMPORT_HEADERS) values[col(h)] = row.cells[h]
      appends.push({ line: row.line, values })
      continue
    }
    const current = table[rowNumber - 1] ?? []
    const before = (h: ImportHeader) => current[col(h)] ?? ''
    const locked = (LOCKED_STATUS as readonly string[]).includes(before('狀態').trim())
    const changes: CellChange[] = []
    for (const header of IMPORT_HEADERS) {
      // 貼文網址是對應用的鍵,不改寫法
      if (header === '貼文網址') continue
      // 已下架、失效是營運者手動改的,狀態與退回原因不動
      if (locked && (header === '狀態' || header === INTERNAL_HEADERS.rejectReason)) continue
      // 備註是營運者寫的,已經有內容就不蓋掉
      if (header === INTERNAL_HEADERS.note && before(header).trim()) continue
      const after = row.cells[header]
      if (!sameValue(header, before(header), after)) {
        changes.push({ header, column: col(header), before: before(header), after })
      }
    }
    if (changes.length > 0) updates.push({ rowNumber, line: row.line, changes })
    else unchanged++
  }
  return { ok: true, updates, appends, unchanged, sheetDuplicates }
}

// 0 起算的欄號 → A1 的欄位字母(0 → A、26 → AA)
export function columnLetter(index: number): string {
  let n = index + 1
  let letters = ''
  while (n > 0) {
    const rem = (n - 1) % 26
    letters = String.fromCharCode(65 + rem) + letters
    n = Math.floor((n - 1) / 26)
  }
  return letters
}

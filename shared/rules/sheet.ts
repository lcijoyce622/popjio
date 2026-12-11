import type { SheetColumn } from '../constants/sheet'
import type { BuildError, SheetRecord } from '../types/listing'

export type MapSheetResult = { ok: true; rows: SheetRecord[] } | { ok: false; error: BuildError }

// 第一列當標題,依標題名稱對應欄位;缺必要欄位回 SHEET_FORMAT
export function mapSheetTable(
  values: string[][],
  columns: readonly SheetColumn[],
  sheetName: string,
): MapSheetResult {
  const headerRow = values[0]
  if (!headerRow) {
    return {
      ok: false,
      error: { code: 'SHEET_FORMAT', message: `${sheetName}沒有標題列` },
    }
  }

  const headers = headerRow.map((h) => h.trim())
  const indexOf = new Map<string, number>()
  for (const column of columns) {
    // 同一個標題出現兩次:取第一個
    const index = headers.indexOf(column.header)
    if (index !== -1) indexOf.set(column.field, index)
  }

  const missing = columns.filter((c) => c.required && !indexOf.has(c.field)).map((c) => c.header)
  if (missing.length > 0) {
    return {
      ok: false,
      error: { code: 'SHEET_FORMAT', message: `${sheetName}缺必要欄位:${missing.join('、')}` },
    }
  }

  const rows: SheetRecord[] = []
  values.slice(1).forEach((cells, i) => {
    const record: Record<string, string> = {}
    for (const column of columns) {
      const index = indexOf.get(column.field)
      record[column.field] = index === undefined ? '' : (cells[index] ?? '').trim()
    }
    if (Object.values(record).every((v) => v === '')) return
    rows.push({ row: i + 2, values: record })
  })
  return { ok: true, rows }
}

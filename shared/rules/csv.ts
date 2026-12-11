// CSV 文字拆成二維陣列(RFC 4180:雙引號包住的格子可以有逗號、換行,"" 代表一個 ")
// 開頭的 BOM 會去掉;整列空白的列會略過
export function parseCsv(text: string): string[][] {
  const source = text.startsWith('﻿') ? text.slice(1) : text
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false

  for (let i = 0; i < source.length; i++) {
    const ch = source[i]!
    if (quoted) {
      if (ch === '"') {
        if (source[i + 1] === '"') {
          cell += '"'
          i++
        } else {
          quoted = false
        }
      } else {
        cell += ch
      }
      continue
    }
    if (ch === '"') {
      quoted = true
    } else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && source[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else {
      cell += ch
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

// 第一列當標題,其餘列轉成「標題 → 值」;標題前後空白忽略,缺的格子當空字串
export function tableToRecords(table: string[][]): {
  headers: string[]
  records: Record<string, string>[]
} {
  const [headerRow = [], ...body] = table
  const headers = headerRow.map((h) => h.trim())
  const records = body.map((cells) => {
    const record: Record<string, string> = {}
    headers.forEach((header, index) => {
      if (header && !(header in record)) record[header] = cells[index] ?? ''
    })
    return record
  })
  return { headers, records }
}

// CSV 文字拆成二維陣列(RFC 4180:雙引號包住的格子可以有逗號、換行,"" 代表一個 ")
// 開頭的 BOM 會去掉;整列空白的列會略過
export function parseCsv(text: string): string[][] {
  return parseCsvChecked(text).rows
}

// 同 parseCsv,另外回報最後有沒有引號沒關上(代表 CSV 斷掉或被截斷)
export function parseCsvChecked(text: string): { rows: string[][]; unclosedQuote: boolean } {
  const source = text.startsWith('\uFEFF') ? text.slice(1) : text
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
  return { rows: rows.filter((r) => r.some((c) => c.trim() !== '')), unclosedQuote: quoted }
}

// 整份 CSV 文字貼進試算表時,每行文字落在 A 欄的一格,B 欄以後全空。
// 只有 A 欄有值、且 A1 看起來是 CSV 標題(有逗號、有指定的標題)才算這種格式
export function isPastedCsvColumn(table: string[][], expectedHeader: string): boolean {
  const first = table[0]?.[0] ?? ''
  if (!first.includes(',') || !first.split(',').some((h) => h.trim() === expectedHeader)) {
    return false
  }
  return table.every((row) => row.slice(1).every((cell) => cell.trim() === ''))
}

// A 欄依序用換行接回 CSV 文字(空白列當空字串)
export function joinPastedCsvColumn(table: string[][]): string {
  return table.map((row) => row[0] ?? '').join('\n')
}

// 資料列的格數和標題不同:通常是引號沒配好,欄位會錯位
export function findColumnMismatches(table: string[][]): { index: number; cells: number }[] {
  const width = table[0]?.length ?? 0
  return table
    .slice(1)
    .map((row, i) => ({ index: i + 2, cells: row.length }))
    .filter((r) => r.cells !== width)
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

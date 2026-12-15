import { describe, expect, it } from 'vitest'
import { IMPORT_HEADERS, type ConvertedRow, type ImportHeader } from '../../../shared/rules/muse'
import { formatImportReport } from '../../../shared/rules/muse-report'
import {
  columnLetter,
  parseUpdatedRows,
  planMerge,
  quoteSheet,
} from '../../../shared/rules/sheet-merge'

const HEADER = [
  '貼文網址',
  '收錄日',
  '類型',
  '細項',
  '類別',
  '縣市',
  '行政區',
  '開頭一小段',
  'Threads 帳號',
  'IG 帳號',
  '費用',
  '機構',
  '狀態',
  '退回原因',
  '按讚數',
  '留言數',
  '備註',
]

const url = (code: string) => `https://www.threads.com/@a.b/post/${code}`

function converted(
  code: string,
  overrides: Partial<Record<ImportHeader, string>> = {},
): ConvertedRow {
  const cells = Object.fromEntries(IMPORT_HEADERS.map((h) => [h, ''])) as Record<
    ImportHeader,
    string
  >
  Object.assign(cells, {
    貼文網址: url(code),
    收錄日: '2026-12-01',
    類型: '我想學',
    細項: '課程',
    類別: '美甲',
    縣市: '臺北市',
    開頭一小段: '新手美甲小班開課囉,一班四人',
    狀態: '上架',
    備註: '第三批',
    ...overrides,
  })
  return { line: 2, key: code, cells }
}

function sheetRow(code: string, overrides: Record<string, string> = {}): string[] {
  const row = converted(code).cells as Record<string, string>
  const values: Record<string, string> = { ...row, 收錄日: '2026/12/01', ...overrides }
  return HEADER.map((h) => values[h] ?? '')
}

describe('planMerge', () => {
  it('已存在就更新有變的格,不存在就新增', () => {
    const table = [HEADER, sheetRow('OLD1', { 縣市: '未提' }), sheetRow('SAME')]
    const plan = planMerge(table, [converted('OLD1'), converted('SAME'), converted('NEW1')])
    expect(plan.ok).toBe(true)
    if (!plan.ok) return
    expect(plan.unchanged).toBe(1)
    expect(plan.updates).toEqual([
      {
        rowNumber: 2,
        line: 2,
        changes: [{ header: '縣市', column: 5, before: '未提', after: '臺北市' }],
      },
    ])
    expect(plan.appends).toHaveLength(1)
    expect(plan.appends[0]!.values[HEADER.indexOf('貼文網址')]).toBe(url('NEW1'))
    expect(plan.appends[0]!.values[HEADER.indexOf('Threads 帳號')]).toBe('')
  })

  it('網址寫法不同(threads.net、查詢字串)也對得到', () => {
    const table = [HEADER, sheetRow('X', { 貼文網址: 'https://threads.net/@a.b/post/X?xmt=1' })]
    const plan = planMerge(table, [converted('X')])
    expect(plan.ok && plan.unchanged).toBe(1)
  })

  it('已下架、失效不改狀態;備註有內容不蓋掉', () => {
    const table = [HEADER, sheetRow('X', { 狀態: '已下架', 備註: '營運者寫的', 類別: '美睫' })]
    const plan = planMerge(table, [converted('X')])
    expect(plan.ok && plan.updates[0]!.changes.map((c) => c.header)).toEqual(['類別'])
  })

  it('總表缺欄位就不算', () => {
    expect(planMerge([HEADER.filter((h) => h !== '退回原因')], [])).toEqual({
      ok: false,
      missingHeaders: ['退回原因'],
    })
  })

  it('總表同一則貼文有好幾列只更新第一列', () => {
    const plan = planMerge([HEADER, sheetRow('X'), sheetRow('X')], [converted('X')])
    expect(plan.ok && plan.sheetDuplicates).toEqual([{ rowNumber: 3, firstRowNumber: 2 }])
  })
})

describe('planMerge 貼文已刪除', () => {
  it('上架列只改狀態與退回原因;總表沒有不新增;不是上架不動', () => {
    const table = [
      HEADER,
      sheetRow('LIVE', { 備註: '第二批' }),
      sheetRow('DOWN', { 狀態: '已下架' }),
      sheetRow('REJ', { 狀態: '退回', 退回原因: 'v1 不收徵人' }),
    ]
    const deleted = ['LIVE', 'DOWN', 'REJ', 'GONE'].map((key, i) => ({ line: i + 2, key }))
    const plan = planMerge(table, [], deleted)
    if (!plan.ok) throw new Error('plan')
    expect(plan.updates).toEqual([])
    expect(plan.appends).toEqual([])
    expect(plan.deletedUpdates).toEqual([
      {
        rowNumber: 2,
        line: 2,
        changes: [
          { header: '狀態', column: 12, before: '上架', after: '退回' },
          { header: '退回原因', column: 13, before: '', after: '貼文已刪除' },
        ],
      },
    ])
    expect(plan.deletedIgnored).toEqual([
      { line: 3, reason: '總表第 3 列狀態是「已下架」,不是上架,不動' },
      { line: 4, reason: '總表第 4 列狀態是「退回」,不是上架,不動' },
      { line: 5, reason: '總表沒有這則貼文,不新增' },
    ])
  })

  it('用貼文 ID 對應:帳號改名也對得到,並更新貼文網址', () => {
    const table = [HEADER, sheetRow('X', { 貼文網址: 'https://www.threads.com/@old.name/post/X' })]
    const plan = planMerge(table, [converted('X')])
    expect(plan.ok && plan.appends).toEqual([])
    expect(plan.ok && plan.updates[0]!.changes.map((c) => c.header)).toEqual(['貼文網址'])
  })
})

describe('formatImportReport', () => {
  it('預設不寫格子內容', () => {
    const rows = [converted('OLD1')]
    const plan = planMerge([HEADER, sheetRow('OLD1', { 開頭一小段: '舊的祕密內容' })], rows)
    if (!plan.ok) throw new Error('plan')
    const input = { mode: 'dry-run' as const, source: '匯入', csvRows: 1, rows, skipped: [], plan }
    expect(formatImportReport(input)).toContain('總表第 2 列(CSV 第 2 列):開頭一小段')
    expect(formatImportReport(input)).not.toContain('舊的祕密內容')
    expect(formatImportReport({ ...input, detail: true })).toContain('舊的祕密內容')
  })
})

describe('formatImportReport 貼文已刪除', () => {
  it('列出改成退回與不動的列號,不寫內容', () => {
    const table = [HEADER, sheetRow('LIVE', { 開頭一小段: '舊的祕密內容' })]
    const plan = planMerge(
      table,
      [],
      [
        { line: 2, key: 'LIVE' },
        { line: 3, key: 'GONE' },
      ],
    )
    if (!plan.ok) throw new Error('plan')
    const report = formatImportReport({
      mode: 'dry-run',
      source: '匯入',
      csvRows: 3,
      rows: [],
      skipped: [],
      plan,
      checkedOnly: 1,
    })
    expect(report).toContain('- 貼文已刪除:1 列會改成退回、1 列不動')
    expect(report).toContain('- 只有檢查結果(存在或無法確認),不動:1 列')
    expect(report).toContain('- 總表第 2 列(CSV 第 2 列)')
    expect(report).toContain('- CSV 第 3 列:總表沒有這則貼文,不新增')
    expect(report).not.toContain('舊的祕密內容')
  })
})

describe('columnLetter', () => {
  it('欄號轉字母', () => {
    expect([0, 25, 26, 27, 701].map(columnLetter)).toEqual(['A', 'Z', 'AA', 'AB', 'ZZ'])
  })
})

describe('quoteSheet、parseUpdatedRows(T-016)', () => {
  it('分頁名加單引號,裡面的單引號重複一次', () => {
    expect(quoteSheet('已處理')).toBe("'已處理'")
    expect(quoteSheet("O'Neil")).toBe("'O''Neil'")
  })

  it('append 回應的範圍取起訖列號:範圍與單格', () => {
    expect(parseUpdatedRows("'已處理'!A12:AN14")).toEqual([12, 14])
    expect(parseUpdatedRows("'已處理'!A7")).toEqual([7, 7])
    expect(parseUpdatedRows('亂寫')).toBeNull()
  })
})

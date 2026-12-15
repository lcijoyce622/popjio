import { describe, expect, it } from 'vitest'
import { formatBuildError, formatSummary } from '../../../shared/rules/summary'

describe('UNIT-18 執行摘要文字', () => {
  it('有跳過的列', () => {
    const text = formatSummary({
      read: 10,
      listed: 7,
      notActive: 1,
      blocked: 0,
      partialSkipped: [],
      blockedRows: [],
      warnings: [],
      skipped: [
        { sheet: '總表', row: 7, id: null, reason: 'Threads 帳號格式不對' },
        { sheet: '總表', row: 9, id: 'DAbc', reason: 'id 重複(同第 2 列)' },
      ],
    })
    expect(text).toContain('讀到 10 列')
    expect(text).toContain('上架 7 則')
    expect(text).toContain('跳過 2 列')
    expect(text).toContain('| 總表 | 7 | — | Threads 帳號格式不對 |')
    expect(text).toContain('| 總表 | 9 | DAbc | id 重複(同第 2 列) |')
  })

  it('沒有跳過的列', () => {
    const text = formatSummary({
      read: 3,
      listed: 3,
      notActive: 0,
      blocked: 0,
      partialSkipped: [],
      blockedRows: [],
      warnings: [],
      skipped: [],
    })
    expect(text).toContain('沒有跳過的列')
  })

  it('打包失敗', () => {
    const text = formatBuildError({ code: 'SHEET_FORMAT', message: '總表缺必要欄位:類型' })
    expect(text).toContain('打包失敗:SHEET_FORMAT 總表缺必要欄位:類型')
  })
})

describe('T-007 UNIT-20 執行摘要(AC-4)', () => {
  it('待審清單跳過一列、圖片失敗一張', () => {
    const text = formatSummary({
      read: 5,
      listed: 3,
      notActive: 1,
      blocked: 0,
      blockedRows: [],
      warnings: [],
      skipped: [
        {
          sheet: '待審清單',
          row: 3,
          id: 'S-20261211-153045',
          reason: 'Threads 和 IG 帳號至少要填一個',
        },
      ],
      partialSkipped: [
        { sheet: '待審清單', row: 4, id: 'S-20261211-160000', reason: '第 2 張:圖片不是圖片檔' },
      ],
    })
    expect(text).toContain('| 待審清單 | 3 | S-20261211-153045 | Threads 和 IG 帳號至少要填一個 |')
    expect(text).toContain('部分內容沒放上網站 1 項')
    expect(text).toContain('| 待審清單 | 4 | S-20261211-160000 | 第 2 張:圖片不是圖片檔 |')
    expect(text).not.toContain('想學嫁接睫毛')
  })
})

describe('T-016 UNIT-16 摘要印提醒(AC-7、AC-8)', () => {
  it('warnings 每則一行「- 提醒:」', () => {
    const text = formatSummary({
      read: 1,
      listed: 1,
      notActive: 0,
      blocked: 0,
      blockedRows: [],
      warnings: ['找不到「已處理」分頁,這次當成沒有已處理的列'],
      skipped: [],
      partialSkipped: [],
    })
    expect(text).toContain('- 提醒:找不到「已處理」分頁,這次當成沒有已處理的列')
  })
})

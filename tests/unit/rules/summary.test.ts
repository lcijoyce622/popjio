import { describe, expect, it } from 'vitest'
import { formatBuildError, formatSummary } from '../../../shared/rules/summary'

describe('UNIT-18 執行摘要文字', () => {
  it('有跳過的列', () => {
    const text = formatSummary({
      read: 10,
      listed: 7,
      notActive: 1,
      blocked: 0,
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
    const text = formatSummary({ read: 3, listed: 3, notActive: 0, blocked: 0, skipped: [] })
    expect(text).toContain('沒有跳過的列')
  })

  it('打包失敗', () => {
    const text = formatBuildError({ code: 'SHEET_FORMAT', message: '總表缺必要欄位:類型' })
    expect(text).toContain('打包失敗:SHEET_FORMAT 總表缺必要欄位:類型')
  })
})

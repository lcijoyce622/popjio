import { describe, expect, it } from 'vitest'
import { BLOCKLIST_COLUMNS, MAIN_COLUMNS } from '../../../shared/constants/sheet'
import { mapSheetTable } from '../../../shared/rules/sheet'

const FULL_HEADER = MAIN_COLUMNS.map((c) => c.header)

function mainRow(n: number): string[] {
  return FULL_HEADER.map((h) => `${h}-${n}`)
}

describe('UNIT-09 依標題取值、插一欄結果不變', () => {
  it('A、B 兩版 rows 相同,且沒有按讚數', () => {
    const rowsA = [mainRow(2), mainRow(3), mainRow(4)]
    const a = [FULL_HEADER, ...rowsA]

    // B 版:在「類型」前插「按讚數」,把「縣市」移到最後
    const order = FULL_HEADER.filter((h) => h !== '縣市')
    const typeAt = order.indexOf('類型')
    const headerB = [...order.slice(0, typeAt), '按讚數', ...order.slice(typeAt), '縣市']
    const b = [
      headerB,
      ...rowsA.map((row) => {
        const get = (h: string) => row[FULL_HEADER.indexOf(h)]!
        return headerB.map((h) => (h === '按讚數' ? '88' : get(h)))
      }),
    ]

    const ra = mapSheetTable(a, MAIN_COLUMNS, '總表')
    const rb = mapSheetTable(b, MAIN_COLUMNS, '總表')
    expect(ra.ok).toBe(true)
    expect(rb.ok).toBe(true)
    if (!ra.ok || !rb.ok) return
    expect(rb.rows).toEqual(ra.rows)
    for (const r of rb.rows) {
      expect(Object.keys(r.values)).not.toContain('按讚數')
    }
  })
})

describe('UNIT-10 全空列略過、列號對試算表', () => {
  it('列號為 2 與 4', () => {
    const empty = FULL_HEADER.map(() => '')
    const result = mapSheetTable([FULL_HEADER, mainRow(2), empty, mainRow(4)], MAIN_COLUMNS, '總表')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.rows.map((r) => r.row)).toEqual([2, 4])
  })
})

describe('ERR-05 缺必要欄位', () => {
  it('總表缺類型', () => {
    const header = FULL_HEADER.filter((h) => h !== '類型')
    expect(mapSheetTable([header], MAIN_COLUMNS, '總表')).toEqual({
      ok: false,
      error: { code: 'SHEET_FORMAT', message: '總表缺必要欄位:類型' },
    })
  })

  it('排除名單缺帳號', () => {
    expect(mapSheetTable([['原因', '日期']], BLOCKLIST_COLUMNS, '排除名單')).toEqual({
      ok: false,
      error: { code: 'SHEET_FORMAT', message: '排除名單缺必要欄位:帳號' },
    })
  })
})

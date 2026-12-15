import { describe, expect, it } from 'vitest'
import { BLOCKLIST_COLUMNS, MAIN_COLUMNS, PENDING_COLUMNS } from '../../../shared/constants/sheet'
import { addDays, toTaipeiDate } from '../../../shared/rules/date'
import {
  mapSheets,
  parseServiceAccountKey,
  pickSheetRanges,
  readSheet,
} from '../../../server/services/sheet-source'

const NOW = new Date('2026-12-11T04:00:00Z')

describe('ERR-07 範例資料的日期換算', () => {
  it('{{today-3}} 變 2026-12-08,沒有 {{ 殘留', async () => {
    const result = await readSheet({ source: 'sample', sheetId: '', credentialsJson: '', now: NOW })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const model = result.rows.main.find((r) => r.values.permalink?.includes('SAMPLE02'))
    expect(model?.values.listedAt).toBe('2026-12-08')
    expect(JSON.stringify(result.rows)).not.toContain('{{')
  })
})

describe('ERR-08 讀不到試算表', () => {
  it('沒設定、金鑰不是 JSON', async () => {
    expect(
      await readSheet({ source: 'google', sheetId: '', credentialsJson: '', now: NOW }),
    ).toEqual({
      ok: false,
      error: { code: 'SHEET_UNREACHABLE', message: '沒有設定試算表代碼或服務帳號金鑰' },
    })
    expect(
      await readSheet({ source: 'google', sheetId: 'x', credentialsJson: 'not json', now: NOW }),
    ).toEqual({
      ok: false,
      error: { code: 'SHEET_UNREACHABLE', message: '服務帳號金鑰不是有效的 JSON' },
    })
  })
})

describe('ERR-12 金鑰被 Nuxt 轉成物件時照樣讀得到', () => {
  it('文字與物件都取得 client_email 與 private_key;缺欄位或壞 JSON 回 null', () => {
    const key = { client_email: 'a@b.iam.gserviceaccount.com', private_key: 'PEM' }
    expect(parseServiceAccountKey(JSON.stringify(key))).toEqual(key)
    expect(parseServiceAccountKey({ ...key, type: 'service_account' })).toEqual(key)
    expect(parseServiceAccountKey({ client_email: 'a@b' })).toBeNull()
    expect(parseServiceAccountKey('not json')).toBeNull()
    expect(parseServiceAccountKey(null)).toBeNull()
  })
})

describe('T-007 UNIT-24 範例資料有待審清單(AC-1)', () => {
  it('8 列,通過日期換成實際日期', async () => {
    const result = await readSheet({ source: 'sample', sheetId: '', credentialsJson: '', now: NOW })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.rows.pending).toHaveLength(8)
    for (const row of result.rows.pending) {
      expect(row.values.approvedAt).toBe(addDays(toTaipeiDate(NOW), -20))
    }
  })
})

describe('T-007 ERR-01 待審清單分頁不存在(規格:錯誤)', () => {
  it('空表 → SHEET_FORMAT「待審清單沒有標題列」', () => {
    expect(
      mapSheets(
        [MAIN_COLUMNS.map((c) => c.header)],
        [BLOCKLIST_COLUMNS.map((c) => c.header)],
        [],
        null,
      ),
    ).toEqual({
      ok: false,
      error: { code: 'SHEET_FORMAT', message: '待審清單沒有標題列' },
    })
  })
})

// T-016:已處理分頁
const mainTable = [MAIN_COLUMNS.map((c) => c.header)]
const blocklistTable = [BLOCKLIST_COLUMNS.map((c) => c.header)]
const pendingHeader = PENDING_COLUMNS.map((c) => c.header)
const pendingTable = [pendingHeader]

describe('T-016 UNIT-09 打包讀到已處理分頁(AC-5)', () => {
  it('標題列加一列資料 → rows.processed 一列、沒有提醒', () => {
    const row = pendingHeader.map((h) => (h === '時間戳記' ? '2026/12/08 上午 10:00:00' : ''))
    const processed = [
      [...pendingHeader, '狀態', '上架日期'],
      [...row, '已上架', '2026-12-08'],
    ]
    const result = mapSheets(mainTable, blocklistTable, pendingTable, processed)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.rows.processed).toHaveLength(1)
    expect(result.warnings).toEqual([])
  })
})

describe('T-016 UNIT-10 已處理分頁不存在 → 照常、提醒一行(AC-7)', () => {
  it('processed 是 null', () => {
    const result = mapSheets(mainTable, blocklistTable, pendingTable, null)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.rows.processed).toEqual([])
    expect(result.warnings).toEqual(['找不到「已處理」分頁,這次當成沒有已處理的列'])
  })
})

describe('T-016 ERR-01 必要分頁缺 → 打包失敗、說缺哪個(規格:錯誤)', () => {
  it('缺待審清單', () => {
    expect(pickSheetRanges(['總表', '排除名單'])).toEqual({
      ok: false,
      error: { code: 'SHEET_FORMAT', message: '找不到分頁「待審清單」' },
    })
  })
})

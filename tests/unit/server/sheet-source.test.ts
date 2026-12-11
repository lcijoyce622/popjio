import { describe, expect, it } from 'vitest'
import { parseServiceAccountKey, readSheet } from '../../../server/services/sheet-source'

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

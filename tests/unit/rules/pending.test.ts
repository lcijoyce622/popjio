import { describe, expect, it } from 'vitest'
import { FORM_QUESTIONS } from '../../../shared/constants/form'
import { PENDING_COLUMNS, SHEET_NAMES } from '../../../shared/constants/sheet'
import {
  parseDriveFileIds,
  parsePendingRow,
  parseSubmittedAt,
  selfListingId,
} from '../../../shared/rules/pending'
import { mapSheetTable } from '../../../shared/rules/sheet'
import type { SheetRecord } from '../../../shared/types/listing'

const TODAY = '2026-12-14'
const SHEET = SHEET_NAMES.pending

const base: Record<string, string> = {
  submittedAt: '2026/12/11 下午 3:30:45',
  type: '我想找老師或當學徒',
  subtype_course: '',
  subtype_seeking: '想當學徒',
  subtype_space: '',
  categories: '美甲, 美睫',
  county: '臺北市',
  district_taipei: '大安區',
  excerpt: '想找美甲老師帶我入門,平日晚上可以',
  threads: '@ABC.Def',
  ig: '',
  image: '',
  approved: 'TRUE',
  approvedAt: '2026/12/12',
  rejectReason: '',
}

function record(overrides: Record<string, string> = {}, row = 2): SheetRecord {
  return { row, values: { ...base, ...overrides } }
}

function reasonOf(overrides: Record<string, string>): string | null {
  const result = parsePendingRow(record(overrides), SHEET, TODAY)
  return result.ok ? null : result.skipped.reason
}

describe('T-007 UNIT-04 待審清單欄位對照(AC-1)', () => {
  it('少「通過日期」一欄 → SHEET_FORMAT', () => {
    const headers = PENDING_COLUMNS.map((c) => c.header).filter(
      (h) => h !== FORM_QUESTIONS.approvedAt,
    )
    expect(mapSheetTable([headers], PENDING_COLUMNS, SHEET_NAMES.pending)).toEqual({
      ok: false,
      error: { code: 'SHEET_FORMAT', message: '待審清單缺必要欄位:通過日期' },
    })
  })
})

describe('T-007 UNIT-05 送出時間轉 id(AC-6)', () => {
  const idOf = (raw: string) => {
    const parsed = parseSubmittedAt(raw)
    return parsed === null ? null : selfListingId(parsed)
  }

  it('各種寫法', () => {
    expect(idOf('2026/12/11 下午 3:30:45')).toBe('S-20261211-153045')
    expect(idOf('2026/12/11 上午 12:05:09')).toBe('S-20261211-000509')
    expect(idOf('2026/12/11 下午 12:00:00')).toBe('S-20261211-120000')
    expect(idOf('2026/12/11 15:30:45')).toBe('S-20261211-153045')
    expect(idOf('2026-12-11 15:30:45')).toBe('S-20261211-153045')
  })

  it('不合格回 null', () => {
    expect(parseSubmittedAt('2026/2/30 15:30:45')).toBeNull()
    expect(parseSubmittedAt('')).toBeNull()
  })
})

describe('T-007 UNIT-06 合格的通過列轉成刊登(AC-2、AC-5)', () => {
  it('整個物件', () => {
    expect(parsePendingRow(record(), SHEET, TODAY)).toEqual({
      ok: true,
      listing: {
        id: 'S-20261211-153045',
        source: 'self',
        type: 'seeking',
        subtype: 'apprentice',
        categories: ['nail', 'lash'],
        county: 'taipei',
        district: '大安區',
        excerpt: '想找美甲老師帶我入門,平日晚上可以',
        threads: 'abc.def',
        ig: null,
        permalink: null,
        fee: null,
        isOrg: false,
        listedAt: '2026-12-12',
        postedOn: '2026-12-11',
        images: [],
      },
      imageFileIds: [],
      postProblem: null,
    })
  })
})

describe('T-007 UNIT-30 只有 IG 的人填「你的 IG 帳號」(帳號分支,2026-12-15)', () => {
  it('Threads 空白、「你的 IG 帳號」有填 → 上架,IG 用這欄', () => {
    const result = parsePendingRow(
      record({ threads: '', ig: '', igOnly: '@Only_IG' }),
      SHEET,
      TODAY,
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.listing.threads).toBeNull()
    expect(result.listing.ig).toBe('only_ig')
  })
  it('欄位對照有「你的 IG 帳號」,舊表沒有這欄也能讀', () => {
    const col = PENDING_COLUMNS.find((c) => c.field === 'igOnly')
    expect(col).toEqual({ header: FORM_QUESTIONS.igOnly, field: 'igOnly', required: false })
    expect(FORM_QUESTIONS.igOnly).toBe('你的 IG 帳號')
  })
  it('格式不對一樣擋(跟 IG 帳號同一條規則)', () => {
    expect(reasonOf({ threads: '', ig: '', igOnly: 'a b' })).toBe('IG 帳號格式不對')
  })
})

describe('T-007 UNIT-07 Threads、IG 都空白(AC-4)', () => {
  it('跳過,原因「Threads 和 IG 帳號至少要填一個」', () => {
    const result = parsePendingRow(record({ threads: '', ig: '' }), SHEET, TODAY)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.skipped).toEqual({
      sheet: '待審清單',
      row: 2,
      id: 'S-20261211-153045',
      reason: 'Threads 和 IG 帳號至少要填一個',
    })
  })
})

describe('T-007 UNIT-08 說明含電話、網址、LINE、信箱、角括號、換行 3 次(AC-4)', () => {
  const FORBIDDEN = '開頭一小段不能有網址、電話、LINE、信箱或角括號'

  it('前五個是禁止內容', () => {
    for (const excerpt of [
      '歡迎來問 0912-345-678 平日都在',
      '看作品 https://a.com 歡迎詢問',
      '加賴:abc123 平日晚上都在',
      '信箱 me@example.com 歡迎來信',
      '<b>新手</b>美甲小班招生中',
    ]) {
      expect(reasonOf({ excerpt }), excerpt).toBe(FORBIDDEN)
    }
  })
})

describe('T-007 UNIT-09 細項、行政區對不上(規格:輸入)', () => {
  it('類型「我在招生」但只有細項(空間)有值', () => {
    expect(
      reasonOf({
        type: '我在招生',
        subtype_course: '',
        subtype_seeking: '',
        subtype_space: '時租',
      }),
    ).toBe('細項不在這個類型的清單')
  })

  it('縣市臺北市、行政區板橋區', () => {
    expect(reasonOf({ county: '臺北市', district_taipei: '板橋區' })).toBe('行政區不在這個縣市')
  })

  it('合格:空間、整間出租', () => {
    const result = parsePendingRow(
      record({
        type: '我有空間或想找空間',
        subtype_seeking: '',
        subtype_space: '整間出租',
        district_taipei: '',
      }),
      SHEET,
      TODAY,
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.listing.type).toBe('space')
    expect(result.listing.subtype).toBe('whole')
  })
})

describe('T-007 UNIT-10 通過日期壞掉或在未來(AC-2)', () => {
  it('空白、2026/13/01、2026/12/15', () => {
    const bad = '通過日期格式不對(要 YYYY-MM-DD)'
    expect(reasonOf({ approvedAt: '' })).toBe(bad)
    expect(reasonOf({ approvedAt: '2026/13/01' })).toBe(bad)
    expect(reasonOf({ approvedAt: '2026/12/15' })).toBe('通過日期在未來')
  })
})

describe('T-007 UNIT-11 圖片格取檔案代碼(AC-10)', () => {
  const url = (code: string) => `https://drive.google.com/open?id=${code}`

  it('一個網址', () => {
    expect(parseDriveFileIds(url('1AbC_dEf-2'))).toEqual(['1AbC_dEf-2'])
  })

  it('三個網址用 , 分開,照原順序', () => {
    expect(
      parseDriveFileIds([url('1AbC_dEf-2'), url('2BcD_eFg-3'), url('3CdE_fGh-4')].join(', ')),
    ).toEqual(['1AbC_dEf-2', '2BcD_eFg-3', '3CdE_fGh-4'])
  })

  it('六個合格網址只取前五個', () => {
    const codes = [
      'AAAAAAAAA1',
      'AAAAAAAAA2',
      'AAAAAAAAA3',
      'AAAAAAAAA4',
      'AAAAAAAAA5',
      'AAAAAAAAA6',
    ]
    expect(parseDriveFileIds(codes.map(url).join(', '))).toEqual(codes.slice(0, 5))
  })

  it('合格與別的網站混在一起,只留合格的', () => {
    expect(parseDriveFileIds(`${url('1AbC_dEf-2')}, https://evil.com/open?id=1AbCdEfGhIj`)).toEqual(
      ['1AbC_dEf-2'],
    )
  })
})

describe('T-007 UNIT-12 雲端硬碟網址解析(規格:安全)', () => {
  it('五種輸入', () => {
    expect(parseDriveFileIds('https://drive.google.com/open?id=1AbC_dEf-2')).toEqual(['1AbC_dEf-2'])
    expect(parseDriveFileIds('https://drive.google.com/file/d/1AbC_dEf-2/view')).toEqual([
      '1AbC_dEf-2',
    ])
    expect(parseDriveFileIds('http://drive.google.com/open?id=1AbC_dEf-2')).toEqual([])
    expect(parseDriveFileIds('javascript:alert(1)')).toEqual([])
    expect(parseDriveFileIds('')).toEqual([])
  })
})

function okResult(overrides: Record<string, string>) {
  const result = parsePendingRow(record(overrides), SHEET, TODAY)
  if (!result.ok) throw new Error(result.skipped.reason)
  return result
}

describe('T-007 UNIT-27 本人貼文網址(AC-13)', () => {
  it('permalink 放貼文、threads 是本人帳號、沒有部分跳過', () => {
    const result = okResult({ post: 'https://www.threads.com/@abc.def/post/DAbc123' })
    expect(result.listing.permalink).toBe('https://www.threads.com/@abc.def/post/DAbc123')
    expect(result.listing.threads).toBe('abc.def')
    expect(result.postProblem).toBeNull()
  })
})

describe('T-007 UNIT-28 貼文不是本人或格式錯(AC-14)', () => {
  it('兩列都上架、permalink 是 null、各有原因', () => {
    const other = okResult({
      threads: 'abc.def',
      post: 'https://www.threads.com/@other.one/post/DAbc123',
    })
    expect(other.listing.permalink).toBeNull()
    expect(other.postProblem).toBe('貼文:不是這個 Threads 帳號發的')

    const evil = okResult({ threads: 'abc.def', post: 'https://evil.com/@abc.def/post/X' })
    expect(evil.listing.permalink).toBeNull()
    expect(evil.postProblem).toBe('貼文:不是 Threads 貼文網址')
  })
})

describe('T-007 UNIT-29 Threads 帳號沒填、只有貼文網址(AC-13)', () => {
  it('用貼文的帳號、不回 noAccount', () => {
    const result = okResult({
      threads: '',
      ig: '',
      post: 'https://www.threads.net/@post.only/post/DXyz',
    })
    expect(result.listing.threads).toBe('post.only')
    expect(result.listing.permalink).toBe('https://www.threads.com/@post.only/post/DXyz')
  })
})

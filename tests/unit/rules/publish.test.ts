import { describe, expect, it } from 'vitest'
import { SKIP_REASONS } from '../../../shared/constants/sheet'
import { buildListingsFile } from '../../../shared/rules/publish'
import type { SheetRecord } from '../../../shared/types/listing'

// 固定今天:台北 2026-12-11 12:00
const NOW = new Date('2026-12-11T04:00:00Z')

const base: Record<string, string> = {
  permalink: 'https://www.threads.com/@nail.lab/post/DAbc',
  listedAt: '2026-12-11',
  type: '我想學',
  subtype: '課程',
  categories: '美甲、美睫',
  county: '台北市',
  district: '',
  excerpt: '新手美甲小班,零基礎可報名',
  threads: '',
  ig: '',
  fee: '',
  isOrg: '',
  status: '上架',
}

function row(n: number, overrides: Record<string, string> = {}): SheetRecord {
  return { row: n, values: { ...base, ...overrides } }
}

function post(account: string, code: string): string {
  return `https://www.threads.com/@${account}/post/${code}`
}

function build(main: SheetRecord[], blocklist: SheetRecord[] = [], now = NOW) {
  return buildListingsFile({ rows: { main, blocklist }, now })
}

const LISTING_KEYS = [
  'id',
  'source',
  'type',
  'subtype',
  'categories',
  'county',
  'district',
  'excerpt',
  'permalink',
  'threads',
  'ig',
  'fee',
  'isOrg',
  'listedAt',
].sort()

describe('buildListingsFile', () => {
  it('UNIT-11 上架的列放進資料檔', () => {
    const { file, summary } = build([row(2)])
    expect(file.items).toHaveLength(1)
    expect(file.items[0]).toEqual({
      id: 'DAbc',
      source: 'curated',
      type: 'course',
      subtype: 'class',
      categories: ['nail', 'lash'],
      county: 'taipei',
      district: null,
      excerpt: '新手美甲小班,零基礎可報名',
      permalink: 'https://www.threads.com/@nail.lab/post/DAbc',
      threads: 'nail.lab',
      ig: null,
      fee: null,
      isOrg: false,
      listedAt: '2026-12-11',
    })
    expect(summary.read).toBe(1)
    expect(summary.listed).toBe(1)
  })

  it('UNIT-12 已下架與其他狀態不放、不列進跳過', () => {
    const { file, summary } = build([
      row(2, { status: '已下架' }),
      row(3, { status: '待審', permalink: post('a.b', 'P3') }),
      row(4, { status: '退回', permalink: post('a.b', 'P4') }),
      row(5, { status: '失效', permalink: post('a.b', 'P5') }),
    ])
    expect(file.items.length).toBe(0)
    expect(summary.skipped.length).toBe(0)
    expect(summary.notActive).toBe(4)
  })

  it('ERR-03 狀態不在清單被跳過', () => {
    const { summary } = build([row(2, { status: '上線' })])
    expect(summary.skipped).toEqual([
      { sheet: '總表', row: 2, id: null, reason: SKIP_REASONS.status },
    ])
  })

  it('UNIT-13 舊內容不到期、未來日期跳過', () => {
    const { file, summary } = build([
      row(2, { listedAt: '2026-09-12', permalink: post('a.b', 'OLD') }),
      row(3, { listedAt: '2026-12-12', permalink: post('a.b', 'FUTURE') }),
    ])
    expect(file.items.map((i) => i.id)).toEqual(['OLD'])
    expect(summary.skipped.map((s) => s.reason)).toEqual([SKIP_REASONS.listedAtFuture])
  })

  it('UNIT-14 台北半夜的今天', () => {
    const rows = [row(2, { listedAt: '2026-12-12' })]
    expect(build(rows, [], new Date('2026-12-11T16:05:00Z')).file.items.length).toBe(1)
    const before = build(rows, [], new Date('2026-12-11T15:55:00Z'))
    expect(before.file.items.length).toBe(0)
    expect(before.summary.skipped[0]?.reason).toBe(SKIP_REASONS.listedAtFuture)
  })

  it('UNIT-15 排除名單比對 Threads 帳號、IG 帳號、貼文網址的帳號', () => {
    const { file, summary } = build(
      [
        row(2, { permalink: post('bad.acct', 'R2') }),
        row(3, { permalink: post('x.acct', 'R3'), ig: 'bad.acct' }),
        row(4, { permalink: post('bad.acct', 'R4'), threads: 'other.acct' }),
        row(5, { permalink: post('ok.acct', 'R5'), threads: 'ok.acct', ig: 'ok.acct' }),
      ],
      [{ row: 2, values: { account: ' @Bad.Acct ', reason: '', date: '' } }],
    )
    expect(file.items.map((i) => i.id)).toEqual(['R5'])
    expect(summary.blocked).toBe(3)
  })

  it('UNIT-16 內部欄位不外流', () => {
    const { file } = build([row(2, { note: '內部備註', likes: '88', comments: '12', reason: 'x' })])
    const text = JSON.stringify(file)
    for (const word of ['內部備註', '88', 'note', 'likes', 'comments', 'reason']) {
      expect(text).not.toContain(word)
    }
    for (const item of file.items) {
      expect(Object.keys(item).sort()).toEqual(LISTING_KEYS)
    }
  })

  it('UNIT-17 id 重複留第一筆', () => {
    const { file, summary } = build([row(2), row(3, { permalink: post('a.b', 'OTHER') }), row(5)])
    expect(file.items.map((i) => i.id)).toEqual(['DAbc', 'OTHER'])
    expect(summary.skipped).toEqual([
      { sheet: '總表', row: 5, id: 'DAbc', reason: 'id 重複(同第 2 列)' },
    ])
  })

  it('UNIT-19 本週更新日', () => {
    const { file } = build([
      row(2, { listedAt: '2026-12-01', permalink: post('a.b', 'D1') }),
      row(3, { listedAt: '2026-12-09', permalink: post('a.b', 'D9') }),
      row(4, { listedAt: '2026-12-05', permalink: post('a.b', 'D5') }),
      row(5, { listedAt: '2026-12-10', permalink: post('a.b', 'D10'), status: '已下架' }),
    ])
    expect(file.updatedOn).toBe('2026-12-09')
    expect(file.builtAt).toBe(NOW.toISOString())
    expect(build([]).file.updatedOn).toBe(null)
  })

  it('ERR-01 帳號格式錯、網址別的網站、說明含網址三列被跳過', () => {
    const { file, summary } = build([
      row(2, { threads: 'abc!!', permalink: post('a.b', 'E2') }),
      row(3, { permalink: 'https://www.instagram.com/p/DAbc' }),
      row(4, { excerpt: '美甲體驗課詳情看 https://x.co/a', permalink: post('a.b', 'E4') }),
      row(5, { permalink: post('a.b', 'GOOD') }),
    ])
    expect(file.items.length).toBe(1)
    expect(summary.skipped).toEqual([
      { sheet: '總表', row: 2, id: 'E2', reason: 'Threads 帳號格式不對' },
      { sheet: '總表', row: 3, id: null, reason: '貼文網址不是 Threads 貼文' },
      {
        sheet: '總表',
        row: 4,
        id: 'E4',
        reason: '開頭一小段不能有網址、電話、LINE、信箱或角括號',
      },
    ])
  })

  it('ERR-06 合格的列不被別列影響', () => {
    const good = row(5, { permalink: post('a.b', 'GOOD') })
    const alone = build([good]).file.items
    const mixed = build([
      row(2, { threads: 'abc!!', permalink: post('a.b', 'E2') }),
      row(3, { permalink: 'https://www.instagram.com/p/DAbc' }),
      row(4, { excerpt: '美甲體驗課詳情看 https://x.co/a', permalink: post('a.b', 'E4') }),
      good,
    ]).file.items
    expect(mixed).toEqual(alone)
  })
})

import { describe, expect, it } from 'vitest'
import { SKIP_REASONS } from '../../../shared/constants/sheet'
import { parseMainRow } from '../../../shared/rules/parse'
import type { SheetRecord } from '../../../shared/types/listing'

const TODAY = '2026-12-11'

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

function record(overrides: Record<string, string> = {}, row = 2): SheetRecord {
  return { row, values: { ...base, ...overrides } }
}

function reasonOf(overrides: Record<string, string>): string | null {
  const result = parseMainRow(record(overrides), '總表', TODAY)
  return result.ok ? null : result.skipped.reason
}

describe('parseMainRow', () => {
  it('UNIT-11 合格的列轉成 Listing', () => {
    expect(parseMainRow(record(), '總表', TODAY)).toEqual({
      ok: true,
      listing: {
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
        postedOn: '2026-12-11',
        images: [],
      },
    })
  })

  it('ERR-03 欄位值不在清單,各自回對應的跳過原因', () => {
    expect(reasonOf({ type: '我想教' })).toBe(SKIP_REASONS.type)
    expect(reasonOf({ type: '徵模特', subtype: '課程' })).toBe(SKIP_REASONS.subtypeForModel)
    expect(reasonOf({ type: '我想學', subtype: '時租' })).toBe(SKIP_REASONS.subtype)
    expect(reasonOf({ categories: '' })).toBe(SKIP_REASONS.categoriesCount)
    expect(reasonOf({ categories: '美甲、美睫、美容護膚、熱蠟除毛' })).toBe(
      SKIP_REASONS.categoriesCount,
    )
    expect(reasonOf({ categories: '美髮' })).toBe(SKIP_REASONS.category)
    expect(reasonOf({ county: '台北' })).toBe(SKIP_REASONS.county)
    expect(reasonOf({ isOrg: '可能' })).toBe(SKIP_REASONS.isOrg)
    expect(reasonOf({ listedAt: '2026-02-30' })).toBe(SKIP_REASONS.listedAt)
  })

  it('ERR-04 台／臺 與類別分隔符號', () => {
    const counties = ['台中市', '臺中市'].map((county) => {
      const r = parseMainRow(record({ county }), '總表', TODAY)
      return r.ok ? r.listing.county : null
    })
    expect(counties).toEqual(['taichung', 'taichung'])
    const cats = ['美甲,美睫', '美甲、美睫', '美甲 , 美睫'].map((categories) => {
      const r = parseMainRow(record({ categories }), '總表', TODAY)
      return r.ok ? r.listing.categories : null
    })
    expect(cats).toEqual([
      ['nail', 'lash'],
      ['nail', 'lash'],
      ['nail', 'lash'],
    ])
  })
})

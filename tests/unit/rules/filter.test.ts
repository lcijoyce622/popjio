import { describe, expect, it } from 'vitest'
import {
  EMPTY_FILTERS,
  filterListings,
  filterSubtypes,
  isFiltered,
  isNew,
  latestPerType,
  parseListQuery,
  sharedQuery,
  sortListings,
  toListQuery,
} from '../../../shared/rules/filter'
import type { Listing } from '../../../shared/types/listing'

const base: Listing = {
  id: 'BASE',
  source: 'curated',
  type: 'course',
  subtype: 'class',
  categories: ['nail'],
  county: 'taipei',
  district: null,
  excerpt: '範例:第 001 則課程,小班教學,歡迎零基礎報名',
  permalink: null,
  threads: null,
  ig: null,
  fee: null,
  isOrg: false,
  listedAt: '2026-12-12',
}

const emptyFilters = {
  categories: [],
  county: '',
  q: '',
  subtype: '',
  onlyNew: false,
} as const

function make(over: Partial<Listing>): Listing {
  return { ...base, ...over }
}

describe('UNIT-04 parseListQuery 類別', () => {
  it('去重、只留常數表代碼、照常數表順序;陣列取第一個', () => {
    expect(parseListQuery({ cat: 'lash,nail,lash,xx' }, 'course').categories).toEqual([
      'nail',
      'lash',
    ])
    expect(parseListQuery({ cat: ['makeup', 'nail'] }, 'course').categories).toEqual(['makeup'])
  })
})

describe('UNIT-05 parseListQuery 細項與縣市', () => {
  it('細項只有找空間收;縣市不收 unknown', () => {
    expect(parseListQuery({ sub: 'hourly' }, 'space').subtype).toBe('hourly')
    expect(parseListQuery({ sub: 'class' }, 'space').subtype).toBe('')
    expect(parseListQuery({ sub: 'class' }, 'course').subtype).toBe('')
    expect(parseListQuery({ county: 'unknown' }, 'course').county).toBe('')
  })
})

describe('ERR-02 關鍵字超過 30 字、前後空白', () => {
  it('去空白後只留 30 個字', () => {
    const { q } = parseListQuery({ q: '  ' + '證'.repeat(40) + '  ' }, 'course')
    expect(Array.from(q).length).toBe(30)
    expect(q).toBe('證'.repeat(30))
  })
})

describe('UNIT-06 toListQuery', () => {
  it('空條件是空物件;有值的鍵照順序寫出', () => {
    expect(toListQuery({ ...emptyFilters, categories: [] })).toEqual({})
    expect(
      toListQuery({
        categories: ['nail', 'lash'],
        county: 'taichung',
        q: '證照',
        subtype: '',
        onlyNew: true,
      }),
    ).toEqual({ cat: 'nail,lash', county: 'taichung', q: '證照', new: '1' })
  })
})

describe('UNIT-07 sharedQuery', () => {
  it('不寫細項', () => {
    expect(
      sharedQuery({
        categories: ['nail'],
        county: '',
        q: '',
        subtype: 'hourly',
        onlyNew: false,
      }),
    ).toEqual({ cat: 'nail' })
  })
})

describe('UNIT-08 filterListings 類別與縣市', () => {
  const A = make({ id: 'A', categories: ['nail'], county: 'taichung' })
  const B = make({ id: 'B', categories: ['lash'], county: 'taipei' })
  const C = make({ id: 'C', categories: ['nail'], county: 'unknown' })
  const today = '2026-12-12'

  it('類別任一符合;加縣市只剩 A;不選縣市時 C 在', () => {
    const byCat = { ...emptyFilters, categories: ['nail', 'lash'] as const }
    expect(
      filterListings([A, B, C], 'course', { ...byCat, categories: ['nail', 'lash'] }, today).map(
        (i) => i.id,
      ),
    ).toEqual(['A', 'B', 'C'])
    expect(
      filterListings(
        [A, B, C],
        'course',
        { ...emptyFilters, categories: ['nail', 'lash'], county: 'taichung' },
        today,
      ).map((i) => i.id),
    ).toEqual(['A'])
  })
})

describe('UNIT-09 filterListings 關鍵字', () => {
  const item = make({
    id: 'K',
    excerpt: 'Nail 課程',
    subtype: 'hourly',
    type: 'space',
    county: 'taichung',
    district: '北區',
    categories: ['nail'],
  })
  const find = (q: string) =>
    filterListings([item], 'space', { ...emptyFilters, q }, '2026-12-12').length

  it('開頭一小段、細項、縣市、行政區都找得到;類別名稱找不到', () => {
    expect(find('nail')).toBe(1)
    expect(find('時租')).toBe(1)
    expect(find('臺中')).toBe(1)
    expect(find('北區')).toBe(1)
    expect(find('美睫')).toBe(0)
  })
})

describe('UNIT-10 isNew', () => {
  it('7 天內(含今天與未來)是新', () => {
    expect(isNew('2026-12-12', '2026-12-12')).toBe(true)
    expect(isNew('2026-12-06', '2026-12-12')).toBe(true)
    expect(isNew('2026-12-05', '2026-12-12')).toBe(false)
    expect(isNew('2026-12-13', '2026-12-12')).toBe(true)
  })
})

describe('UNIT-11 sortListings', () => {
  it('新的在前,同一天照原順序', () => {
    const A = make({ id: 'A', listedAt: '2026-12-10' })
    const B = make({ id: 'B', listedAt: '2026-12-12' })
    const C = make({ id: 'C', listedAt: '2026-12-10' })
    expect(sortListings([A, B, C]).map((i) => i.id)).toEqual(['B', 'A', 'C'])
  })
})

describe('UNIT-12 latestPerType', () => {
  const pair = (type: Listing['type'], oldAt: string, newAt: string) => [
    make({ id: `${type}-old`, type, listedAt: oldAt }),
    make({ id: `${type}-new`, type, listedAt: newAt }),
  ]

  it('四種各兩則:依入口順序各取最新一則', () => {
    const items = [
      ...pair('space', '2026-12-02', '2026-12-09'),
      ...pair('seeking', '2026-12-01', '2026-12-04'),
      ...pair('model', '2026-12-03', '2026-12-11'),
      ...pair('course', '2026-12-01', '2026-12-05'),
    ]
    expect(latestPerType(items).map((i) => i.id)).toEqual([
      'course-new',
      'model-new',
      'seeking-new',
      'space-new',
    ])
  })

  it('缺一種入口就跳過', () => {
    const items = [
      ...pair('course', '2026-12-01', '2026-12-05'),
      ...pair('seeking', '2026-12-01', '2026-12-04'),
      ...pair('space', '2026-12-02', '2026-12-09'),
    ]
    expect(latestPerType(items).map((i) => i.id)).toEqual([
      'course-new',
      'seeking-new',
      'space-new',
    ])
  })

  it('同一天的照原順序取第一則', () => {
    const items = [
      make({ id: 'a', type: 'course', listedAt: '2026-12-05' }),
      make({ id: 'b', type: 'course', listedAt: '2026-12-05' }),
    ]
    expect(latestPerType(items).map((i) => i.id)).toEqual(['a'])
  })
})

describe('ERR-05 篩選 100 毫秒內', () => {
  it('900 則 filterListings 加 sortListings 跑 5 次,中位數小於 20 毫秒', () => {
    const items = Array.from({ length: 900 }, (_, i) => ({ ...base, id: 'P' + i }))
    const filters = {
      ...emptyFilters,
      categories: ['nail', 'lash'] as ('nail' | 'lash')[],
      county: 'taipei' as const,
      q: '小班',
      onlyNew: true,
    }
    const times: number[] = []
    for (let n = 0; n < 5; n++) {
      const start = performance.now()
      sortListings(filterListings(items, 'course', filters, '2026-12-12'))
      times.push(performance.now() - start)
    }
    times.sort((a, b) => a - b)
    expect(times[2]!).toBeLessThan(20)
  })
})

describe('filterSubtypes 各入口可選的細項', () => {
  it('找空間有五個細項', () => {
    expect(filterSubtypes('space').map((s) => s.code)).toEqual([
      'desk',
      'hourly',
      'share',
      'whole',
      'wanted',
    ])
  })

  it('其他入口沒有細項篩選', () => {
    for (const type of ['course', 'model', 'seeking'] as const) {
      expect(filterSubtypes(type)).toEqual([])
    }
  })
})

describe('isFiltered 有沒有選條件', () => {
  it('空條件是 false', () => {
    expect(isFiltered(EMPTY_FILTERS)).toBe(false)
  })

  it('任一條件有值就是 true', () => {
    expect(isFiltered({ ...EMPTY_FILTERS, categories: ['nail'] })).toBe(true)
    expect(isFiltered({ ...EMPTY_FILTERS, county: 'taichung' })).toBe(true)
    expect(isFiltered({ ...EMPTY_FILTERS, q: '證照' })).toBe(true)
    expect(isFiltered({ ...EMPTY_FILTERS, subtype: 'hourly' })).toBe(true)
    expect(isFiltered({ ...EMPTY_FILTERS, onlyNew: true })).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'
import { pickListings, toListingsStatus } from '../../../shared/rules/listings-view'
import type { Listing, ListingsFile } from '../../../shared/types/listing'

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

describe('STATE-02 資料狀態', () => {
  it('loading、error、empty、ready', () => {
    expect(toListingsStatus({ pending: true })).toBe('loading')
    expect(toListingsStatus({ pending: false, error: new Error('x'), data: null })).toBe('error')
    expect(toListingsStatus({ pending: false, error: null, data: { items: [] } })).toBe('empty')
    expect(toListingsStatus({ pending: false, error: null, data: { items: [base] } })).toBe('ready')
  })
})

describe('UNIT-15 pickListings', () => {
  const file: ListingsFile = {
    items: [
      { ...base, id: 'c1', type: 'course', listedAt: '2026-12-01' },
      { ...base, id: 'm1', type: 'model', listedAt: '2026-12-11' },
      { ...base, id: 's1', type: 'space', listedAt: '2026-12-09' },
      { ...base, id: 'k1', type: 'seeking', listedAt: '2026-12-10' },
      { ...base, id: 'm2', type: 'model', listedAt: '2026-12-02' },
    ],
    updatedOn: '2026-12-07',
    builtAt: '2026-12-11T17:11:00.000Z',
  }

  it('類型範圍只留自己的刊登', () => {
    expect(pickListings(file, 'model').items.map((i) => i.id)).toEqual(['m1', 'm2'])
  })

  it('latest 留最新三則', () => {
    expect(pickListings(file, 'latest').items.map((i) => i.id)).toEqual(['m1', 'k1', 's1'])
  })

  it('meta 的 items 是空陣列,updatedOn、builtAt 不變', () => {
    const meta = pickListings(file, 'meta')
    expect(meta.items).toEqual([])
    expect(meta.updatedOn).toBe('2026-12-07')
    expect(meta.builtAt).toBe('2026-12-11T17:11:00.000Z')
  })
})

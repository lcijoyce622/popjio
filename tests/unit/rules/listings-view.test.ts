import { describe, expect, it } from 'vitest'
import {
  pickListing,
  pickListings,
  toListingStatus,
  toListingsStatus,
} from '../../../shared/rules/listings-view'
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
      { ...base, id: 'c2', type: 'course', listedAt: '2026-12-08' },
    ],
    updatedOn: '2026-12-07',
    builtAt: '2026-12-11T17:11:00.000Z',
  }

  it('類型範圍只留自己的刊登', () => {
    expect(pickListings(file, 'model').items.map((i) => i.id)).toEqual(['m1', 'm2'])
  })

  it('latest 依入口順序各留最新一則', () => {
    expect(pickListings(file, 'latest').items.map((i) => i.id)).toEqual(['c2', 'm1', 'k1', 's1'])
  })

  it('latest 缺的入口跳過', () => {
    const noSeeking = { ...file, items: file.items.filter((i) => i.type !== 'seeking') }
    expect(pickListings(noSeeking, 'latest').items.map((i) => i.id)).toEqual(['c2', 'm1', 's1'])
  })

  it('meta 的 items 是空陣列,updatedOn、builtAt 不變', () => {
    const meta = pickListings(file, 'meta')
    expect(meta.items).toEqual([])
    expect(meta.updatedOn).toBe('2026-12-07')
    expect(meta.builtAt).toBe('2026-12-11T17:11:00.000Z')
  })

  it('meta 的 counts 等於各類型筆數,沒有刊登的類型是 0', () => {
    expect(pickListings(file, 'meta').counts).toEqual({ course: 2, model: 2, seeking: 1, space: 1 })
    const onlyCourse = { ...file, items: file.items.filter((i) => i.type === 'course') }
    expect(pickListings(onlyCourse, 'meta').counts).toEqual({
      course: 2,
      model: 0,
      seeking: 0,
      space: 0,
    })
  })

  it('其他範圍不帶 counts', () => {
    expect(pickListings(file, 'model').counts).toBeUndefined()
    expect(pickListings(file, 'latest').counts).toBeUndefined()
  })
})

describe('UNIT-05 pickListing、toListingStatus(AC-9、規格:錯誤)', () => {
  const file: ListingsFile = {
    items: [
      { ...base, id: 'SAMPLE01' },
      { ...base, id: 'SAMPLE02' },
    ],
    updatedOn: '2026-12-07',
    builtAt: '2026-12-11T17:11:00.000Z',
  }

  it('找得到回該則與 builtAt;找不到 item 是 null', () => {
    expect(pickListing(file, 'SAMPLE01')).toEqual({
      builtAt: '2026-12-11T17:11:00.000Z',
      item: { ...base, id: 'SAMPLE01' },
    })
    expect(pickListing(file, 'NOPE')).toEqual({
      builtAt: '2026-12-11T17:11:00.000Z',
      item: null,
    })
  })

  it('狀態:loading、error、missing、ready', () => {
    const found = pickListing(file, 'SAMPLE01')
    const none = pickListing(file, 'NOPE')
    expect(toListingStatus({ pending: true })).toBe('loading')
    expect(toListingStatus({ pending: false, error: new Error('x'), data: null })).toBe('error')
    expect(toListingStatus({ pending: false, error: null, data: none })).toBe('missing')
    expect(toListingStatus({ pending: false, error: null, data: found })).toBe('ready')
  })
})

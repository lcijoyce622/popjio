import { describe, expect, it } from 'vitest'
import { splitFavorites, toFavoritesStatus } from '../../../shared/rules/favorites'
import type { Listing } from '../../../shared/types/listing'

const base: Listing = {
  id: 'BASE',
  source: 'curated',
  type: 'course',
  subtype: 'class',
  categories: ['nail'],
  county: 'taipei',
  district: null,
  excerpt: '範例',
  permalink: null,
  threads: null,
  ig: null,
  fee: null,
  isOrg: false,
  listedAt: '2026-12-12',
}
const sample01: Listing = { ...base, id: 'SAMPLE01' }
const sample02: Listing = { ...base, id: 'SAMPLE02', type: 'model' }
const items = [sample01, sample02]

describe('UNIT-02 收藏頁:還在的刊登與已下架的 id', () => {
  it('依收藏順序,找不到的放進 goneIds', () => {
    expect(splitFavorites(['SAMPLE02', 'GONE1', 'SAMPLE01'], items)).toEqual({
      listings: [sample02, sample01],
      goneIds: ['GONE1'],
    })
    expect(splitFavorites([], items)).toEqual({ listings: [], goneIds: [] })
  })
})

describe('UNIT-04 收藏頁狀態', () => {
  const ok = { storage: 'ready', ids: ['a'], pending: false, hasData: true } as const

  it('儲存 unknown → loading', () => {
    expect(toFavoritesStatus({ ...ok, storage: 'unknown' })).toBe('loading')
  })

  it('資料讀取中 → loading', () => {
    expect(toFavoritesStatus({ ...ok, pending: true, hasData: false })).toBe('loading')
  })

  it('讀取失敗 → error', () => {
    expect(toFavoritesStatus({ ...ok, error: new Error('x'), hasData: false })).toBe('error')
  })

  it('ids 是空的 → empty,不等資料', () => {
    expect(toFavoritesStatus({ ...ok, ids: [] })).toBe('empty')
    expect(toFavoritesStatus({ ...ok, storage: 'unavailable', ids: [] })).toBe('empty')
    expect(toFavoritesStatus({ ...ok, ids: [], pending: true, hasData: false })).toBe('empty')
    expect(toFavoritesStatus({ ...ok, ids: [], error: new Error('x'), hasData: false })).toBe(
      'empty',
    )
  })

  it('有 ids 且資料讀到 → ready', () => {
    expect(toFavoritesStatus(ok)).toBe('ready')
  })
})

import { describe, expect, it } from 'vitest'
import { describeListing } from '../../../shared/rules/listing-card'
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
  listedAt: '2026-12-01',
}
const today = '2026-12-12'
const texts = (l: Listing) => describeListing(l, today).badges.map((b) => b.text)

describe('UNIT-14 describeListing', () => {
  it('自助刊登', () => {
    expect(describeListing({ ...base, source: 'self' }, today).isSelf).toBe(true)
    expect(describeListing(base, today).isSelf).toBe(false)
  })

  it('機構有「補習班／學校」徽章', () => {
    expect(texts({ ...base, isOrg: true })).toContain('補習班／學校')
    expect(texts(base)).not.toContain('補習班／學校')
  })

  it('縣市未提顯示「地區未提」', () => {
    expect(describeListing({ ...base, county: 'unknown' }, today).place).toBe('地區未提')
  })

  it('沒有細項的徵模特徽章是「徵模特」', () => {
    expect(texts({ ...base, type: 'model', subtype: null })).toContain('徵模特')
  })

  it('收錄日等於今天是「今天收錄」', () => {
    expect(describeListing({ ...base, listedAt: today }, today).ago).toBe('今天收錄')
    expect(describeListing(base, today).ago).toBe('11 天前收錄')
  })
})

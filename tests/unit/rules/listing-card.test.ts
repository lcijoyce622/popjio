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
  postedOn: '2026-12-01',
  images: [],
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

  it('發文日顯示年/月/日', () => {
    expect(describeListing(base, today).postedOn).toBe('2026/12/01')
  })

  it('自助刊登的發文日是送出表單那天,不是收錄日(T-007,使用者決定 2026-12-15)', () => {
    const self: Listing = {
      ...base,
      source: 'self',
      listedAt: '2026-12-10',
      postedOn: '2026-12-08',
    }
    expect(describeListing(self, today).postedOn).toBe('2026/12/08')
  })

  it('帳號:先用 Threads 帳號,沒有再用 IG 帳號,都沒有是 null', () => {
    expect(describeListing({ ...base, threads: 'a.b', ig: 'c' }, today).account).toBe('a.b')
    expect(describeListing({ ...base, ig: 'c' }, today).account).toBe('c')
    expect(describeListing(base, today).account).toBeNull()
  })

  it('收錄日等於今天是「今天收錄」', () => {
    expect(describeListing({ ...base, listedAt: today }, today).ago).toBe('今天收錄')
    expect(describeListing(base, today).ago).toBe('11 天前收錄')
  })
})

describe('UNIT-21 選了類別時卡片類別排序(使用者要求)', () => {
  const multi: Listing = { ...base, categories: ['skincare', 'makeup'] }
  const cats = (focus?: readonly ('skincare' | 'makeup' | 'nail')[]) => {
    const t = describeListing(multi, today, focus)
    return {
      badges: t.badges.filter((b) => b.kind === 'category').map((b) => b.text),
      main: t.mainCategory,
    }
  }

  it('沒選類別照原順序,主圖示是第一個', () => {
    expect(cats()).toEqual({ badges: ['美容護膚', '彩妝新秘'], main: 'skincare' })
  })

  it('選了彩妝新秘就排第一、主圖示換成它', () => {
    expect(cats(['makeup'])).toEqual({ badges: ['彩妝新秘', '美容護膚'], main: 'makeup' })
  })

  it('選的類別這則沒有時照原順序', () => {
    expect(cats(['nail'])).toEqual({ badges: ['美容護膚', '彩妝新秘'], main: 'skincare' })
  })
})

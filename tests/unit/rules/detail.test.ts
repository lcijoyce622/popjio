import { describe, expect, it } from 'vitest'
import { describeDetail } from '../../../shared/rules/detail'
import { addDays } from '../../../shared/rules/date'
import type { Listing } from '../../../shared/types/listing'

const sample01: Listing = {
  id: 'SAMPLE01',
  source: 'curated',
  type: 'course',
  subtype: 'class',
  categories: ['nail', 'lash'],
  county: 'taipei',
  district: '大安區',
  excerpt: '範例:新手美甲小班,一班四人,零基礎可報名',
  permalink: 'https://www.threads.com/@sample.nail/post/SAMPLE01',
  threads: 'sample.nail',
  ig: null,
  fee: '每堂 1,200 元',
  isOrg: false,
  listedAt: '2026-12-10',
  postedOn: '2026-12-08',
  images: [],
}

describe('UNIT-03 describeDetail 標籤與費用(AC-1、需求 1)', () => {
  const today = addDays(sample01.listedAt, 3)

  it('類型、類別在標籤;地區、收錄、來源是資訊標籤;費用單獨一項', () => {
    const text = describeDetail(sample01, today)
    expect(text.badges.map((b) => b.text)).toEqual(['新', '課程', '美甲', '美睫'])
    expect(text.infoTags).toEqual(['臺北市大安區', '整理自 Threads'])
    expect(text.postedOn).toBe('2026/12/08')
    expect(text.fee).toBe('每堂 1,200 元')
  })

  it('fee 是 null 時沒有費用', () => {
    expect(describeDetail({ ...sample01, fee: null }, today).fee).toBeNull()
  })

  it('isOrg 為 true 時標籤有補習班／學校', () => {
    const text = describeDetail({ ...sample01, isOrg: true }, today)
    expect(text.badges.map((b) => b.text)).toContain('補習班／學校')
  })

  it('self 的來源是自助刊登', () => {
    const text = describeDetail({ ...sample01, source: 'self' }, today)
    expect(text.isSelf).toBe(true)
    expect(text.infoTags.at(-1)).toBe('自助刊登')
  })
})

describe('UNIT-31 詳情右下角顯示發文日(AC-16,使用者決定 2026-12-15)', () => {
  it('發文日照 YYYY/MM/DD 顯示,不是幾天前收錄', () => {
    const text = describeDetail(sample01, '2026-12-15')
    expect(text.postedOn).toBe('2026/12/08')
    expect(text).not.toHaveProperty('ago')
  })

  it('月、日一位數補 0', () => {
    expect(describeDetail({ ...sample01, postedOn: '2027-01-05' }, '2027-01-06').postedOn).toBe(
      '2027/01/05',
    )
  })
})

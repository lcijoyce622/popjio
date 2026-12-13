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
}

describe('UNIT-03 describeDetail 標籤與費用(AC-1、需求 1)', () => {
  const today = addDays(sample01.listedAt, 3)

  it('類型、類別在標籤;地區、收錄、來源是資訊標籤;費用單獨一項', () => {
    const text = describeDetail(sample01, today)
    expect(text.badges.map((b) => b.text)).toEqual(['新', '課程', '美甲', '美睫'])
    expect(text.infoTags).toEqual(['臺北市大安區', '整理自 Threads'])
    expect(text.ago).toBe('3 天前收錄')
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

  it('account 先用 threads,沒有用 ig', () => {
    expect(describeDetail(sample01, today).account).toBe('sample.nail')
    expect(describeDetail({ ...sample01, threads: null, ig: 'only.ig' }, today).account).toBe(
      'only.ig',
    )
  })
})

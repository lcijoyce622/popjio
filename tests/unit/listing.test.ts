import { describe, expect, it } from 'vitest'
import {
  CATEGORIES,
  COUNTIES,
  LISTING_SUBTYPES,
  LISTING_TYPES,
} from '../../shared/constants/listing'
import { MAIN_COLUMNS } from '../../shared/constants/sheet'

describe('LISTING_TYPES', () => {
  it('代碼與文字依序為四個入口', () => {
    expect(LISTING_TYPES.map((t) => t.code)).toEqual(['course', 'model', 'seeking', 'space'])
    expect(LISTING_TYPES.map((t) => t.label)).toEqual(['我想學', '徵模特', '有人想學', '找空間'])
    expect(LISTING_TYPES.map((t) => t.icon)).toEqual(['book', 'hand', 'ask', 'home'])
  })
})

describe('UNIT-01 常數表內容', () => {
  it('類別、縣市、細項', () => {
    expect(CATEGORIES.map((c) => c.label)).toEqual([
      '美甲',
      '美睫',
      '按摩美體',
      '美容護膚',
      '霧眉紋繡',
      '熱蠟除毛',
      '彩妝新秘',
    ])
    expect(CATEGORIES).toHaveLength(7)
    expect(COUNTIES).toHaveLength(22)
    expect(new Set(COUNTIES.map((c) => c.label)).size).toBe(22)
    expect(LISTING_SUBTYPES.model).toEqual([])
    expect(LISTING_SUBTYPES.course.map((s) => s.code)).toEqual(['class', 'trial'])
    expect(LISTING_SUBTYPES.seeking.map((s) => s.code)).toEqual(['teacher', 'apprentice'])
    expect(LISTING_SUBTYPES.space.map((s) => s.code)).toEqual([
      'desk',
      'hourly',
      'share',
      'whole',
      'wanted',
    ])
  })
})

describe('UNIT-02 總表欄位對照', () => {
  it('必要與選填的標題', () => {
    expect(MAIN_COLUMNS.filter((c) => c.required).map((c) => c.header)).toEqual([
      '貼文網址',
      '收錄日',
      '類型',
      '細項',
      '類別',
      '縣市',
      '開頭一小段',
      '狀態',
    ])
    expect(MAIN_COLUMNS.filter((c) => !c.required).map((c) => c.header)).toEqual([
      '行政區',
      'Threads 帳號',
      'IG 帳號',
      '費用',
      '機構',
    ])
    const headers: string[] = MAIN_COLUMNS.map((c) => c.header)
    for (const internal of ['備註', '退回原因', '按讚數', '留言數']) {
      expect(headers).not.toContain(internal)
    }
  })
})

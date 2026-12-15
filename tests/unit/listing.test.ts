import { describe, expect, it } from 'vitest'
import {
  CATEGORIES,
  COUNTIES,
  COUNTY_REGIONS,
  LISTING_SUBTYPES,
  LISTING_TYPES,
} from '../../shared/constants/listing'
import { MAIN_COLUMNS } from '../../shared/constants/sheet'

describe('LISTING_TYPES', () => {
  it('代碼與文字依序為四個入口', () => {
    expect(LISTING_TYPES.map((t) => t.code)).toEqual(['course', 'model', 'seeking', 'space'])
    expect(LISTING_TYPES.map((t) => t.label)).toEqual(['找老師', '徵模特', '找學生', '找空間'])
    // 試算表「類型」欄照舊填這幾個字
    expect(LISTING_TYPES.map((t) => t.sheetLabel)).toEqual([
      '我想學',
      '徵模特',
      '有人想學',
      '找空間',
    ])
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

describe('找學生細項:網站顯示名詞,試算表照舊', () => {
  it('seeking 的 label 與 sheetLabel', () => {
    expect(LISTING_SUBTYPES.seeking.map((s) => s.label)).toEqual(['學生', '學徒'])
    expect(LISTING_SUBTYPES.seeking.map((s) => s.sheetLabel)).toEqual(['想找老師', '想當學徒'])
  })

  it('其他細項的 sheetLabel 等於 label', () => {
    for (const s of [...LISTING_SUBTYPES.course, ...LISTING_SUBTYPES.space]) {
      expect(s.sheetLabel).toBe(s.label)
    }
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

describe('UNIT-01 常數表顏色與縣市分組', () => {
  it('每個類型、類別的 colors 都是兩個 #RRGGBB', () => {
    for (const item of [...LISTING_TYPES, ...CATEGORIES]) {
      expect(item.colors).toHaveLength(2)
      for (const color of item.colors) expect(color).toMatch(/^#[0-9A-Fa-f]{6}$/)
    }
  })

  it('COUNTY_REGIONS 攤平後排序等於 COUNTIES 的代碼排序', () => {
    const flat = COUNTY_REGIONS.flatMap((r) => [...r.counties])
    expect(flat).toHaveLength(22)
    expect(new Set(flat).size).toBe(22)
    expect([...flat].sort()).toEqual(COUNTIES.map((c) => c.code).sort())
  })
})

describe('T-007 UNIT-01 行政區清單完整', () => {
  it('22 縣市各自的鄉鎮市區,共 368 個', async () => {
    const { DISTRICTS } = await import('../../shared/constants/districts')
    expect(Object.keys(DISTRICTS)).toEqual(COUNTIES.map((c) => c.code))
    const all = Object.values(DISTRICTS).flat()
    expect(all).toHaveLength(368)
    expect(DISTRICTS.taipei).toHaveLength(12)
    expect(DISTRICTS['new-taipei']).toHaveLength(29)
    expect(DISTRICTS.lienchiang).toHaveLength(4)
    for (const list of Object.values(DISTRICTS)) expect(new Set(list).size).toBe(list.length)
    // 一律用「臺」
    expect(all.some((d) => d.includes('台'))).toBe(false)
  })
})

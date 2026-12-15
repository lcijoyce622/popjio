import { describe, expect, it } from 'vitest'
import {
  addDays,
  daysBetween,
  formatBuiltAt,
  formatPostedOn,
  formatUpdatedOn,
  parseSheetDate,
  toTaipeiDate,
} from '../../../shared/rules/date'

describe('UNIT-04 台北日期', () => {
  it('UTC 16:00 之後已是台北隔天', () => {
    expect(toTaipeiDate(new Date('2026-12-11T16:05:00Z'))).toBe('2026-12-12')
    expect(toTaipeiDate(new Date('2026-12-11T15:59:00Z'))).toBe('2026-12-11')
  })
})

describe('UNIT-05 加天數跨月跨年', () => {
  it('跨年、跨月', () => {
    expect(addDays('2026-12-11', 29)).toBe('2027-01-09')
    expect(addDays('2027-02-27', 2)).toBe('2027-03-01')
  })
})

describe('UNIT-06 試算表日期格式', () => {
  it('各種寫法', () => {
    expect(parseSheetDate('2026-12-11')).toBe('2026-12-11')
    expect(parseSheetDate('2026/12/11')).toBe('2026-12-11')
    expect(parseSheetDate('2026/1/5')).toBe('2026-01-05')
    expect(parseSheetDate(' 2026-12-11 ')).toBe('2026-12-11')
    expect(parseSheetDate('2026-02-30')).toBeNull()
    expect(parseSheetDate('12/11')).toBeNull()
    expect(parseSheetDate('')).toBeNull()
  })
})

describe('UNIT-02 daysBetween', () => {
  it('同月、跨月、倒過來是負數', () => {
    expect(daysBetween('2026-12-10', '2026-12-12')).toBe(2)
    expect(daysBetween('2026-11-30', '2026-12-01')).toBe(1)
    expect(daysBetween('2026-12-12', '2026-12-10')).toBe(-2)
  })
})

describe('UNIT-03 formatBuiltAt', () => {
  it('轉成台北時間 MM/DD HH:mm;不合法回 null', () => {
    expect(formatBuiltAt('2026-12-11T17:11:00.000Z')).toBe('12/12 01:11')
    expect(formatBuiltAt('abc')).toBeNull()
  })
})

describe('UNIT-13 formatUpdatedOn', () => {
  it('月日不補零加星期;null 回 null', () => {
    expect(formatUpdatedOn('2026-12-07')).toBe('12/7(一)')
    expect(formatUpdatedOn('2026-12-13')).toBe('12/13(日)')
    expect(formatUpdatedOn(null)).toBeNull()
  })
})

describe('UNIT-24 formatPostedOn', () => {
  it('年/月/日,月日補零', () => {
    expect(formatPostedOn('2026-12-07')).toBe('2026/12/07')
    expect(formatPostedOn('2027-01-15')).toBe('2027/01/15')
  })
})

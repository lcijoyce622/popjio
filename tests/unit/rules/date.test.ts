import { describe, expect, it } from 'vitest'
import { addDays, parseSheetDate, toTaipeiDate } from '../../../shared/rules/date'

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

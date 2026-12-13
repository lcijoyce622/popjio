import { describe, expect, it } from 'vitest'
import { shareMethod } from '../../../shared/rules/share'

describe('UNIT-03 分享方式', () => {
  it('有系統分享而且是觸控螢幕才用系統分享', () => {
    expect(shareMethod({ canShare: true, coarse: true })).toBe('system')
    expect(shareMethod({ canShare: true, coarse: false })).toBe('copy')
    expect(shareMethod({ canShare: false, coarse: true })).toBe('copy')
    expect(shareMethod({ canShare: false, coarse: false })).toBe('copy')
  })
})

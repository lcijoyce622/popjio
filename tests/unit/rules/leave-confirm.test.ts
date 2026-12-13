import { describe, expect, it } from 'vitest'
import { toTaipeiDate } from '../../../shared/rules/date'
import { needsLeaveConfirm } from '../../../shared/rules/leave-confirm'

describe('UNIT-04 needsLeaveConfirm(AC-6)', () => {
  it('沒確認過、隔天要提醒;同一天不用', () => {
    expect(needsLeaveConfirm(null, '2026-12-13')).toBe(true)
    expect(needsLeaveConfirm('2026-12-13', '2026-12-13')).toBe(false)
    expect(needsLeaveConfirm('2026-12-12', '2026-12-13')).toBe(true)
  })

  it('台北已經是隔天時,前一天的確認不算', () => {
    const today = toTaipeiDate(new Date('2026-12-12T16:00:00Z'))
    expect(today).toBe('2026-12-13')
    expect(needsLeaveConfirm('2026-12-12', today)).toBe(true)
  })
})

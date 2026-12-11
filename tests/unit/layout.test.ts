import { describe, expect, it } from 'vitest'
import { BREAKPOINTS } from '../../shared/constants/layout'

describe('BREAKPOINTS', () => {
  it('tablet 為 768、desktop 為 1100', () => {
    expect(BREAKPOINTS.tablet).toBe(768)
    expect(BREAKPOINTS.desktop).toBe(1100)
  })

  it('tablet 小於 desktop', () => {
    expect(BREAKPOINTS.tablet < BREAKPOINTS.desktop).toBe(true)
  })
})

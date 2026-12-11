import { describe, expect, it } from 'vitest'
import { normalizeAccount } from '../../../shared/rules/account'

describe('UNIT-07 帳號正規化', () => {
  it('去空白、去 @、轉小寫;格式錯回 null', () => {
    expect(normalizeAccount(' @Nail.Studio_01 ')).toBe('nail.studio_01')
    expect(normalizeAccount('abc!!')).toBeNull()
    expect(normalizeAccount('.abc')).toBeNull()
    expect(normalizeAccount('abc.')).toBeNull()
    expect(normalizeAccount('a'.repeat(31))).toBeNull()
    expect(normalizeAccount('')).toBeNull()
  })
})

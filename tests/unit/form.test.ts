import { describe, expect, it } from 'vitest'
import { LISTING_SUBTYPES, LISTING_TYPES } from '../../shared/constants/listing'
import { FORM_SUBTYPE_CHOICES, FORM_TYPE_CHOICES } from '../../shared/constants/form'

describe('UNIT-02 表單選項對得到程式代碼(AC-2)', () => {
  it('四個類型各對到一個入口', () => {
    const types = FORM_TYPE_CHOICES.map((c) => c.type)
    expect([...types].sort()).toEqual(LISTING_TYPES.map((t) => t.code).sort())
  })
  it('細項代碼都在該入口的清單裡', () => {
    for (const t of LISTING_TYPES) {
      const codes: readonly string[] = LISTING_SUBTYPES[t.code].map((s) => s.code)
      for (const c of FORM_SUBTYPE_CHOICES[t.code]) expect(codes).toContain(c.code)
    }
    expect(FORM_SUBTYPE_CHOICES.course).toHaveLength(2)
    expect(FORM_SUBTYPE_CHOICES.seeking).toHaveLength(2)
    expect(FORM_SUBTYPE_CHOICES.space).toHaveLength(5)
    expect(FORM_SUBTYPE_CHOICES.model).toHaveLength(0)
  })
})

import { describe, expect, it } from 'vitest'
import { LISTING_TYPES } from '../../shared/constants/listing'

describe('LISTING_TYPES', () => {
  it('代碼與文字依序為四個入口', () => {
    expect(LISTING_TYPES.map((t) => t.code)).toEqual(['course', 'model', 'seeking', 'space'])
    expect(LISTING_TYPES.map((t) => t.label)).toEqual(['我想學', '徵模特', '有人想學', '找空間'])
    expect(LISTING_TYPES.map((t) => t.icon)).toEqual(['book', 'hand', 'ask', 'home'])
  })
})

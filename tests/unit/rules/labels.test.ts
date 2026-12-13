import { describe, expect, it } from 'vitest'
import { countyLabel, subtypeLabel, toListingType, typeLabel } from '../../../shared/rules/labels'

describe('代碼查名稱', () => {
  it('typeLabel', () => {
    expect(typeLabel('course')).toBe('我想學')
    expect(typeLabel('space')).toBe('找空間')
    expect(typeLabel('nope')).toBe('')
  })

  it('subtypeLabel:各入口的細項都查得到,null 與不認得的回空字串', () => {
    expect(subtypeLabel('trial')).toBe('體驗課')
    expect(subtypeLabel('teacher')).toBe('想找老師')
    expect(subtypeLabel('wanted')).toBe('有人求租')
    expect(subtypeLabel(null)).toBe('')
    expect(subtypeLabel('nope')).toBe('')
  })

  it('countyLabel:文字用「臺」;unknown 與不認得的回空字串', () => {
    expect(countyLabel('taipei')).toBe('臺北市')
    expect(countyLabel('unknown')).toBe('')
    expect(countyLabel('nope')).toBe('')
  })

  it('toListingType:只認四個入口', () => {
    expect(toListingType('model')).toBe('model')
    expect(toListingType('favorites')).toBeNull()
    expect(toListingType(undefined)).toBeNull()
    expect(toListingType(['course'])).toBeNull()
  })
})

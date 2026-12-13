import { describe, expect, it } from 'vitest'
import { addRecent, parseIdList, removeIds, toggleId } from '../../../shared/rules/id-list'

describe('UNIT-01 id 清單規則', () => {
  it('parseIdList', () => {
    expect(parseIdList(null)).toEqual([])
    expect(parseIdList('["a","b"]')).toEqual(['a', 'b'])
    expect(parseIdList('not json')).toEqual([])
    expect(parseIdList('{"a":1}')).toEqual([])
    expect(parseIdList('["a",1,"a",""]')).toEqual(['a'])
  })

  it('toggleId', () => {
    expect(toggleId(['a'], 'b')).toEqual(['b', 'a'])
    expect(toggleId(['b', 'a'], 'b')).toEqual(['a'])
  })

  it('addRecent', () => {
    expect(addRecent(['a', 'b'], 'b', 500)).toEqual(['b', 'a'])
    expect(addRecent(['a', 'b', 'c'], 'd', 3)).toEqual(['d', 'a', 'b'])
  })

  it('removeIds', () => {
    expect(removeIds(['a', 'b'], ['a'])).toEqual(['b'])
    expect(removeIds(['a'], ['x'])).toEqual(['a'])
    expect(removeIds(['a', 'b', 'c'], ['a', 'c'])).toEqual(['b'])
  })

  it('原陣列不被改動', () => {
    const list = Object.freeze(['a', 'b'])
    expect(() => toggleId(list, 'c')).not.toThrow()
    expect(() => toggleId(list, 'a')).not.toThrow()
    expect(() => addRecent(list, 'c', 2)).not.toThrow()
    expect(() => removeIds(list, ['a'])).not.toThrow()
    expect(list).toEqual(['a', 'b'])
  })
})

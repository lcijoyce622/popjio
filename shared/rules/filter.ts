import {
  CATEGORIES,
  COUNTIES,
  KEYWORD_MAX_LENGTH,
  LISTING_SUBTYPES,
  LISTING_TYPES,
  NEW_WITHIN_DAYS,
  type CategoryCode,
  type ListingType,
} from '../constants/listing'
import type { ListFilters, Listing } from '../types/listing'
import { daysBetween } from './date'
import { countyLabel, subtypeLabel, typeLabel } from './labels'

export const EMPTY_FILTERS: ListFilters = {
  categories: [],
  county: '',
  q: '',
  subtype: '',
  onlyNew: false,
}

function firstValue(value: unknown): string {
  const picked = Array.isArray(value) ? value[0] : value
  return typeof picked === 'string' ? picked : ''
}

// 這個入口可選的細項;只有「找空間」有細項篩選,其他回空陣列
export function filterSubtypes(type: ListingType): readonly { code: string; label: string }[] {
  return type === 'space' ? LISTING_SUBTYPES.space : []
}

// 網址參數 → 篩選條件;只收常數表的值
// 有沒有選任何條件(決定要不要顯示「清除篩選」)
export function isFiltered(f: ListFilters): boolean {
  return f.categories.length > 0 || f.county !== '' || f.q !== '' || f.subtype !== '' || f.onlyNew
}

export function parseListQuery(query: Record<string, unknown>, type: ListingType): ListFilters {
  const wanted = new Set(firstValue(query.cat).split(','))
  const categories = CATEGORIES.filter((c) => wanted.has(c.code)).map((c) => c.code)

  const county = firstValue(query.county)
  const countyCode = COUNTIES.find((c) => c.code === county)?.code ?? ''

  const q = Array.from(firstValue(query.q).trim()).slice(0, KEYWORD_MAX_LENGTH).join('')

  const sub = firstValue(query.sub)
  const subtype = filterSubtypes(type).some((s) => s.code === sub) ? sub : ''

  return { categories, county: countyCode, q, subtype, onlyNew: firstValue(query.new) === '1' }
}

// 篩選條件 → 網址參數;只寫有值的鍵
export function toListQuery(f: ListFilters): Record<string, string> {
  const query: Record<string, string> = {}
  if (f.categories.length > 0) query.cat = f.categories.join(',')
  if (f.county) query.county = f.county
  if (f.q) query.q = f.q
  if (f.subtype) query.sub = f.subtype
  if (f.onlyNew) query.new = '1'
  return query
}

// 換入口時帶過去的條件:不含細項
export function sharedQuery(f: ListFilters): Record<string, string> {
  return toListQuery({ ...f, subtype: '' })
}

// 收錄日離今天不到 NEW_WITHIN_DAYS 天(未來的日期也算新)
export function isNew(listedAt: string, today: string): boolean {
  return daysBetween(listedAt, today) < NEW_WITHIN_DAYS
}

function searchText(item: Listing): string {
  return [
    item.excerpt,
    typeLabel(item.type),
    subtypeLabel(item.subtype),
    countyLabel(item.county),
    item.district ?? '',
  ]
    .join('\n')
    .toLowerCase()
}

export function filterListings(
  items: readonly Listing[],
  type: ListingType,
  f: ListFilters,
  today: string,
): Listing[] {
  const q = f.q.toLowerCase()
  return items.filter((item) => {
    if (item.type !== type) return false
    if (f.subtype && item.subtype !== f.subtype) return false
    if (
      f.categories.length > 0 &&
      !f.categories.some((c: CategoryCode) => item.categories.includes(c))
    )
      return false
    if (f.county && item.county !== f.county) return false
    if (q && !searchText(item).includes(q)) return false
    if (f.onlyNew && !isNew(item.listedAt, today)) return false
    return true
  })
}

// 收錄日新的在前;同一天照原順序
export function sortListings(items: readonly Listing[]): Listing[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      if (a.item.listedAt === b.item.listedAt) return a.index - b.index
      return a.item.listedAt < b.item.listedAt ? 1 : -1
    })
    .map(({ item }) => item)
}

// 依入口順序(找老師、徵模特、找學生、找空間)各取最新一則;某入口沒有就跳過
export function latestPerType(items: readonly Listing[]): Listing[] {
  const sorted = sortListings(items)
  return LISTING_TYPES.flatMap((t) => {
    const hit = sorted.find((i) => i.type === t.code)
    return hit ? [hit] : []
  })
}

import { LISTING_TYPES, type ListingType } from '../constants/listing'
import type { ListingsFile } from '../types/listing'
import { latestPerType } from './filter'

export type ListingsScope = 'meta' | 'latest' | ListingType
export type ListingsStatus = 'loading' | 'ready' | 'empty' | 'error'

function countByType(items: ListingsFile['items']): Record<ListingType, number> {
  return Object.fromEntries(
    LISTING_TYPES.map((t) => [t.code, items.filter((i) => i.type === t.code).length]),
  ) as Record<ListingType, number>
}

// 每頁只帶自己需要的資料
export function pickListings(file: ListingsFile, scope: ListingsScope): ListingsFile {
  if (scope === 'meta') return { ...file, items: [], counts: countByType(file.items) }
  if (scope === 'latest') return { ...file, items: latestPerType(file.items) }
  return { ...file, items: file.items.filter((i) => i.type === scope) }
}

export function toListingsStatus(input: {
  pending: boolean
  error?: unknown
  data?: { items: readonly unknown[] } | null
}): ListingsStatus {
  if (input.pending) return 'loading'
  if (input.error || !input.data) return 'error'
  return input.data.items.length === 0 ? 'empty' : 'ready'
}

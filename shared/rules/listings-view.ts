import { HOME_LATEST_COUNT, type ListingType } from '../constants/listing'
import type { ListingsFile } from '../types/listing'
import { latestListings } from './filter'

export type ListingsScope = 'meta' | 'latest' | ListingType
export type ListingsStatus = 'loading' | 'ready' | 'empty' | 'error'

// 每頁只帶自己需要的資料
export function pickListings(file: ListingsFile, scope: ListingsScope): ListingsFile {
  if (scope === 'meta') return { ...file, items: [] }
  if (scope === 'latest') return { ...file, items: latestListings(file.items, HOME_LATEST_COUNT) }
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

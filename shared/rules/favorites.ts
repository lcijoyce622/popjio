import type { Listing } from '../types/listing'
import type { StoredIdsStatus } from './id-list'

export interface FavoriteSplit {
  listings: Listing[]
  goneIds: string[]
}

export type FavoritesStatus = 'loading' | 'ready' | 'empty' | 'error'

// 照收藏順序對上刊登;資料裡找不到的(已下架)放進 goneIds
export function splitFavorites(ids: readonly string[], items: readonly Listing[]): FavoriteSplit {
  const byId = new Map(items.map((item) => [item.id, item]))
  const listings: Listing[] = []
  const goneIds: string[] = []
  for (const id of ids) {
    const listing = byId.get(id)
    if (listing) listings.push(listing)
    else goneIds.push(id)
  }
  return { listings, goneIds }
}

// 收藏頁狀態:沒讀過儲存是 loading;沒收藏直接 empty,不等資料;其餘看資料讀取結果
export function toFavoritesStatus(input: {
  storage: StoredIdsStatus
  ids: readonly string[]
  pending: boolean
  error?: unknown
  hasData: boolean
}): FavoritesStatus {
  if (input.storage === 'unknown') return 'loading'
  if (input.ids.length === 0) return 'empty'
  if (input.pending) return 'loading'
  if (input.error || !input.hasData) return 'error'
  return 'ready'
}

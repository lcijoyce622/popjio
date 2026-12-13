import { DEV_SHEET_CACHE_MS } from '../../shared/constants/sheet'

// 同一個 key 在 ttlMs 內重用結果(還在讀的那次也共用);失敗不記住,下一次重讀。ttlMs 是 0 時每次都跑
export function createShortCache(ttlMs: number, now: () => number = Date.now) {
  const cache = new Map<string, { at: number; value: Promise<unknown> }>()
  return <T>(key: string, fn: () => Promise<T>): Promise<T> => {
    if (ttlMs <= 0) return fn()
    const hit = cache.get(key)
    // 同一個 key 永遠存同一種 T(呼叫端自己保證),Map 本身只能存 unknown
    if (hit && now() - hit.at < ttlMs) return hit.value as Promise<T>
    const value = fn()
    cache.set(key, { at: now(), value })
    value.catch(() => {
      if (cache.get(key)?.value === value) cache.delete(key)
    })
    return value
  }
}

// 只有開發站記住;打包時由 prerenderOnce 負責只讀一次
export const devCache = createShortCache(import.meta.dev ? DEV_SHEET_CACHE_MS : 0)

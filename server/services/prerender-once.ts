// 打包期間同一個 key 只跑一次、重複使用結果(失敗也重用);非打包時每次都跑
export function createOnce(enabled: boolean) {
  const cache = new Map<string, Promise<unknown>>()
  return <T>(key: string, fn: () => Promise<T>): Promise<T> => {
    if (!enabled) return fn()
    // 同一個 key 永遠存同一種 T(呼叫端自己保證),Map 本身只能存 unknown
    let hit = cache.get(key) as Promise<T> | undefined
    if (!hit) {
      hit = fn()
      cache.set(key, hit)
    }
    return hit
  }
}

export const prerenderOnce = createOnce(Boolean(import.meta.prerender))

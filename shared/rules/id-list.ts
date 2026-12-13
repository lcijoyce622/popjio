// 存在瀏覽器的 id 清單讀得到沒有:還沒讀、讀到了、瀏覽器不給存取
export type StoredIdsStatus = 'unknown' | 'ready' | 'unavailable'

// 讀出存起來的 id 清單:null、壞掉的 JSON、不是陣列都當空清單;只留非空字串,重複的留第一次出現的
export function parseIdList(raw: string | null): string[] {
  if (raw === null) return []
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(value)) return []
  const ids = value.filter((v): v is string => typeof v === 'string' && v.length > 0)
  return [...new Set(ids)]
}

// 有就拿掉、沒有就放最前面,回新陣列
export function toggleId(list: readonly string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [id, ...list]
}

// 放到最前面(已有就移到最前面),只留最新的 limit 個
export function addRecent(list: readonly string[], id: string, limit: number): string[] {
  return [id, ...list.filter((x) => x !== id)].slice(0, limit)
}

// 拿掉指定的幾個 id,沒有的就略過,回新陣列
export function removeIds(list: readonly string[], ids: readonly string[]): string[] {
  return list.filter((x) => !ids.includes(x))
}

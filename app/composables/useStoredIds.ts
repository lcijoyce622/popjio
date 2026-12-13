import { parseIdList, type StoredIdsStatus } from '#shared/rules/id-list'
import type { StoredIdsKey } from '#shared/constants/storage'

// 存在瀏覽器的 id 清單:打包出的畫面一律先當成空的,掛上後呼叫 load 才讀;讀寫都包 try/catch
export function useStoredIds(key: StoredIdsKey) {
  const state = useState<{ status: StoredIdsStatus; ids: string[] }>('stored-ids:' + key, () => ({
    status: 'unknown',
    ids: [],
  }))

  // 只讀一次;瀏覽器不給讀就是 unavailable
  function load() {
    if (import.meta.server || state.value.status !== 'unknown') return
    try {
      state.value = { status: 'ready', ids: parseIdList(localStorage.getItem(key)) }
    } catch {
      state.value = { status: 'unavailable', ids: [] }
    }
  }

  // 寫入成功回 true 並更新清單;寫入失敗回 false、狀態改 unavailable、清單維持原樣
  function save(next: string[]): boolean {
    try {
      localStorage.setItem(key, JSON.stringify(next))
      state.value = { status: 'ready', ids: next }
      return true
    } catch {
      state.value = { status: 'unavailable', ids: state.value.ids }
      return false
    }
  }

  return {
    status: computed(() => state.value.status),
    ids: computed(() => state.value.ids),
    load,
    save,
  }
}

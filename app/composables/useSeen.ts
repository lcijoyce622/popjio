import { SEEN_LIMIT } from '#shared/constants/layout'
import { STORAGE_KEYS } from '#shared/constants/storage'
import { addRecent } from '#shared/rules/id-list'

// 看過:最近看過的 id 清單存在瀏覽器;存不進去就算了,不提示
export function useSeen() {
  const store = useStoredIds(STORAGE_KEYS.seen)
  if (getCurrentInstance()) onMounted(store.load)

  function isSeen(id: string): boolean {
    return store.ids.value.includes(id)
  }

  function markSeen(id: string) {
    store.load()
    store.save(addRecent(store.ids.value, id, SEEN_LIMIT))
  }

  return { isSeen, markSeen }
}

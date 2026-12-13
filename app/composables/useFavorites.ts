import { STORAGE_KEYS } from '#shared/constants/storage'
import { removeIds, toggleId } from '#shared/rules/id-list'

// 收藏:id 清單存在瀏覽器;存不進去時用提示條告訴使用者
export function useFavorites() {
  const store = useStoredIds(STORAGE_KEYS.favorites)
  const toast = useToast()
  if (getCurrentInstance()) onMounted(store.load)

  function isFavorite(id: string): boolean {
    return store.ids.value.includes(id)
  }

  function saveOrWarn(next: string[]) {
    if (!store.save(next)) toast.show('這個瀏覽器不能儲存收藏')
  }

  function toggle(id: string) {
    store.load()
    saveOrWarn(toggleId(store.ids.value, id))
  }

  function removeMany(ids: readonly string[]) {
    store.load()
    saveOrWarn(removeIds(store.ids.value, ids))
  }

  return { status: store.status, ids: store.ids, isFavorite, toggle, removeMany }
}

import { splitFavorites, toFavoritesStatus } from '#shared/rules/favorites'
import type { ListingsFile } from '#shared/types/listing'

// 收藏頁的資料:在瀏覽器端讀整份 /data/listings.json,照收藏順序對上刊登;已下架的自動從收藏移除並記下幾則
export function useFavoriteListings() {
  const fav = useFavorites()
  const { data, status, error } = useAsyncData(
    'listings:favorites',
    () => $fetch<ListingsFile>('/data/listings.json'),
    { server: false },
  )

  // 資料讀到了才比對;讀不到時不能把收藏當成下架清掉
  const split = computed(() =>
    data.value ? splitFavorites(fav.ids.value, data.value.items) : { listings: [], goneIds: [] },
  )
  const removedCount = ref(0)
  watch(
    () => split.value.goneIds,
    (gone) => {
      if (gone.length === 0) return
      removedCount.value += gone.length
      fav.removeMany(gone)
    },
    { immediate: true },
  )

  const viewStatus = computed(() =>
    toFavoritesStatus({
      storage: fav.status.value,
      ids: fav.ids.value,
      pending: status.value !== 'success' && status.value !== 'error',
      error: error.value,
      hasData: Boolean(data.value),
    }),
  )

  return {
    status: viewStatus,
    listings: computed(() => split.value.listings),
    removedCount: readonly(removedCount),
    // 使用者按掉下架提示;收藏已經移除,下次打開本來就不會再提示,不用另外存
    dismissRemoved: () => {
      removedCount.value = 0
    },
    builtAt: computed(() => data.value?.builtAt),
  }
}

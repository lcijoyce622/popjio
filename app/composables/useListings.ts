import { pickListings, toListingsStatus, type ListingsScope } from '#shared/rules/listings-view'
import type { ListingsFile } from '#shared/types/listing'

// 讀 /data/listings.json,在打包時就挑出這一頁要的部分;下載過的範圍直接用
export function useListings(scope: ListingsScope) {
  const asyncData = useAsyncData(
    `listings:${scope}`,
    () => $fetch<ListingsFile>('/data/listings.json'),
    {
      transform: (file) => pickListings(file, scope),
      getCachedData: (key, app) => app.payload.data[key] ?? app.static.data[key],
    },
  )
  const { data, status, error, refresh } = asyncData

  const listingsStatus = computed(() =>
    toListingsStatus({
      pending: status.value !== 'success' && status.value !== 'error',
      error: error.value,
      data: data.value,
    }),
  )

  // loaded 可以 await:打包時等資料讀回來
  return { status: listingsStatus, file: data, refresh, loaded: asyncData }
}

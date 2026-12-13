import { pickListings, toListingsStatus, type ListingsScope } from '#shared/rules/listings-view'
import type { ListingsFile } from '#shared/types/listing'

// 讀 /data/listings.json,在打包時就挑出這一頁要的部分;下載過的範圍直接用
export function useListings(scope: ListingsScope) {
  const { data, status, error, refresh } = useAsyncData(
    `listings:${scope}`,
    () => $fetch<ListingsFile>('/data/listings.json'),
    {
      transform: (file) => pickListings(file, scope),
      getCachedData: (key, app) => app.payload.data[key] ?? app.static.data[key],
    },
  )

  const listingsStatus = computed(() =>
    toListingsStatus({
      pending: status.value !== 'success' && status.value !== 'error',
      error: error.value,
      data: data.value,
    }),
  )

  return { status: listingsStatus, file: data, refresh }
}

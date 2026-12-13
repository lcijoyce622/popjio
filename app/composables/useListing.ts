import { pickListing, toListingStatus } from '#shared/rules/listings-view'
import type { ListingsFile } from '#shared/types/listing'

// 讀 /data/listings.json,在打包時就只挑出這一則;下載過的直接用
export function useListing(id: string) {
  const { data, status, error } = useAsyncData(
    `listing:${id}`,
    () => $fetch<ListingsFile>('/data/listings.json'),
    {
      transform: (file) => pickListing(file, id),
      getCachedData: (key, app) => app.payload.data[key] ?? app.static.data[key],
    },
  )

  const listingStatus = computed(() =>
    toListingStatus({
      pending: status.value !== 'success' && status.value !== 'error',
      error: error.value,
      data: data.value,
    }),
  )

  return {
    status: listingStatus,
    listing: computed(() => data.value?.item ?? null),
    builtAt: computed(() => data.value?.builtAt),
  }
}

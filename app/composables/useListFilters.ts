import type { ListingType } from '#shared/constants/listing'
import { EMPTY_FILTERS, parseListQuery } from '#shared/rules/filter'

// 目前網址的篩選條件;接手打包出來的畫面時先回空條件,避免畫面跳動
export function useListFilters(type: MaybeRefOrGetter<ListingType>) {
  const route = useRoute()
  const ready = ref(import.meta.client && !useNuxtApp().isHydrating)
  onMounted(() => {
    ready.value = true
  })

  return computed(() => (ready.value ? parseListQuery(route.query, toValue(type)) : EMPTY_FILTERS))
}

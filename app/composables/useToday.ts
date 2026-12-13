import { toTaipeiDate } from '#shared/rules/date'

// 「今天」:先用打包當天(跟打包出來的畫面一致),畫面掛上後換成瀏覽器的台北今天
export function useToday(builtAt: MaybeRefOrGetter<string | undefined>) {
  const mounted = ref(false)
  onMounted(() => {
    mounted.value = true
  })

  return computed(() => {
    const built = toValue(builtAt)
    if (mounted.value || !built) return toTaipeiDate(new Date())
    return toTaipeiDate(new Date(built))
  })
}

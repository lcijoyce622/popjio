// 滑到底就多顯示一批;已顯示筆數依網址記住,從詳情頁返回時還原,條件換了就是新的網址、回到第一批
export function useInfiniteList<T>(items: MaybeRefOrGetter<readonly T[]>, batchSize: number) {
  const route = useRoute()
  const counts = useState<Record<string, number>>('list-count', () => ({}))
  const shownCount = computed({
    get: () => counts.value[route.fullPath] ?? batchSize,
    set: (n) => {
      counts.value[route.fullPath] = n
    },
  })

  const total = computed(() => toValue(items).length)
  const visible = computed(() => toValue(items).slice(0, shownCount.value))
  const hasMore = computed(() => shownCount.value < total.value)

  // 底部觀察元素進畫面就多顯示一批;加完重新觀察,畫面很高、底部還看得到時會再加
  const sentinel = ref<HTMLElement | null>(null)
  let observer: IntersectionObserver | null = null

  function loadMore() {
    if (!hasMore.value) return
    shownCount.value = Math.min(shownCount.value + batchSize, total.value)
    nextTick(() => {
      if (!observer || !sentinel.value) return
      observer.unobserve(sentinel.value)
      observer.observe(sentinel.value)
    })
  }

  watch(sentinel, (el, old) => {
    if (old) observer?.unobserve(old)
    if (el) observer?.observe(el)
  })

  onMounted(() => {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMore()
      },
      { rootMargin: '200px' },
    )
    if (sentinel.value) observer.observe(sentinel.value)
  })

  onBeforeUnmount(() => {
    observer?.disconnect()
    observer = null
  })

  return { visible, hasMore, sentinel }
}

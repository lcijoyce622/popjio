// 目標元素完全捲出畫面上方時回 true;回到畫面內(或還在畫面下方)回 false
export function useScrolledPast(target: Ref<HTMLElement | null>) {
  const past = ref(false)
  let observer: IntersectionObserver | null = null

  watch(target, (el, old) => {
    if (old) observer?.unobserve(old)
    if (el) observer?.observe(el)
  })

  onMounted(() => {
    observer = new IntersectionObserver((entries) => {
      const last = entries[entries.length - 1]
      if (last) past.value = !last.isIntersecting && last.boundingClientRect.bottom < 0
    })
    if (target.value) observer.observe(target.value)
  })

  onBeforeUnmount(() => {
    observer?.disconnect()
    observer = null
  })

  return past
}

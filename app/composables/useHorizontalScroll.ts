import { DRAG_SCROLL_THRESHOLD_PX } from '#shared/constants/layout'

type DragState = 'idle' | 'pressing' | 'dragging'

// 讓橫向捲動列在電腦上也能滑:滑鼠滾輪改成左右捲(捲到底就交回整頁捲動)、按住拖曳跟著移動,拖完放開不算點擊。
// 觸控本來就能滑,只處理滑鼠
export function useHorizontalScroll(target: Ref<HTMLElement | null>) {
  let state: DragState = 'idle'
  let startX = 0
  let startLeft = 0

  function canScroll(el: HTMLElement, delta: number): boolean {
    const max = el.scrollWidth - el.clientWidth
    if (max <= 0) return false
    return delta > 0 ? el.scrollLeft < max - 1 : el.scrollLeft > 0
  }

  function onWheel(event: WheelEvent) {
    const el = target.value
    if (!el || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
    if (!canScroll(el, event.deltaY)) return
    event.preventDefault()
    el.scrollLeft += event.deltaY
  }

  function swallowClick(event: MouseEvent) {
    event.preventDefault()
    event.stopPropagation()
  }

  function onPointerMove(event: PointerEvent) {
    const el = target.value
    if (!el || state === 'idle') return
    const dx = event.clientX - startX
    if (state === 'pressing' && Math.abs(dx) < DRAG_SCROLL_THRESHOLD_PX) return
    state = 'dragging'
    el.scrollLeft = startLeft - dx
  }

  function onPointerUp() {
    window.removeEventListener('pointermove', onPointerMove)
    const el = target.value
    if (state === 'dragging' && el) {
      // 拖曳結束後緊接的那次 click 不算點選;下一輪就拿掉,不影響之後的點擊
      el.addEventListener('click', swallowClick, { capture: true, once: true })
      setTimeout(() => el.removeEventListener('click', swallowClick, { capture: true }), 0)
    }
    state = 'idle'
  }

  function onPointerDown(event: PointerEvent) {
    const el = target.value
    if (!el || event.pointerType !== 'mouse' || event.button !== 0) return
    if (el.scrollWidth <= el.clientWidth) return
    state = 'pressing'
    startX = event.clientX
    startLeft = el.scrollLeft
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp, { once: true })
  }

  // 連結和圖片的原生拖曳會搶走滑鼠,拖曳列時關掉
  function onDragStart(event: DragEvent) {
    event.preventDefault()
  }

  function attach(el: HTMLElement) {
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', onPointerDown)
    el.addEventListener('dragstart', onDragStart)
  }

  function detach(el: HTMLElement) {
    el.removeEventListener('wheel', onWheel)
    el.removeEventListener('pointerdown', onPointerDown)
    el.removeEventListener('dragstart', onDragStart)
  }

  onMounted(() => {
    watch(
      target,
      (el, old) => {
        if (old) detach(old)
        if (el) attach(el)
      },
      { immediate: true },
    )
  })

  onBeforeUnmount(() => {
    if (target.value) detach(target.value)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
  })
}

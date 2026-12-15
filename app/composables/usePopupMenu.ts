// 彈出選單的開關:Esc、點外面、換頁後關閉;Esc 關閉時焦點回到按鈕
export function usePopupMenu() {
  const route = useRoute()
  const open = ref(false)
  const button = ref<HTMLButtonElement | null>(null)
  const box = ref<HTMLElement | null>(null)

  function toggle() {
    open.value = !open.value
  }

  function close(focusButton: boolean) {
    if (!open.value) return
    open.value = false
    if (focusButton) button.value?.focus()
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') close(true)
  }

  function onPointerDown(e: PointerEvent) {
    if (box.value && !box.value.contains(e.target as Node)) close(false)
  }

  watch(open, (isOpen) => {
    if (isOpen) {
      document.addEventListener('keydown', onKeydown)
      document.addEventListener('pointerdown', onPointerDown)
    } else {
      document.removeEventListener('keydown', onKeydown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  })

  watch(
    () => route.fullPath,
    () => close(false),
  )

  onBeforeUnmount(() => {
    document.removeEventListener('keydown', onKeydown)
    document.removeEventListener('pointerdown', onPointerDown)
  })

  return { open, button, box, toggle, close }
}

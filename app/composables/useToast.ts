import { TOAST_MS } from '#shared/constants/layout'

let timer: ReturnType<typeof setTimeout> | null = null

// 底部提示條:同時只顯示一則,新的蓋掉舊的並重新計時
export function useToast() {
  const toast = useState<{ message: string; seq: number } | null>('toast', () => null)

  function show(message: string) {
    toast.value = { message, seq: (toast.value?.seq ?? 0) + 1 }
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      toast.value = null
      timer = null
    }, TOAST_MS)
  }

  return { toast: readonly(toast), show }
}

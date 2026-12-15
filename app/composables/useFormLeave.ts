import type { FormLeaveKind } from '#shared/constants/form'

// 前往 Google 表單前的提示框:全站共用一個(app.vue 放 CommonFormLeaveDialog),每次點都跳
// 狀態:closed → open → closed;按「前往表單」才開新分頁
interface FormLeaveState {
  state: 'closed' | 'open'
  kind: FormLeaveKind
  url: string | null
}

// 觸發的按鈕只在瀏覽器端用來還焦點,不放進 useState(不能序列化)
let trigger: HTMLElement | null = null

export function useFormLeave() {
  const leave = useState<FormLeaveState>('form-leave', () => ({
    state: 'closed',
    kind: 'post',
    url: null,
  }))

  // returnTo:關掉後焦點要回去的按鈕;沒給就回到被點的那個(選單項目會跟著選單收起,要給選單按鈕)
  function request(
    event: MouseEvent,
    url: string,
    kind: FormLeaveKind,
    returnTo?: HTMLElement | null,
  ) {
    event.preventDefault()
    trigger = returnTo ?? (event.currentTarget as HTMLElement | null)
    leave.value = { state: 'open', kind, url }
  }

  function close() {
    leave.value = { ...leave.value, state: 'closed', url: null }
    const el = trigger
    trigger = null
    void nextTick(() => el?.focus())
  }

  function confirm() {
    const url = leave.value.url
    if (url) window.open(url, '_blank', 'noopener,noreferrer')
    close()
  }

  return { leave, request, confirm, cancel: close }
}

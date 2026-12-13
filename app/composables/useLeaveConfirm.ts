import { STORAGE_KEYS } from '#shared/constants/storage'
import { toTaipeiDate } from '#shared/rules/date'
import { needsLeaveConfirm } from '#shared/rules/leave-confirm'

// 瀏覽器儲存不能用時當作今天沒確認過、寫入失敗就忽略
function readConfirmedOn(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS.leaveConfirmedOn)
  } catch {
    return null
  }
}

function writeConfirmedOn(today: string) {
  try {
    localStorage.setItem(STORAGE_KEYS.leaveConfirmedOn, today)
  } catch {
    // 忽略
  }
}

function open(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer')
}

// 離站提醒:今天確認過就直接開新分頁,沒有就先跳提醒(closed → open → closed)
export function useLeaveConfirm() {
  const state = ref<'closed' | 'open'>('closed')
  const pendingUrl = ref<string | null>(null)
  let trigger: HTMLElement | null = null

  function close() {
    state.value = 'closed'
    pendingUrl.value = null
    // 等對話框關掉後再把焦點還給原本的按鈕
    const el = trigger
    trigger = null
    void nextTick(() => el?.focus())
  }

  function request(url: string, el: HTMLElement) {
    const today = toTaipeiDate(new Date())
    if (!needsLeaveConfirm(readConfirmedOn(), today)) {
      open(url)
      return
    }
    pendingUrl.value = url
    trigger = el
    state.value = 'open'
  }

  function confirm() {
    const url = pendingUrl.value
    writeConfirmedOn(toTaipeiDate(new Date()))
    if (url) open(url)
    close()
  }

  function cancel() {
    close()
  }

  return { state, pendingUrl, request, confirm, cancel }
}

import { shareMethod } from '#shared/rules/share'

let state: 'idle' | 'sharing' = 'idle'

// 分享目前的網址:手機用系統分享,其他複製連結;進行中不重複觸發
export function useShare() {
  const toast = useToast()

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.show('已複製')
    } catch {
      toast.show('複製失敗,請直接複製網址列的網址')
    }
  }

  async function share(): Promise<void> {
    if (state === 'sharing') return
    state = 'sharing'
    try {
      const method = shareMethod({
        canShare: typeof navigator.share === 'function',
        coarse: window.matchMedia('(pointer: coarse)').matches,
      })
      if (method === 'system') {
        try {
          await navigator.share({ url: window.location.href, title: document.title })
          return
        } catch (e) {
          // 使用者自己取消:什麼都不做;其他錯誤改走複製
          if (e instanceof DOMException && e.name === 'AbortError') return
        }
      }
      await copy()
    } finally {
      state = 'idle'
    }
  }

  return { share }
}

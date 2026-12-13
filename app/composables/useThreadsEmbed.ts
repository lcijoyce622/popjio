import { EMBED_POLL_MS, EMBED_TIMEOUT_MS, THREADS_EMBED_SCRIPT } from '#shared/constants/detail'

export type EmbedStatus = 'loading' | 'shown' | 'failed'

declare global {
  interface Window {
    instgrm?: { Embeds?: { process?: () => void } }
  }
}

const SCRIPT_ID = 'threads-embed'

// 官方嵌入程式只載一次;已載成功就叫它重新掃描,沒載成功(被擋、斷網)就移掉舊標籤重抓
function ensureScript() {
  const process = window.instgrm?.Embeds?.process
  const old = document.getElementById(SCRIPT_ID)
  if (old && process) {
    process()
    return
  }
  old?.remove()
  const script = document.createElement('script')
  script.id = SCRIPT_ID
  script.async = true
  script.src = THREADS_EMBED_SCRIPT
  document.head.appendChild(script)
}

let quoteSeq = 0

// 嵌入程式只認 blockquote 上的貼文網址;它顯示完會依 id 移掉這個佔位區塊,所以要有 id。
// 佔位區塊本身用 hidden 藏起來(嵌入程式只複製 class 和 style 給小視窗,不會跟著藏),畫面上不出現沒樣式的連結
function createQuote(permalink: string): HTMLQuoteElement {
  const quote = document.createElement('blockquote')
  quote.id = `threads-quote-${++quoteSeq}`
  quote.className = 'text-post-media'
  quote.hidden = true
  quote.setAttribute('data-text-post-permalink', permalink)
  quote.setAttribute('data-text-post-version', '0')
  return quote
}

// Threads 嵌入:loading → shown | failed。顯示與否看嵌入程式插入的小視窗高度是否大於 0(試做 2,docs/tech-v1.md)
export function useThreadsEmbed(
  container: Ref<HTMLElement | null>,
  permalink: MaybeRefOrGetter<string>,
) {
  const status = ref<EmbedStatus>('loading')
  let timer: ReturnType<typeof setInterval> | null = null

  function stop() {
    if (timer !== null) clearInterval(timer)
    timer = null
  }

  let run = 0

  // 先切回 loading,等畫面把容器畫回來(失敗時容器可能被換掉)再放入嵌入
  async function start() {
    stop()
    const current = ++run
    status.value = 'loading'
    await nextTick()
    const box = container.value
    if (!box || current !== run) return
    box.replaceChildren(createQuote(toValue(permalink)))
    ensureScript()
    const startedAt = Date.now()
    timer = setInterval(() => {
      const frame = box.querySelector('iframe')
      if (frame && frame.offsetHeight > 0) {
        status.value = 'shown'
        stop()
      } else if (Date.now() - startedAt >= EMBED_TIMEOUT_MS) {
        status.value = 'failed'
        stop()
      }
    }, EMBED_POLL_MS)
  }

  onMounted(start)
  watch(() => toValue(permalink), start)
  onBeforeUnmount(() => {
    run++
    stop()
  })

  return { status, reload: start }
}

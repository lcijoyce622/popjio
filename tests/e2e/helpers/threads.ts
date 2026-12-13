import type { BrowserContext, Page } from '@playwright/test'

// 假的 embed.js:把 blockquote 換成指定高度的 iframe,並記下 process 被呼叫幾次
function fakeEmbedScript(height: number): string {
  return `window.__processCalls = 0;
window.instgrm = { Embeds: { process() {
  window.__processCalls++;
  document.querySelectorAll('blockquote.text-post-media').forEach((b) => {
    const f = document.createElement('iframe');
    f.style.height = '${height}px';
    f.style.display = 'block';
    f.style.border = '0';
    b.replaceWith(f);
  });
} } };
window.instgrm.Embeds.process();`
}

export type ThreadsMode = 'ok' | 'zero' | 'block'

export interface ThreadsMock {
  // embed.js 被請求的次數
  embedRequests: () => number
  // 換成別種行為(例:先擋掉、之後放行)
  set: (mode: ThreadsMode) => Promise<void>
}

// 攔截 threads.com / threads.net:一律不打真的網路。
// ok:embed.js 換成假的(iframe 高度 300);zero:iframe 高度維持 0;block:全部擋掉
// 其他請求(例如離站後開的新分頁)回空白
export async function mockThreads(
  target: Page | BrowserContext,
  mode: ThreadsMode = 'ok',
): Promise<ThreadsMock> {
  const context = 'newPage' in target ? target : target.context()
  let embedCount = 0
  let current = mode
  const pattern = /threads\.(com|net)/

  async function install() {
    await context.unroute(pattern)
    await context.route(pattern, (route) => {
      const url = route.request().url()
      if (current === 'block') return route.abort()
      if (url.endsWith('/embed.js')) {
        embedCount++
        return route.fulfill({
          contentType: 'application/javascript',
          body: fakeEmbedScript(current === 'zero' ? 0 : 300),
        })
      }
      return route.fulfill({ contentType: 'text/html', body: '' })
    })
  }

  await install()
  return {
    embedRequests: () => embedCount,
    set: async (next) => {
      current = next
      await install()
    },
  }
}

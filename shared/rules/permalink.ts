import { THREADS_HOSTS } from '../constants/listing'
import { normalizeAccount } from './account'

const PATH_PATTERN = /^\/@([^/]+)\/post\/([A-Za-z0-9_-]+)\/?$/

// Threads 帳號頁網址(帳號要先過 normalizeAccount)
export function threadsProfileUrl(account: string): string {
  return `https://www.threads.com/@${account}`
}

export interface ParsedPermalink {
  account: string
  code: string
  url: string
}

// Threads 貼文網址拆出帳號與代碼,網址重組成固定格式(丟掉查詢字串與 #);不是 Threads 貼文回 null
export function parsePermalink(raw: string): ParsedPermalink | null {
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:') return null
  if (!(THREADS_HOSTS as readonly string[]).includes(url.hostname)) return null
  const match = PATH_PATTERN.exec(url.pathname)
  if (!match) return null
  const account = normalizeAccount(decodeURIComponent(match[1]!))
  if (!account) return null
  const code = match[2]!
  return { account, code, url: `${threadsProfileUrl(account)}/post/${code}` }
}

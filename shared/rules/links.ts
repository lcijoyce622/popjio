import type { Listing } from '../types/listing'
import { normalizeAccount } from './account'
import { parsePermalink, threadsProfileUrl } from './permalink'

export interface ContactLinks {
  post: string | null
  threads: string | null
  ig: string | null
}

const LISTING_PREFIX = '/p/'

// 詳情頁網址;id 一律編碼
export function listingPath(id: string): string {
  return `${LISTING_PREFIX}${encodeURIComponent(id)}`
}

// 網址是不是詳情頁(跟 listingPath 共用同一個前綴)
export function isListingPath(path: string): boolean {
  return path.startsWith(LISTING_PREFIX)
}

// 聯絡連結每一項都重新檢查,不合格的回 null
export function contactLinks(listing: Pick<Listing, 'permalink' | 'threads' | 'ig'>): ContactLinks {
  const threads = normalizeAccount(listing.threads ?? '')
  const ig = normalizeAccount(listing.ig ?? '')
  return {
    post: listing.permalink ? (parsePermalink(listing.permalink)?.url ?? null) : null,
    threads: threads ? threadsProfileUrl(threads) : null,
    ig: ig ? `https://www.instagram.com/${ig}/` : null,
  }
}

export interface ContactButtons {
  main: { href: string; kind: 'post' | 'threads' } | null
  // 只在主按鈕是原貼文時有值(主按鈕已是 Threads 就不重複)
  threads: string | null
  ig: string | null
}

// 聯絡區按鈕:有原貼文就以原貼文為主;沒有原貼文但有 Threads,改以 Threads 為主
export function contactButtons(links: ContactLinks): ContactButtons {
  if (links.post) {
    return { main: { href: links.post, kind: 'post' }, threads: links.threads, ig: links.ig }
  }
  if (links.threads) {
    return { main: { href: links.threads, kind: 'threads' }, threads: null, ig: links.ig }
  }
  return { main: null, threads: null, ig: links.ig }
}

// 檢舉表單網址:去前後空白後以 https:// 開頭才收
export function reportLink(url: string): string | null {
  const trimmed = url.trim()
  return trimmed.startsWith('https://') ? trimmed : null
}

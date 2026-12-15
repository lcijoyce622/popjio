import { REPORT_FORM, type ReportKind } from '../constants/form'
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
  // 只剩「看原貼文」;帳號改放卡片底部(accountLinks)(使用者決定,2026-12-15)
  main: { href: string; kind: 'post' } | null
}

// 聯絡區按鈕:有原貼文才有「看原貼文」
export function contactButtons(links: ContactLinks): ContactButtons {
  return { main: links.post ? { href: links.post, kind: 'post' } : null }
}

export interface AccountLink {
  kind: 'threads' | 'ig'
  name: string
  href: string
}

// 卡片底部的帳號連結:Threads 在前、IG 在後,格式不對的不給
export function accountLinks(listing: Pick<Listing, 'threads' | 'ig'>): AccountLink[] {
  const links = contactLinks({ permalink: null, ...listing })
  const out: AccountLink[] = []
  const threads = normalizeAccount(listing.threads ?? '')
  const ig = normalizeAccount(listing.ig ?? '')
  if (threads && links.threads) out.push({ kind: 'threads', name: threads, href: links.threads })
  if (ig && links.ig) out.push({ kind: 'ig', name: ig, href: links.ig })
  return out
}

// 檢舉表單網址:去前後空白後以 https:// 開頭才收
export function reportLink(url: string): string | null {
  const trimmed = url.trim()
  return trimmed.startsWith('https://') ? trimmed : null
}

// 下架與檢舉表單的預填網址:帶入是哪一則與申請類型;表單網址不合格回 null
export function reportFormLink(base: string, listingUrl: string, kind: ReportKind): string | null {
  const url = reportLink(base)
  if (!url) return null
  const u = new URL(url)
  u.searchParams.set('usp', 'pp_url')
  u.searchParams.set(REPORT_FORM.entries.type, REPORT_FORM.types[kind])
  u.searchParams.set(REPORT_FORM.entries.listing, listingUrl)
  return u.toString()
}

// 待審清單(Google 表單回應)一列轉成刊登;不碰網路
import { DISTRICTS } from '../constants/districts'
import {
  FORM_SUBTYPE_CHOICES,
  FORM_TYPE_CHOICES,
  IMAGE_LIMITS,
  SELF_IMAGE_PREFIX,
} from '../constants/form'
import { UNKNOWN_COUNTY, type ListingType } from '../constants/listing'
import { POST_PROBLEMS, SKIP_REASONS, type SkipReasonKey } from '../constants/sheet'
import type { Listing, PendingRowResult, SheetRecord } from '../types/listing'
import { parseSheetDate } from './date'
import { fail, parseCategories, parseCounty, parseOptionalAccount, pass, type Step } from './parse'
import { parsePermalink } from './permalink'
import { checkSelfExcerpt, normalizeText } from './text'

export interface SubmittedAt {
  date: string // YYYYMMDD
  time: string // HHmmss
}

const SUBMITTED_PATTERN =
  /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})\s+(?:(上午|下午)\s*)?(\d{1,2}):(\d{2}):(\d{2})$/

// 送出時間:2026/12/11 下午 3:30:45、2026/12/11 15:30:45、2026-12-11 15:30:45;不合法回 null
export function parseSubmittedAt(raw: string): SubmittedAt | null {
  const match = SUBMITTED_PATTERN.exec(raw.trim())
  if (!match) return null
  const [, y, m, d, period, h, min, sec] = match
  const date = parseSheetDate(`${y}-${m}-${d}`)
  if (!date) return null
  let hour = Number(h)
  if (period) {
    if (hour < 1 || hour > 12) return null
    hour = (hour % 12) + (period === '下午' ? 12 : 0)
  } else if (hour > 23) {
    return null
  }
  if (Number(min) > 59 || Number(sec) > 59) return null
  const pad = (n: number) => String(n).padStart(2, '0')
  return { date: date.replaceAll('-', ''), time: `${pad(hour)}${min}${sec}` }
}

export function selfListingId(submittedAt: SubmittedAt): string {
  return `S-${submittedAt.date}-${submittedAt.time}`
}

const FILE_ID_PATTERN = /^[A-Za-z0-9_-]{10,}$/
const FILE_PATH_PATTERN = /^\/file\/d\/([^/]+)\//

// 圖片格(逗號分開的雲端硬碟網址)取檔案代碼:只收 https 的 drive.google.com,不合格的略過,最多取前 5 個
export function parseDriveFileIds(cell: string): string[] {
  const ids: string[] = []
  for (const part of cell.split(',').map((p) => p.trim())) {
    let url: URL
    try {
      url = new URL(part)
    } catch {
      continue
    }
    if (url.protocol !== 'https:' || url.hostname !== 'drive.google.com') continue
    const id =
      url.pathname === '/open'
        ? url.searchParams.get('id')
        : FILE_PATH_PATTERN.exec(url.pathname)?.[1]
    if (id && FILE_ID_PATTERN.test(id)) ids.push(id)
  }
  return ids.slice(0, IMAGE_LIMITS.maxCount)
}

// index 從 1 起算
export function selfImagePath(id: string, index: number): string {
  return `${SELF_IMAGE_PREFIX}${id}-${index}.jpg`
}

// 圖片網址的檔名只認這個格式(id 加第幾張)
const SELF_IMAGE_FILE_PATTERN = new RegExp(`^S-\\d{8}-\\d{6}-[1-${IMAGE_LIMITS.maxCount}]\\.jpg$`)

export function isSelfImageFile(file: string): boolean {
  return SELF_IMAGE_FILE_PATTERN.test(file)
}

type Choice = { label: string; code: string }

function parseFormType(raw: string): Step<ListingType> {
  const found = FORM_TYPE_CHOICES.find((c) => c.label === raw)
  return found ? pass(found.type) : fail('type')
}

// 徵模特沒有細項,三個細項欄都要空;其他入口看自己那一欄
function parseFormSubtype(type: ListingType, v: (field: string) => string): Step<string | null> {
  if (type === 'model') {
    const filled = ['subtype_course', 'subtype_seeking', 'subtype_space'].some((f) => v(f) !== '')
    return filled ? fail('subtypeForModel') : pass(null)
  }
  const options: readonly Choice[] = FORM_SUBTYPE_CHOICES[type]
  const found = options.find((c) => c.label === v(`subtype_${type}`))
  return found ? pass(found.code) : fail('subtype')
}

export function parsePendingRow(
  record: SheetRecord,
  sheet: string,
  today: string,
): PendingRowResult {
  const v = (field: string) => (record.values[field] ?? '').trim()
  let id: string | null = null
  const skip = (reason: SkipReasonKey): PendingRowResult => ({
    ok: false,
    skipped: { sheet, row: record.row, id, reason: SKIP_REASONS[reason] },
  })

  const submittedAt = parseSubmittedAt(v('submittedAt'))
  if (!submittedAt) return skip('submittedAt')
  id = selfListingId(submittedAt)

  const approvedAt = parseSheetDate(v('approvedAt'))
  if (!approvedAt) return skip('approvedAt')
  if (approvedAt > today) return skip('approvedAtFuture')

  const type = parseFormType(v('type'))
  if (!type.ok) return skip(type.reason)
  const subtype = parseFormSubtype(type.value, v)
  if (!subtype.ok) return skip(subtype.reason)
  const categories = parseCategories(v('categories'))
  if (!categories.ok) return skip(categories.reason)
  const county = parseCounty(v('county'))
  if (!county.ok) return skip(county.reason)

  let district: string | null = null
  if (county.value !== UNKNOWN_COUNTY.code) {
    const raw = v(`district_${county.value}`)
    if (raw !== '') {
      const options: readonly string[] = DISTRICTS[county.value]
      if (!options.includes(raw)) return skip('districtNotInCounty')
      district = raw
    }
  }

  const excerpt = normalizeText(record.values.excerpt ?? '')
  const excerptProblem = checkSelfExcerpt(excerpt)
  if (excerptProblem) return skip(excerptProblem)

  const threadsInput = parseOptionalAccount(v('threads'), 'threads')
  if (!threadsInput.ok) return skip(threadsInput.reason)
  // 有 Threads 的人填「IG 帳號」(選填),沒有的人填「你的 IG 帳號」(必填);同一列只會有一欄有值
  const ig = parseOptionalAccount(v('ig') || v('igOnly'), 'ig')
  if (!ig.ok) return skip(ig.reason)

  // 貼文網址:要是這個 Threads 帳號自己發的;不合格只是不放貼文,那則照常上架
  let permalink: string | null = null
  let postProblem: string | null = null
  let threads = threadsInput.value
  const postRaw = v('post')
  if (postRaw !== '') {
    const post = parsePermalink(postRaw)
    if (!post) {
      postProblem = POST_PROBLEMS.notThreadsPost
    } else if (threads !== null && threads !== post.account) {
      postProblem = POST_PROBLEMS.notOwner
    } else {
      permalink = post.url
      threads = post.account
    }
  }
  if (threads === null && ig.value === null) return skip('noAccount')

  const listing: Listing = {
    id,
    source: 'self',
    type: type.value,
    subtype: subtype.value,
    categories: categories.value,
    county: county.value,
    district,
    excerpt,
    permalink,
    threads,
    ig: ig.value,
    fee: null,
    isOrg: false,
    listedAt: approvedAt,
    postedOn: `${submittedAt.date.slice(0, 4)}-${submittedAt.date.slice(4, 6)}-${submittedAt.date.slice(6)}`,
    images: [],
  }
  return { ok: true, listing, imageFileIds: parseDriveFileIds(v('image')), postProblem }
}

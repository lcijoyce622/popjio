import {
  CATEGORIES,
  CATEGORIES_COUNT,
  COUNTIES,
  DISTRICT_MAX_LENGTH,
  FEE_MAX_LENGTH,
  LISTING_SUBTYPES,
  LISTING_TYPES,
  UNKNOWN_COUNTY,
  type CategoryCode,
  type CountyCode,
  type ListingType,
} from '../constants/listing'
import { ORG_VALUES, SKIP_REASONS, type SkipReasonKey } from '../constants/sheet'
import type { Listing, RowResult, SheetRecord } from '../types/listing'
import { normalizeAccount } from './account'
import { parseSheetDate } from './date'
import { parsePermalink } from './permalink'
import { checkExcerpt, countChars, hasForbiddenContent, normalizeText } from './text'

export type Step<T> = { ok: true; value: T } | { ok: false; reason: SkipReasonKey }

export const pass = <T>(value: T): Step<T> => ({ ok: true, value })
export const fail = <T>(reason: SkipReasonKey): Step<T> => ({ ok: false, reason })

function parseType(raw: string): Step<ListingType> {
  const found = LISTING_TYPES.find((t) => t.sheetLabel === raw)
  return found ? pass(found.code) : fail('type')
}

function parseSubtype(type: ListingType, raw: string): Step<string | null> {
  const options: readonly { code: string; sheetLabel: string }[] = LISTING_SUBTYPES[type]
  if (options.length === 0) return raw === '' ? pass(null) : fail('subtypeForModel')
  const found = options.find((s) => s.sheetLabel === raw)
  return found ? pass(found.code) : fail('subtype')
}

export function parseCategories(raw: string): Step<CategoryCode[]> {
  const labels = [...new Set(raw.split(/[、,，\s]+/).filter((s) => s !== ''))]
  if (labels.length < CATEGORIES_COUNT.min || labels.length > CATEGORIES_COUNT.max) {
    return fail('categoriesCount')
  }
  const codes: CategoryCode[] = []
  for (const label of labels) {
    const found = CATEGORIES.find((c) => c.label === label)
    if (!found) return fail('category')
    codes.push(found.code)
  }
  return pass(codes)
}

export function parseCounty(raw: string): Step<CountyCode> {
  if (raw === UNKNOWN_COUNTY.label) return pass(UNKNOWN_COUNTY.code)
  const label = raw.replaceAll('台', '臺')
  const found = COUNTIES.find((c) => c.label === label)
  return found ? pass(found.code) : fail('county')
}

// 選填的短文字(行政區、費用):空白回 null;超過字數或有禁止的內容就不合格
function parseShortText(raw: string, max: number, reason: SkipReasonKey): Step<string | null> {
  if (raw === '') return pass(null)
  if (countChars(raw) > max || hasForbiddenContent(raw)) return fail(reason)
  return pass(raw)
}

export function parseOptionalAccount(raw: string, reason: SkipReasonKey): Step<string | null> {
  if (raw === '') return pass(null)
  const account = normalizeAccount(raw)
  return account ? pass(account) : fail(reason)
}

function parseIsOrg(raw: string): Step<boolean> {
  if (raw === ORG_VALUES.yes) return pass(true)
  if (raw === '' || raw === ORG_VALUES.no) return pass(false)
  return fail('isOrg')
}

// 檢查順序固定,只回報第一個不合格的原因;狀態由 buildListingsFile 先處理
export function parseMainRow(record: SheetRecord, sheet: string, today: string): RowResult {
  const v = (field: string) => (record.values[field] ?? '').trim()
  let id: string | null = null
  const skip = (reason: SkipReasonKey): RowResult => ({
    ok: false,
    skipped: { sheet, row: record.row, id, reason: SKIP_REASONS[reason] },
  })

  const post = parsePermalink(v('permalink'))
  if (!post) return skip('permalink')
  id = post.code

  const listedAt = parseSheetDate(v('listedAt'))
  if (!listedAt) return skip('listedAt')
  if (listedAt > today) return skip('listedAtFuture')

  const type = parseType(v('type'))
  if (!type.ok) return skip(type.reason)
  const subtype = parseSubtype(type.value, v('subtype'))
  if (!subtype.ok) return skip(subtype.reason)
  const categories = parseCategories(v('categories'))
  if (!categories.ok) return skip(categories.reason)
  const county = parseCounty(v('county'))
  if (!county.ok) return skip(county.reason)
  const district = parseShortText(v('district'), DISTRICT_MAX_LENGTH, 'district')
  if (!district.ok) return skip(district.reason)

  const excerpt = normalizeText(record.values.excerpt ?? '')
  const excerptProblem = checkExcerpt(excerpt)
  if (excerptProblem) return skip(excerptProblem)

  const threadsRaw = v('threads')
  const threads =
    threadsRaw === '' ? pass(post.account) : parseOptionalAccount(threadsRaw, 'threads')
  if (!threads.ok) return skip(threads.reason)
  const ig = parseOptionalAccount(v('ig'), 'ig')
  if (!ig.ok) return skip(ig.reason)
  const fee = parseShortText(v('fee'), FEE_MAX_LENGTH, 'fee')
  if (!fee.ok) return skip(fee.reason)
  const isOrg = parseIsOrg(v('isOrg'))
  if (!isOrg.ok) return skip(isOrg.reason)

  const listing: Listing = {
    id: post.code,
    source: 'curated',
    type: type.value,
    subtype: subtype.value,
    categories: categories.value,
    county: county.value,
    district: district.value,
    excerpt,
    permalink: post.url,
    threads: threads.value,
    ig: ig.value,
    fee: fee.value,
    isOrg: isOrg.value,
    listedAt,
    postedOn: listedAt,
    images: [],
  }
  return { ok: true, listing }
}

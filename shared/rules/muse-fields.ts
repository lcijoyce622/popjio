// Muse CSV 單一欄位的轉換;規則見 docs/sheet.md「整理資料的轉換規則」
import {
  CATEGORIES,
  CATEGORIES_COUNT,
  COUNTIES,
  DISTRICT_MAX_LENGTH,
  EXCERPT_LENGTH,
  EXCERPT_MAX_LINE_BREAKS,
  FEE_MAX_LENGTH,
  UNKNOWN_COUNTY,
} from '../constants/listing'
import {
  CATEGORY_KEYWORDS,
  COUNTY_CITIES,
  COUNTY_SHORT,
  EXCERPT_BREAK_CHARS,
  EXCERPT_KEEP_CHARS,
  FEE_UNKNOWN_VALUES,
  UNKNOWN_MARKERS,
  HAIR_KEYWORD,
  HAIR_MAKEUP_KEYWORDS,
  NEED_RULES,
  NEED_TYPE_LABEL,
  ORG_POSTER_KEYWORDS,
  OTHER_CATEGORY,
  REJECT_REASONS,
  SPACE_RULES,
  SPORT_KEYWORDS,
  type MuseNeed,
} from '../constants/muse'
import { countChars, hasForbiddenContent, normalizeText } from './text'

export type RejectReason = (typeof REJECT_REASONS)[keyof typeof REJECT_REASONS]

const includesAny = (text: string, keywords: readonly string[]) =>
  keywords.some((k) => text.includes(k))

// 需求類型_統一優先,比不到再看需求類型_原始
export function classifyNeed(unified: string, raw: string): MuseNeed | null {
  for (const text of [unified, raw]) {
    const rule = NEED_RULES.find((r) => includesAny(text, r.keywords))
    if (rule) return rule.need
  }
  return null
}

export type TypeResult =
  { ok: true; type: string; subtype: string } | { ok: false; type: string; reason: RejectReason }

export function resolveType(input: {
  unified: string
  raw: string
  classFormat: string
  spaceType: string
  content: string
}): TypeResult {
  const need = classifyNeed(input.unified, input.raw)
  const rawType = (input.unified || input.raw).trim()
  if (need === null) return { ok: false, type: rawType, reason: REJECT_REASONS.needUnknown }
  if (need === 'hiring') return { ok: false, type: rawType, reason: REJECT_REASONS.hiring }
  if (need === 'other') return { ok: false, type: rawType, reason: REJECT_REASONS.other }
  const type = NEED_TYPE_LABEL[need]
  if (need === 'course') {
    return { ok: true, type, subtype: input.classFormat.includes('體驗課') ? '體驗課' : '課程' }
  }
  if (need === 'model') return { ok: true, type, subtype: '' }
  if (need === 'seeking') return { ok: true, type, subtype: '想找老師' }
  // 找空間:先看空間類型,沒有就看需求類型與內容
  for (const text of [input.spaceType, `${input.unified} ${input.raw}`, input.content]) {
    const rule = SPACE_RULES.find((r) => includesAny(text, r.keywords))
    if (rule) return { ok: true, type, subtype: rule.subtype }
  }
  return { ok: false, type, reason: REJECT_REASONS.spaceType }
}

const CATEGORY_LABELS: readonly string[] = CATEGORIES.map((c) => c.label)

// 內容裡最早出現的類別關鍵字
function guessCategory(text: string): string | null {
  let best: { label: string; at: number } | null = null
  for (const { label, keywords } of CATEGORY_KEYWORDS) {
    for (const keyword of keywords) {
      const at = text.indexOf(keyword)
      if (at >= 0 && (best === null || at < best.at)) best = { label, at }
    }
  }
  return best?.label ?? null
}

export type CategoryResult = { ok: true; labels: string[] } | { ok: false; reason: RejectReason }

export function resolveCategories(raw: string, domain: string, content: string): CategoryResult {
  const tokens = raw
    .split(/[、,，/／;；|\n]+/)
    .map((t) => t.trim())
    .filter(Boolean)
  const labels: string[] = []
  let unsupported = false
  for (const token of tokens) {
    const head = token.split(/[-－–—_]/)[0]!.trim()
    if (CATEGORY_LABELS.includes(token)) labels.push(token)
    else if (CATEGORY_LABELS.includes(head)) labels.push(head)
    else if (token.includes(HAIR_KEYWORD)) {
      if (includesAny(token, HAIR_MAKEUP_KEYWORDS) || includesAny(content, HAIR_MAKEUP_KEYWORDS)) {
        labels.push('彩妝新秘')
      } else unsupported = true
    } else if (includesAny(token, SPORT_KEYWORDS)) unsupported = true
    else if (token === OTHER_CATEGORY) {
      const guessed = guessCategory(content)
      if (guessed) labels.push(guessed)
    } else {
      const guessed = guessCategory(token)
      if (guessed) labels.push(guessed)
    }
  }
  const unique = [...new Set(labels)].slice(0, CATEGORIES_COUNT.max)
  if (unique.length > 0) return { ok: true, labels: unique }
  if (unsupported || (tokens.length === 0 && includesAny(domain, SPORT_KEYWORDS))) {
    return { ok: false, reason: REJECT_REASONS.category }
  }
  if (tokens.length === 0) {
    const guessed = guessCategory(content)
    if (guessed) return { ok: true, labels: [guessed] }
  }
  return { ok: false, reason: REJECT_REASONS.categoryUnknown }
}

function cleanDistrict(rest: string): string {
  const district = rest.replace(/^[\s/／\-、,，()（）]+|[\s/／\-、,，()（）]+$/g, '')
  if (countChars(district) > DISTRICT_MAX_LENGTH || hasForbiddenContent(district)) return ''
  return district
}

export function resolveRegion(raw: string): { county: string; district: string } {
  const region = raw.replace(/台/g, '臺').replace(/\s+/g, '').trim()
  const unknown = { county: UNKNOWN_COUNTY.label, district: '' }
  if (!region || region.includes('線上')) return unknown
  for (const { label } of COUNTIES) {
    if (region.startsWith(label)) {
      return { county: label, district: cleanDistrict(region.slice(label.length)) }
    }
  }
  for (const [city, county] of Object.entries(COUNTY_CITIES)) {
    if (region.startsWith(city)) {
      return { county, district: cleanDistrict(city + region.slice(city.length)) }
    }
  }
  for (const [short, county] of Object.entries(COUNTY_SHORT)) {
    if (region.startsWith(short)) {
      return { county, district: cleanDistrict(region.slice(short.length)) }
    }
  }
  return unknown
}

// 換行超過上限:只留前面的換行,後面的換行改成空格
export function limitLineBreaks(text: string): string {
  const parts = text.split('\n')
  if (parts.length - 1 <= EXCERPT_MAX_LINE_BREAKS) return text
  const kept = parts.slice(0, EXCERPT_MAX_LINE_BREAKS + 1)
  const rest = parts.slice(EXCERPT_MAX_LINE_BREAKS + 1)
  kept[kept.length - 1] = [kept[kept.length - 1], ...rest].join(' ')
  return kept.join('\n')
}

// 斷在最後一個標點;句末標點連標點留,逗號類不留
function cutAt(chars: string[], index: number): string {
  const keep = (EXCERPT_KEEP_CHARS as readonly string[]).includes(chars[index]!)
  return chars
    .slice(0, keep ? index + 1 : index)
    .join('')
    .trim()
}

function breakIndexes(chars: string[]): number[] {
  const indexes: number[] = []
  chars.forEach((ch, i) => {
    if ((EXCERPT_BREAK_CHARS as readonly string[]).includes(ch)) indexes.push(i)
  })
  return indexes
}

export type ExcerptResult =
  { ok: true; text: string } | { ok: false; text: string; reason: RejectReason }

export function makeExcerpt(content: string): ExcerptResult {
  const text = limitLineBreaks(normalizeText(content))
  const chars = Array.from(text)
  let excerpt = text
  if (chars.length > EXCERPT_LENGTH.max) {
    const window = chars.slice(0, EXCERPT_LENGTH.max)
    const breaks = breakIndexes(window)
    excerpt = breaks.length > 0 ? cutAt(window, breaks[breaks.length - 1]!) : window.join('').trim()
  }
  if (hasForbiddenContent(excerpt)) {
    const excerptChars = Array.from(excerpt)
    const clean = breakIndexes(excerptChars)
      .reverse()
      .map((i) => cutAt(excerptChars, i))
      .find((candidate) => !hasForbiddenContent(candidate))
    excerpt = clean ?? ''
    if (countChars(excerpt) < EXCERPT_LENGTH.min) {
      return { ok: false, text: excerpt, reason: REJECT_REASONS.contact }
    }
  }
  if (countChars(excerpt) < EXCERPT_LENGTH.min) {
    return { ok: false, text: excerpt, reason: REJECT_REASONS.excerptShort }
  }
  return { ok: true, text: excerpt }
}

export function resolveFee(raw: string): string {
  const fee = raw.replace(/\s+/g, ' ').trim()
  if ((FEE_UNKNOWN_VALUES as readonly string[]).includes(fee.toLowerCase())) return ''
  if (includesAny(fee, UNKNOWN_MARKERS)) return ''
  if (countChars(fee) > FEE_MAX_LENGTH || hasForbiddenContent(fee)) return ''
  return fee
}

export function resolveIsOrg(poster: string): string {
  return includesAny(poster, ORG_POSTER_KEYWORDS) ? '是' : ''
}

// 2026/1/5、2026-01-05 12:30、2026年1月5日 → 2026-01-05;看不出來回 null
export function resolveDate(raw: string): string | null {
  const match = /(\d{4})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})/.exec(raw)
  if (!match) return null
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const built = new Date(Date.UTC(y, m - 1, d))
  if (built.getUTCMonth() !== m - 1 || built.getUTCDate() !== d) return null
  return `${match[1]}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

// 愛心數、留言數:只留整數,抓不到就留空
export function resolveCount(raw: string): string {
  const digits = raw.replace(/[,\s]/g, '')
  return /^\d+$/.test(digits) ? String(Number(digits)) : ''
}

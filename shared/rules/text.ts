import { EXCERPT_LENGTH, EXCERPT_MAX_LINE_BREAKS, SELF_EXCERPT_LENGTH } from '../constants/listing'

const FORBIDDEN_PATTERNS = [
  // 網址
  /https?:\/\//i,
  /www\./i,
  /[a-z0-9-]+\.(com|net|org|tw|co|io|me|cc|ly|app|info|biz)\b/i,
  // 信箱
  /[^\s@]+@[^\s@]+\.[a-z]{2,}/i,
  // 電話
  /09\d{2}[-\s]?\d{3}[-\s]?\d{3}/,
  /\(?0\d{1,2}\)?[-\s]?\d{3,4}[-\s]?\d{4}/,
  // LINE
  /line\s*(id)?\s*[:：@]/i,
  /加\s*賴/,
  /賴\s*[:：]/,
  // 角括號
  /[<>＜＞]/,
]

// 字數:中文、表情符號都算一個字
export function countChars(text: string): number {
  return Array.from(text).length
}

// 換行統一成 \n 並去前後空白
export function normalizeText(text: string): string {
  return text.replace(/\r\n/g, '\n').trim()
}

// 有網址、信箱、電話、LINE、角括號任一種就回 true
export function hasForbiddenContent(text: string): boolean {
  return FORBIDDEN_PATTERNS.some((pattern) => pattern.test(text))
}

export function checkExcerpt(
  text: string,
): 'excerptLength' | 'excerptLineBreaks' | 'excerptForbidden' | null {
  const normalized = normalizeText(text)
  const length = countChars(normalized)
  if (length < EXCERPT_LENGTH.min || length > EXCERPT_LENGTH.max) return 'excerptLength'
  if (normalized.split('\n').length - 1 > EXCERPT_MAX_LINE_BREAKS) return 'excerptLineBreaks'
  if (hasForbiddenContent(normalized)) return 'excerptForbidden'
  return null
}

// 自助刊登的說明:只看字數與禁止內容,換行不限
export function checkSelfExcerpt(text: string): 'selfExcerptLength' | 'excerptForbidden' | null {
  const normalized = normalizeText(text)
  const length = countChars(normalized)
  if (length < SELF_EXCERPT_LENGTH.min || length > SELF_EXCERPT_LENGTH.max) {
    return 'selfExcerptLength'
  }
  if (hasForbiddenContent(normalized)) return 'excerptForbidden'
  return null
}

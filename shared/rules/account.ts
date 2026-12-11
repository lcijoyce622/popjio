import { ACCOUNT_PATTERN } from '../constants/listing'

// 去前後空白、開頭一個 @、轉小寫;格式不符回 null
export function normalizeAccount(raw: string): string | null {
  const trimmed = raw.trim()
  const withoutAt = trimmed.startsWith('@') ? trimmed.slice(1) : trimmed
  const account = withoutAt.toLowerCase()
  return ACCOUNT_PATTERN.test(account) ? account : null
}

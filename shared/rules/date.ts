import { TIMEZONE } from '../constants/listing'

const DATE_PATTERN = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/

function pad(n: number, width = 2): string {
  return String(n).padStart(width, '0')
}

function formatUtc(date: Date): string {
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

// 台北當天的日期(YYYY-MM-DD)
export function toTaipeiDate(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

// 日期字串加減天數,全程用 UTC,不受本機時區影響
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  return formatUtc(new Date(Date.UTC(y, m - 1, d + days)))
}

// 試算表日期(2026-12-11、2026/1/5)轉成 YYYY-MM-DD;不是合法日期回 null
export function parseSheetDate(raw: string): string | null {
  const match = DATE_PATTERN.exec(raw.trim())
  if (!match) return null
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  const built = new Date(Date.UTC(y, m - 1, d))
  if (built.getUTCFullYear() !== y || built.getUTCMonth() !== m - 1 || built.getUTCDate() !== d) {
    return null
  }
  return formatUtc(built)
}

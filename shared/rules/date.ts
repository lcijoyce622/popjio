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

const MS_PER_DAY = 86_400_000
const WEEKDAYS = '日一二三四五六'

function toUtcMs(date: string): number {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  return Date.UTC(y, m - 1, d)
}

// 兩個 YYYY-MM-DD 相差的天數(to - from)
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / MS_PER_DAY)
}

// 「更新日」顯示用:2026-12-07 → 12/7(一);沒有更新日回 null
export function formatUpdatedOn(date: string | null): string | null {
  if (date === null) return null
  const ms = toUtcMs(date)
  const day = new Date(ms)
  return `${day.getUTCMonth() + 1}/${day.getUTCDate()}(${WEEKDAYS[day.getUTCDay()]})`
}

// 發文日顯示用:2026-12-07 → 2026/12/07
export function formatPostedOn(date: string): string {
  return date.replaceAll('-', '/')
}

// 打包時間(ISO)轉成台北時間 MM/DD HH:mm;不合法回 null
export function formatBuiltAt(iso: string): string | null {
  const built = new Date(iso)
  if (Number.isNaN(built.getTime())) return null
  const parts = new Map(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: TIMEZONE,
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
      .formatToParts(built)
      .map((p) => [p.type, p.value]),
  )
  return `${parts.get('month')}/${parts.get('day')} ${parts.get('hour')}:${parts.get('minute')}`
}

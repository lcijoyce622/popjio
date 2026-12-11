import { ACTIVE_STATUS, LISTING_STATUS, SHEET_NAMES, SKIP_REASONS } from '../constants/sheet'
import type {
  BuildSummary,
  Listing,
  ListingsFile,
  SheetRecord,
  SheetRows,
  SkippedRow,
} from '../types/listing'
import { normalizeAccount } from './account'
import { toTaipeiDate } from './date'
import { parseMainRow } from './parse'
import { parsePermalink } from './permalink'

function blockedAccounts(rows: SheetRecord[]): Set<string> {
  const accounts = new Set<string>()
  for (const row of rows) {
    const account = normalizeAccount(row.values.account ?? '')
    if (account) accounts.add(account)
  }
  return accounts
}

// 比對 Threads 帳號、IG 帳號,以及貼文網址裡的帳號
function isBlocked(listing: Listing, blocked: Set<string>): boolean {
  const postAccount = listing.permalink ? parsePermalink(listing.permalink)?.account : undefined
  return [listing.threads, listing.ig, postAccount].some((a) => a != null && blocked.has(a))
}

// 只放「上架、格式合格、id 不重複、帳號不在排除名單」的列;內容不到期
export function buildListingsFile(input: { rows: SheetRows; now: Date }): {
  file: ListingsFile
  summary: BuildSummary
} {
  const sheet = SHEET_NAMES.main
  const today = toTaipeiDate(input.now)
  const blocked = blockedAccounts(input.rows.blocklist)
  const firstRowById = new Map<string, number>()
  const items: Listing[] = []
  const skipped: SkippedRow[] = []
  const summary: BuildSummary = { read: 0, listed: 0, notActive: 0, blocked: 0, skipped }

  for (const record of input.rows.main) {
    summary.read += 1
    const status = (record.values.status ?? '').trim()
    if (!(LISTING_STATUS as readonly string[]).includes(status)) {
      skipped.push({ sheet, row: record.row, id: null, reason: SKIP_REASONS.status })
      continue
    }
    if (status !== ACTIVE_STATUS) {
      summary.notActive += 1
      continue
    }

    const result = parseMainRow(record, sheet, today)
    if (!result.ok) {
      skipped.push(result.skipped)
      continue
    }

    const { listing } = result
    const firstRow = firstRowById.get(listing.id)
    if (firstRow !== undefined) {
      skipped.push({
        sheet,
        row: record.row,
        id: listing.id,
        reason: SKIP_REASONS.duplicate(firstRow),
      })
      continue
    }
    firstRowById.set(listing.id, record.row)

    if (isBlocked(listing, blocked)) {
      summary.blocked += 1
      continue
    }

    items.push(listing)
    summary.listed += 1
  }

  const updatedOn = items.reduce<string | null>(
    (latest, item) => (latest === null || item.listedAt > latest ? item.listedAt : latest),
    null,
  )
  return { file: { items, updatedOn, builtAt: input.now.toISOString() }, summary }
}

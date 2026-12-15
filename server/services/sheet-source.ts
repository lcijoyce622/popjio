import { JWT } from 'google-auth-library'
import sample from '../sample/sheet.json'
import {
  BLOCKLIST_COLUMNS,
  MAIN_COLUMNS,
  PENDING_COLUMNS,
  PROCESSED_MISSING_WARNING,
  REVIEW_STATE_COLUMNS,
  SHEET_FETCH_TIMEOUT_MS,
  SHEET_NAMES,
} from '../../shared/constants/sheet'
import { addDays, toTaipeiDate } from '../../shared/rules/date'
import { mapSheetTable } from '../../shared/rules/sheet'
import type { BuildError, SheetResult } from '../../shared/types/listing'

export interface SheetSourceConfig {
  source: string
  sheetId: string
  // 服務帳號金鑰:JSON 文字,或 Nuxt 已轉好的物件
  credentialsJson: unknown
  now: Date
}

const SCOPE = 'https://www.googleapis.com/auth/spreadsheets.readonly'

function unreachable(message: string): { ok: false; error: BuildError } {
  return { ok: false, error: { code: 'SHEET_UNREACHABLE', message } }
}

// 三個必要分頁加選用的「已處理」:原始儲存格轉成列;任一分頁格式不對就回那個錯
// processed 是 null 表示試算表沒有這個分頁,當成沒有已處理的列、回一則提醒
export function mapSheets(
  main: string[][],
  blocklist: string[][],
  pending: string[][],
  processed: string[][] | null,
): SheetResult {
  const mainResult = mapSheetTable(main, MAIN_COLUMNS, SHEET_NAMES.main)
  if (!mainResult.ok) return mainResult
  const blocklistResult = mapSheetTable(blocklist, BLOCKLIST_COLUMNS, SHEET_NAMES.blocklist)
  if (!blocklistResult.ok) return blocklistResult
  const pendingResult = mapSheetTable(pending, PENDING_COLUMNS, SHEET_NAMES.pending)
  if (!pendingResult.ok) return pendingResult
  const processedResult =
    processed === null ? null : mapSheetTable(processed, PENDING_COLUMNS, SHEET_NAMES.processed)
  if (processedResult && !processedResult.ok) return processedResult

  // 每列目前的「狀態」「上架日期」(選填欄,不會失敗)
  const stateRows = (table: string[][], sheet: string) => {
    const result = mapSheetTable(table, REVIEW_STATE_COLUMNS, sheet)
    return result.ok ? result.rows : []
  }
  return {
    ok: true,
    rows: {
      main: mainResult.rows,
      blocklist: blocklistResult.rows,
      pending: pendingResult.rows,
      processed: processedResult?.ok ? processedResult.rows : [],
      reviewState: {
        pending: stateRows(pending, SHEET_NAMES.pending),
        processed: processed === null ? [] : stateRows(processed, SHEET_NAMES.processed),
      },
    },
    warnings: processed === null ? [PROCESSED_MISSING_WARNING] : [],
  }
}

// 依試算表實際有的分頁決定要讀哪些;三個必要分頁缺哪個就說哪個,「已處理」有才讀
export function pickSheetRanges(
  titles: string[],
): { ok: true; ranges: string[]; hasProcessed: boolean } | { ok: false; error: BuildError } {
  const required = [SHEET_NAMES.main, SHEET_NAMES.blocklist, SHEET_NAMES.pending]
  const missing = required.find((name) => !titles.includes(name))
  if (missing) {
    return { ok: false, error: { code: 'SHEET_FORMAT', message: `找不到分頁「${missing}」` } }
  }
  const hasProcessed = titles.includes(SHEET_NAMES.processed)
  return {
    ok: true,
    ranges: hasProcessed ? [...required, SHEET_NAMES.processed] : required,
    hasProcessed,
  }
}

function readSample(now: Date): SheetResult {
  const today = toTaipeiDate(now)
  const fill = (table: string[][]) =>
    table.map((row) =>
      row.map((cell) =>
        cell.replace(/\{\{today-(\d+)\}\}/g, (_, n: string) => addDays(today, -Number(n))),
      ),
    )
  return mapSheets(
    fill(sample[SHEET_NAMES.main]),
    fill(sample[SHEET_NAMES.blocklist]),
    fill(sample[SHEET_NAMES.pending]),
    SHEET_NAMES.processed in sample ? fill(sample[SHEET_NAMES.processed]) : null,
  )
}

interface ServiceAccountKey {
  client_email: string
  private_key: string
}

// 金鑰可能是文字,也可能已是物件:Nuxt 會把內容是 JSON 的 NUXT_ 環境變數自動轉成物件
export function parseServiceAccountKey(input: unknown): ServiceAccountKey | null {
  let key: unknown = input
  if (typeof input === 'string') {
    try {
      key = JSON.parse(input)
    } catch {
      return null
    }
  }
  if (typeof key !== 'object' || key === null) return null
  const { client_email, private_key } = key as Partial<Record<string, unknown>>
  if (typeof client_email !== 'string' || typeof private_key !== 'string') return null
  return { client_email, private_key }
}

async function readGoogle(config: SheetSourceConfig): Promise<SheetResult> {
  if (!config.sheetId || !config.credentialsJson) {
    return unreachable('沒有設定試算表代碼或服務帳號金鑰')
  }
  const key = parseServiceAccountKey(config.credentialsJson)
  if (!key) return unreachable('服務帳號金鑰不是有效的 JSON')

  try {
    const jwt = new JWT({ email: key.client_email, key: key.private_key, scopes: [SCOPE] })
    const { token } = await jwt.getAccessToken()
    const headers = { Authorization: `Bearer ${token}` }
    const base = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(String(config.sheetId))}`
    // 先問有哪些分頁:「已處理」可能還沒建,必要分頁缺了要說缺哪個
    const metaResponse = await fetch(`${base}?fields=sheets.properties.title`, {
      headers,
      signal: AbortSignal.timeout(SHEET_FETCH_TIMEOUT_MS),
    })
    if (metaResponse.status !== 200) {
      return unreachable(`讀不到試算表(HTTP ${metaResponse.status})`)
    }
    const meta = (await metaResponse.json()) as { sheets?: { properties?: { title?: string } }[] }
    const titles = (meta.sheets ?? []).flatMap((s) =>
      s.properties?.title ? [s.properties.title] : [],
    )
    const picked = pickSheetRanges(titles)
    if (!picked.ok) return picked
    const ranges = picked.ranges.map((name) => `ranges=${encodeURIComponent(name)}`).join('&')
    const url = `${base}/values:batchGet?${ranges}&valueRenderOption=FORMATTED_VALUE`
    const response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(SHEET_FETCH_TIMEOUT_MS),
    })
    if (response.status !== 200) {
      return unreachable(`讀不到試算表(HTTP ${response.status})`)
    }
    // valueRenderOption=FORMATTED_VALUE:每格一律回顯示用的文字,沒有值的分頁不回 values
    const body = (await response.json()) as { valueRanges?: { values?: string[][] }[] }
    const [main, blocklist, pending, processed] = body.valueRanges ?? []
    return mapSheets(
      main?.values ?? [],
      blocklist?.values ?? [],
      pending?.values ?? [],
      picked.hasProcessed ? (processed?.values ?? []) : null,
    )
  } catch (error) {
    // 訊息只放錯誤名稱,不放內容(避免帶出金鑰)
    return unreachable(`讀不到試算表(${error instanceof Error ? error.name : 'Error'})`)
  }
}

export async function readSheet(config: SheetSourceConfig): Promise<SheetResult> {
  if (config.source === 'sample') return readSample(config.now)
  return readGoogle(config)
}

import { JWT } from 'google-auth-library'
import sample from '../sample/sheet.json'
import {
  BLOCKLIST_COLUMNS,
  MAIN_COLUMNS,
  PENDING_COLUMNS,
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

// 三個分頁的原始儲存格轉成列;任一分頁格式不對就回那個錯
export function mapSheets(
  main: string[][],
  blocklist: string[][],
  pending: string[][],
): SheetResult {
  const mainResult = mapSheetTable(main, MAIN_COLUMNS, SHEET_NAMES.main)
  if (!mainResult.ok) return mainResult
  const blocklistResult = mapSheetTable(blocklist, BLOCKLIST_COLUMNS, SHEET_NAMES.blocklist)
  if (!blocklistResult.ok) return blocklistResult
  const pendingResult = mapSheetTable(pending, PENDING_COLUMNS, SHEET_NAMES.pending)
  if (!pendingResult.ok) return pendingResult
  return {
    ok: true,
    rows: {
      main: mainResult.rows,
      blocklist: blocklistResult.rows,
      pending: pendingResult.rows,
    },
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
    const ranges = [SHEET_NAMES.main, SHEET_NAMES.blocklist, SHEET_NAMES.pending]
      .map((name) => `ranges=${encodeURIComponent(name)}`)
      .join('&')
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(String(config.sheetId))}/values:batchGet?${ranges}&valueRenderOption=FORMATTED_VALUE`
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(SHEET_FETCH_TIMEOUT_MS),
    })
    if (response.status !== 200) {
      return unreachable(`讀不到試算表(HTTP ${response.status})`)
    }
    // valueRenderOption=FORMATTED_VALUE:每格一律回顯示用的文字,沒有值的分頁不回 values
    const body = (await response.json()) as { valueRanges?: { values?: string[][] }[] }
    const [main, blocklist, pending] = body.valueRanges ?? []
    return mapSheets(main?.values ?? [], blocklist?.values ?? [], pending?.values ?? [])
  } catch (error) {
    // 訊息只放錯誤名稱,不放內容(避免帶出金鑰)
    return unreachable(`讀不到試算表(${error instanceof Error ? error.name : 'Error'})`)
  }
}

export async function readSheet(config: SheetSourceConfig): Promise<SheetResult> {
  if (config.source === 'sample') return readSample(config.now)
  return readGoogle(config)
}

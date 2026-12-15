// 營運指令共用:讀服務帳號金鑰、呼叫試算表 API
// 錯誤訊息只帶 HTTP 狀態與 Google 的錯誤訊息,不帶金鑰
import { JWT } from 'google-auth-library'
import { quoteSheet } from '../../shared/rules/sheet-merge'

const API = 'https://sheets.googleapis.com/v4/spreadsheets'
export const SHEETS_SCOPES = {
  read: 'https://www.googleapis.com/auth/spreadsheets.readonly',
  write: 'https://www.googleapis.com/auth/spreadsheets',
} as const

export interface SheetMeta {
  sheetId: number
  title: string
}

export function readKey(raw: string | undefined): { client_email: string; private_key: string } {
  try {
    const key = JSON.parse(raw ?? '') as Record<string, unknown>
    if (typeof key.client_email === 'string' && typeof key.private_key === 'string') {
      return { client_email: key.client_email, private_key: key.private_key }
    }
  } catch {
    // 下面統一報錯,不印內容(避免帶出金鑰)
  }
  throw new Error('GOOGLE_SA_JSON 不是有效的服務帳號金鑰')
}

export async function createSheetsClient(options: {
  sheetId: string
  keyJson: string | undefined
  scope: string
}) {
  const key = readKey(options.keyJson)
  const jwt = new JWT({ email: key.client_email, key: key.private_key, scopes: [options.scope] })
  const { token } = await jwt.getAccessToken()

  async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(`${API}/${encodeURIComponent(options.sheetId)}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(30000),
    })
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as { error?: { message?: string } }
      throw new Error(`試算表 API 回 HTTP ${response.status}:${body.error?.message ?? ''}`)
    }
    return (await response.json()) as T
  }

  async function readTab(name: string): Promise<string[][]> {
    const range = encodeURIComponent(quoteSheet(name))
    const body = await call<{ values?: string[][] }>(
      `/values/${range}?valueRenderOption=FORMATTED_VALUE`,
    )
    return body.values ?? []
  }

  async function meta(): Promise<SheetMeta[]> {
    const body = await call<{ sheets: { properties: SheetMeta }[] }>(
      '?fields=sheets.properties(sheetId,title)',
    )
    return body.sheets.map((s) => s.properties)
  }

  return { call, readTab, meta }
}

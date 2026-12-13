// 營運指令:把 Muse 匯出的 CSV 照 docs/sheet.md 的轉換規則寫進總表
//
// 用法(GitHub Actions「匯入 Muse CSV」會帶好環境變數):
//   SHEET_ID=<試算表代碼> GOOGLE_SA_JSON="$(cat <金鑰檔>)" \
//     npx tsx tools/ops/import-muse.ts --source <分頁名稱或 .csv 路徑> [--write] [--detail]
//
// 沒有 --write 只算不寫(唯讀金鑰就夠);--write 先把總表複製成帶日期的備份分頁再寫。
// --detail 會印出格子內容,只在本機用(公開 repo 的 Actions 紀錄誰都看得到)。
import { appendFileSync, readFileSync } from 'node:fs'
import { JWT } from 'google-auth-library'
import {
  INTERNAL_HEADERS,
  MUSE_HEADERS,
  MUSE_ONE_OF_HEADERS,
  MUSE_REQUIRED_HEADERS,
} from '../../shared/constants/muse'
import { SHEET_NAMES } from '../../shared/constants/sheet'
import {
  findColumnMismatches,
  isPastedCsvColumn,
  joinPastedCsvColumn,
  parseCsvChecked,
  tableToRecords,
} from '../../shared/rules/csv'
import { convertMuseRecords } from '../../shared/rules/muse'
import { formatImportReport } from '../../shared/rules/muse-report'
import { columnLetter, planMerge, type RowAppend } from '../../shared/rules/sheet-merge'

const API = 'https://sheets.googleapis.com/v4/spreadsheets'
const SCOPES = {
  read: 'https://www.googleapis.com/auth/spreadsheets.readonly',
  write: 'https://www.googleapis.com/auth/spreadsheets',
}

// 失敗時要說清楚停在哪一步
let progress = '沒有改任何一格'

interface Options {
  source: string
  write: boolean
  detail: boolean
}

function parseArgs(argv: string[]): Options {
  const options: Options = { source: '', write: false, detail: false }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--source') options.source = argv[++i] ?? ''
    else if (arg === '--write') options.write = true
    else if (arg === '--detail') options.detail = true
    else throw new Error(`不認得的參數:${arg}`)
  }
  if (!options.source.trim()) throw new Error('要給 --source(分頁名稱或 .csv 路徑)')
  return options
}

function readKey(): { client_email: string; private_key: string } {
  try {
    const key = JSON.parse(process.env.GOOGLE_SA_JSON ?? '') as Record<string, unknown>
    if (typeof key.client_email === 'string' && typeof key.private_key === 'string') {
      return { client_email: key.client_email, private_key: key.private_key }
    }
  } catch {
    // 下面統一報錯,不印內容(避免帶出金鑰)
  }
  throw new Error('GOOGLE_SA_JSON 不是有效的服務帳號金鑰')
}

const quote = (sheet: string) => `'${sheet.replace(/'/g, "''")}'`

function taipeiStamp(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${get('year')}${get('month')}${get('day')}_${get('hour')}${get('minute')}`
}

// 按讚數、留言數用數字寫,其他一律當文字(RAW,不會被當成公式)
function toCellValue(header: string, value: string): string | number {
  const isCount = header === INTERNAL_HEADERS.likes || header === INTERNAL_HEADERS.comments
  return isCount && /^\d+$/.test(value) ? Number(value) : value
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  const sheetId = (process.env.SHEET_ID ?? '').trim()
  if (!sheetId) throw new Error('沒有設定 SHEET_ID')
  const key = readKey()
  const jwt = new JWT({
    email: key.client_email,
    key: key.private_key,
    scopes: [options.write ? SCOPES.write : SCOPES.read],
  })
  const { token } = await jwt.getAccessToken()

  async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(`${API}/${encodeURIComponent(sheetId)}${path}`, {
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

  const readTab = async (name: string) => {
    const range = encodeURIComponent(quote(name))
    const body = await call<{ values?: string[][] }>(
      `/values/${range}?valueRenderOption=FORMATTED_VALUE`,
    )
    return body.values ?? []
  }

  // 來源:.csv 結尾讀檔案,其他當試算表分頁名稱。
  // 分頁可以是一般多欄,也可以是整份 CSV 文字貼在 A 欄(每行一格):後者接回文字再解析
  const warnings: string[] = []
  let csvText: string | null = null
  let sourceTable: string[][] = []
  if (options.source.endsWith('.csv')) {
    csvText = readFileSync(options.source, 'utf8')
  } else {
    const tab = await readTab(options.source)
    if (isPastedCsvColumn(tab, MUSE_HEADERS.permalink)) {
      csvText = joinPastedCsvColumn(tab)
      warnings.push(`分頁是貼在 A 欄的 CSV 文字(${tab.length} 列),已接回 CSV 再解析`)
    }
    sourceTable = tab
  }
  if (csvText !== null) {
    const parsed = parseCsvChecked(csvText)
    if (parsed.unclosedQuote) warnings.push('CSV 最後有引號沒關上:最後一筆可能被截斷或併到前一筆')
    sourceTable = parsed.rows
  }
  const mismatches = findColumnMismatches(sourceTable)
  if (mismatches.length > 0) {
    const width = sourceTable[0]?.length ?? 0
    const list = mismatches
      .slice(0, 20)
      .map((m) => `第 ${m.index} 筆 ${m.cells} 格`)
      .join('、')
    warnings.push(`有 ${mismatches.length} 筆格數和標題(${width} 格)不同,欄位可能錯位:${list}`)
  }
  const { headers, records } = tableToRecords(sourceTable)
  const missing = MUSE_REQUIRED_HEADERS.filter((h) => !headers.includes(h))
  if (missing.length > 0) throw new Error(`來源缺欄位:${missing.join('、')}`)
  if (!MUSE_ONE_OF_HEADERS.some((h) => headers.includes(h))) {
    throw new Error(`來源要有「${MUSE_ONE_OF_HEADERS.join('」或「')}」欄`)
  }

  const hasContent = headers.includes(MUSE_HEADERS.content)
  // 內容類型不是原文(例如摘要)時,開頭一小段取到的是那段文字的開頭,不是貼文原文
  const kinds = new Map<string, number>()
  for (const r of records) {
    const kind = (r[MUSE_HEADERS.contentKind] ?? '').trim() || '(空白)'
    kinds.set(kind, (kinds.get(kind) ?? 0) + 1)
  }
  if (hasContent && kinds.size > 0) {
    const list = [...kinds].map(([k, n]) => `${k} ${n}`).join('、')
    warnings.push(`內容類型:${list}(開頭一小段取自「內容」欄)`)
  }

  const { rows, skipped, deleted, checkedOnly } = convertMuseRecords(records, { hasContent })
  const mainTable = await readTab(SHEET_NAMES.main)
  const plan = planMerge(mainTable, rows, deleted)
  if (!plan.ok) throw new Error(`總表缺欄位:${plan.missingHeaders.join('、')}`)

  let backupSheet: string | undefined
  const cellUpdates = [...plan.updates, ...plan.deletedUpdates]
  if (options.write && (cellUpdates.length > 0 || plan.appends.length > 0)) {
    const meta = await call<{ sheets: { properties: { sheetId: number; title: string } }[] }>(
      '?fields=sheets.properties(sheetId,title)',
    )
    const main = meta.sheets.find((s) => s.properties.title === SHEET_NAMES.main)
    if (!main) throw new Error(`找不到分頁「${SHEET_NAMES.main}」`)
    const titles = new Set(meta.sheets.map((s) => s.properties.title))
    const base = `${SHEET_NAMES.main}備份_${taipeiStamp(new Date())}`
    backupSheet = base
    for (let n = 2; titles.has(backupSheet); n++) backupSheet = `${base}_${n}`
    await call(':batchUpdate', {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            duplicateSheet: {
              sourceSheetId: main.properties.sheetId,
              insertSheetIndex: meta.sheets.length,
              newSheetName: backupSheet,
            },
          },
        ],
      }),
    })
    progress = `已建備份分頁「${backupSheet}」,總表還沒改`

    if (cellUpdates.length > 0) {
      const data = cellUpdates.flatMap((u) =>
        u.changes.map((c) => ({
          range: `${quote(SHEET_NAMES.main)}!${columnLetter(c.column)}${u.rowNumber}`,
          values: [[toCellValue(c.header, c.after)]],
        })),
      )
      await call('/values:batchUpdate', {
        method: 'POST',
        body: JSON.stringify({ valueInputOption: 'RAW', data }),
      })
      progress = `總表現有列已更新、新增列還沒寫;備份在「${backupSheet}」`
    }

    if (plan.appends.length > 0) {
      const header = (mainTable[0] ?? []).map((h) => h.trim())
      const values = plan.appends.map((a: RowAppend) =>
        a.values.map((v, i) => toCellValue(header[i] ?? '', v)),
      )
      const range = encodeURIComponent(`${quote(SHEET_NAMES.main)}!A1`)
      await call(`/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {
        method: 'POST',
        body: JSON.stringify({ values }),
      })
    }
  }

  const report = formatImportReport({
    mode: options.write ? 'write' : 'dry-run',
    source: options.source,
    csvRows: records.length,
    rows,
    skipped,
    plan,
    backupSheet,
    detail: options.detail,
    warnings,
    checkedOnly,
  })
  process.stdout.write(report)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report)
}

main().catch((error: unknown) => {
  // 只印訊息,不印堆疊與請求內容(避免帶出金鑰)
  const message = error instanceof Error ? error.message : 'Error'
  console.error(`匯入失敗(${progress}):${message}`)
  process.exit(1)
})

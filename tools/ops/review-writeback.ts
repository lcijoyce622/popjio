// 營運指令:正式站部署成功後,照打包時算好的寫回清單改試算表(T-016)
//
// 用法(GitHub Actions「更新網站」在正式站部署後會帶好環境變數):
//   SHEET_ID=<試算表代碼> GOOGLE_SA_JSON="$(cat <金鑰檔>)" \
//     npx tsx tools/ops/review-writeback.ts --plan <寫回清單路徑> [--dry-run]
//
// 只動「待審清單」「已處理」兩個分頁:寫「狀態」、把處理完的列搬到已處理(先加到已處理,成功後才刪待審清單那列)。
// 要寫什麼由 shared/rules/review-writeback.ts 算好,這裡只照著呼叫 API。
// --dry-run 只印要做的事、不寫(附帶,驗證時用)。
// repo 是公開的:摘要只寫分頁、列號與原因,不寫格子內容。
import { appendFileSync, readFileSync } from 'node:fs'
import { SELF_REJECT_REASONS } from '../../shared/constants/form'
import { SHEET_NAMES } from '../../shared/constants/sheet'
import {
  REVIEW_SHEET_TITLE,
  isReviewWritebackPlan,
  planSheetOps,
  type SheetOps,
} from '../../shared/rules/review-writeback'
import { columnLetter, parseUpdatedRows, quoteSheet } from '../../shared/rules/sheet-merge'
import type { ReviewSheet, ReviewWritebackPlan } from '../../shared/types/listing'
import { SHEETS_SCOPES, createSheetsClient } from './sheets-api'

const TITLE = '## 審核狀態寫回'

type Client = Awaited<ReturnType<typeof createSheetsClient>>

interface Options {
  plan: string
  dryRun: boolean
}

interface Problem {
  sheet: ReviewSheet
  row: number
  reason: string
}

function parseArgs(argv: string[]): Options {
  const options: Options = { plan: '', dryRun: false }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--plan') options.plan = argv[++i] ?? ''
    else if (arg === '--dry-run') options.dryRun = true
    else throw new Error(`不認得的參數:${arg}`)
  }
  if (!options.plan.trim()) throw new Error('要給 --plan(寫回清單的檔案路徑)')
  return options
}

function readPlan(path: string): ReviewWritebackPlan {
  const value: unknown = JSON.parse(readFileSync(path, 'utf8'))
  if (!isReviewWritebackPlan(value)) throw new Error('寫回清單格式不對')
  return value
}

function table(problems: Problem[]): string[] {
  const cell = (t: string) => t.replaceAll('|', '／')
  return [
    '',
    '| 分頁 | 列號 | 原因 |',
    '| --- | --- | --- |',
    ...problems.map((p) => `| ${REVIEW_SHEET_TITLE[p.sheet]} | ${p.row} | ${cell(p.reason)} |`),
  ]
}

function report(text: string) {
  console.log(text)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + '\n')
}

function describeOps(ops: SheetOps): string {
  const moved = ops.appends.length
  const status = ops.statusCells.filter((c) => c.kind === 'status').length
  const dropped = ops.deleteRows.length - moved
  return `搬到已處理 ${moved} 列、寫狀態 ${status} 格、補完上次沒搬完的 ${dropped} 列`
}

function post(client: Client, path: string, body: unknown) {
  return client.call(path, { method: 'POST', body: JSON.stringify(body) })
}

// 回傳新分頁的 sheetId
async function createProcessedSheet(client: Client, header: string[]): Promise<number> {
  const res = await client.call<{ replies: { addSheet: { properties: { sheetId: number } } }[] }>(
    ':batchUpdate',
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [{ addSheet: { properties: { title: SHEET_NAMES.processed } } }],
      }),
    },
  )
  await client.call(
    `/values/${encodeURIComponent(`${quoteSheet(SHEET_NAMES.processed)}!A1`)}?valueInputOption=RAW`,
    { method: 'PUT', body: JSON.stringify({ values: [header] }) },
  )
  return res.replies[0]!.addSheet.properties.sheetId
}

async function writeHeaders(client: Client, ops: SheetOps) {
  if (ops.headerCells.length === 0) return
  await post(client, '/values:batchUpdate', {
    valueInputOption: 'RAW',
    data: ops.headerCells.map((c) => ({ range: c.a1, values: [[c.value]] })),
  })
}

// 整列用純文字加到已處理(說明以 = 開頭也不會被當算式),回傳實際加到的起訖列號
async function appendRows(client: Client, ops: SheetOps): Promise<[number, number]> {
  const range = encodeURIComponent(`${quoteSheet(SHEET_NAMES.processed)}!A1`)
  const res = await client.call<{ updates?: { updatedRange?: string } }>(
    `/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    { method: 'POST', body: JSON.stringify({ values: ops.appends }) },
  )
  const rows = parseUpdatedRows(res.updates?.updatedRange ?? '')
  if (!rows) throw new Error('看不懂加到已處理的位置')
  return rows
}

// 「通過」寫成勾選值,並設勾選框與退回原因下拉,營運者才能在已處理取消勾選或選退回原因
async function setApprovedAndValidation(
  client: Client,
  ops: SheetOps,
  processedSheetId: number,
  [start, end]: [number, number],
) {
  if (ops.approvedCol !== -1) {
    await post(client, '/values:batchUpdate', {
      valueInputOption: 'USER_ENTERED',
      data: ops.appendApproved.map((v, i) => ({
        range: `${quoteSheet(SHEET_NAMES.processed)}!${columnLetter(ops.approvedCol)}${start + i}`,
        values: [[v]],
      })),
    })
  }
  const gridRange = (col: number) => ({
    sheetId: processedSheetId,
    startRowIndex: start - 1,
    endRowIndex: end,
    startColumnIndex: col,
    endColumnIndex: col + 1,
  })
  const requests = []
  if (ops.approvedCol !== -1) {
    requests.push({
      setDataValidation: {
        range: gridRange(ops.approvedCol),
        rule: { condition: { type: 'BOOLEAN' } },
      },
    })
  }
  if (ops.rejectCol !== -1) {
    requests.push({
      setDataValidation: {
        range: gridRange(ops.rejectCol),
        rule: {
          condition: {
            type: 'ONE_OF_LIST',
            values: SELF_REJECT_REASONS.map((v) => ({ userEnteredValue: v })),
          },
          strict: true,
          showCustomUi: true,
        },
      },
    })
  }
  if (requests.length > 0) await post(client, ':batchUpdate', { requests })
}

async function writeStatus(client: Client, ops: SheetOps) {
  if (ops.statusCells.length === 0) return
  await post(client, '/values:batchUpdate', {
    valueInputOption: 'RAW',
    data: ops.statusCells.map((c) => ({ range: c.a1, values: [[c.value]] })),
  })
}

// 由大到小刪,前面的列號不會被後面的刪除影響
async function deletePendingRows(client: Client, ops: SheetOps, pendingSheetId: number) {
  if (ops.deleteRows.length === 0) return
  await post(client, ':batchUpdate', {
    requests: ops.deleteRows.map((row) => ({
      deleteDimension: {
        range: { sheetId: pendingSheetId, dimension: 'ROWS', startIndex: row - 1, endIndex: row },
      },
    })),
  })
}

function reportDryRun(ops: SheetOps, leftovers: Problem[]) {
  const lines = [`${TITLE}(只算不寫)`, '', `- 會${describeOps(ops)}`]
  if (ops.createProcessed) lines.push('- 會建立「已處理」分頁')
  for (const c of ops.statusCells) lines.push(`- ${c.a1} → ${c.value}`)
  lines.push(`- 待審清單要刪的列:${ops.deleteRows.join('、') || '無'}`)
  if (leftovers.length > 0) lines.push(`- 不會處理 ${leftovers.length} 列:`, ...table(leftovers))
  report(lines.join('\n'))
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  const plan = readPlan(options.plan)
  const leftovers: Problem[] = plan.unidentified.map((u) => ({ ...u }))
  if (plan.entries.length === 0 && leftovers.length === 0) {
    report(`${TITLE}\n\n- 沒有要寫的列`)
    return
  }

  const sheetId = (process.env.SHEET_ID ?? '').trim()
  if (!sheetId) throw new Error('沒有設定 SHEET_ID')
  const client = await createSheetsClient({
    sheetId,
    keyJson: process.env.GOOGLE_SA_JSON,
    scope: options.dryRun ? SHEETS_SCOPES.read : SHEETS_SCOPES.write,
  })

  const sheets = await client.meta()
  const pendingMeta = sheets.find((s) => s.title === SHEET_NAMES.pending)
  if (!pendingMeta) throw new Error(`找不到分頁「${SHEET_NAMES.pending}」`)
  const processedMeta = sheets.find((s) => s.title === SHEET_NAMES.processed)
  const pendingTable = await client.readTab(SHEET_NAMES.pending)
  const processedTable = processedMeta ? await client.readTab(SHEET_NAMES.processed) : null
  const ops = planSheetOps({ pendingTable, processedTable, plan })
  leftovers.push(...ops.notFound.map((n) => ({ sheet: n.sheet, row: n.row, reason: n.reason })))

  if (options.dryRun) {
    reportDryRun(ops, leftovers)
    return
  }

  let step = '建立「已處理」分頁'
  try {
    let processedSheetId = processedMeta?.sheetId
    if (ops.createProcessed)
      processedSheetId = await createProcessedSheet(client, ops.createProcessed)
    step = '補標題'
    await writeHeaders(client, ops)
    if (ops.appends.length > 0) {
      step = '加到已處理'
      const rows = await appendRows(client, ops)
      step = '設定勾選框與退回原因下拉'
      await setApprovedAndValidation(client, ops, processedSheetId!, rows)
    }
    step = '寫狀態'
    await writeStatus(client, ops)
    step = '刪待審清單搬走的列'
    await deletePendingRows(client, ops, pendingMeta.sheetId)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const failed: Problem[] = plan.entries.map((e) => ({
      sheet: e.sheet,
      row: e.row,
      reason: `停在「${step}」:${message}`,
    }))
    const all = [...failed, ...leftovers]
    report(
      [
        TITLE,
        '',
        `- 網站已更新成功;試算表有 ${all.length} 列沒寫回,下次更新會再試`,
        ...table(all),
      ].join('\n'),
    )
    process.exit(1)
  }

  const lines = [TITLE, '', `- ${describeOps(ops)}`]
  if (ops.createProcessed) lines.push('- 建立了「已處理」分頁')
  if (leftovers.length > 0) {
    lines.push(
      `- 有 ${leftovers.length} 列沒寫回(找不到或時間戳記看不懂),請到試算表看`,
      ...table(leftovers),
    )
  }
  report(lines.join('\n'))
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error)
  report(`${TITLE}\n\n- 網站已更新成功;寫回沒有開始:${message}`)
  process.exit(1)
})

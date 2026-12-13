// 匯入結果的摘要文字。repo 是公開的,Actions 紀錄誰都看得到:
// 預設只寫列號、欄位名稱與原因,不寫格子內容;detail 只在本機用
import type { SkippedRow, ConvertedRow } from './muse'
import type { MergePlan } from './sheet-merge'

export interface ReportInput {
  mode: 'dry-run' | 'write'
  source: string
  csvRows: number
  rows: ConvertedRow[]
  skipped: SkippedRow[]
  plan: Extract<MergePlan, { ok: true }>
  backupSheet?: string
  detail?: boolean
  warnings?: string[]
  checkedOnly?: number // 沒有內容欄的 CSV 裡,貼文狀態不是已刪除的列數
}

const MAX_LIST = 200

function countBy<T>(items: T[], key: (item: T) => string): [string, number][] {
  const counts = new Map<string, number>()
  for (const item of items) counts.set(key(item), (counts.get(key(item)) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1])
}

function clip(text: string): string {
  const oneLine = text.replace(/\n/g, '⏎')
  const chars = Array.from(oneLine)
  return chars.length > 60 ? `${chars.slice(0, 60).join('')}…` : oneLine
}

export function formatImportReport(input: ReportInput): string {
  const { plan } = input
  const lines: string[] = []
  const title = input.mode === 'write' ? '匯入 Muse CSV(已寫入)' : '匯入 Muse CSV(只算不寫)'
  lines.push(`## ${title}`, '')
  lines.push(`- 來源:${input.source},${input.csvRows} 列`)
  lines.push(
    `- 新增 ${plan.appends.length} 列、更新 ${plan.updates.length} 列、沒變 ${plan.unchanged} 列、跳過 ${input.skipped.length} 列`,
  )
  if (plan.deletedUpdates.length > 0 || plan.deletedIgnored.length > 0) {
    const verb = input.mode === 'write' ? '已改成' : '會改成'
    lines.push(
      `- 貼文已刪除:${plan.deletedUpdates.length} 列${verb}退回、${plan.deletedIgnored.length} 列不動`,
    )
  }
  if (input.checkedOnly) lines.push(`- 只有檢查結果(存在或無法確認),不動:${input.checkedOnly} 列`)
  if (input.backupSheet) lines.push(`- 寫入前備份到分頁「${input.backupSheet}」`)
  const statuses = countBy(input.rows, (r) => r.cells.狀態)
  lines.push(`- 轉換後狀態:${statuses.map(([s, n]) => `${s} ${n} 筆`).join('、') || '無'}`)
  const cellChanges = countBy(
    plan.updates.flatMap((u) => u.changes),
    (c) => c.header,
  )
  if (cellChanges.length > 0) {
    const total = cellChanges.reduce((sum, [, n]) => sum + n, 0)
    lines.push(`- 會改 ${total} 格:${cellChanges.map(([h, n]) => `${h} ${n}`).join('、')}`)
  }

  if (input.warnings && input.warnings.length > 0) {
    lines.push('', '### 警告', '')
    for (const w of input.warnings) lines.push(`- ${w}`)
  }

  const rejected = input.rows.filter((r) => r.cells.狀態 === '退回')
  if (rejected.length > 0) {
    lines.push('', `### 轉換後狀態為退回(${rejected.length} 列)`, '')
    for (const [reason, count] of countBy(rejected, (r) => r.cells.退回原因)) {
      lines.push(`- ${reason}:${count} 列`)
    }
  }

  if (input.skipped.length > 0) {
    lines.push('', '### 跳過(沒有寫進總表)', '')
    for (const s of input.skipped.slice(0, MAX_LIST))
      lines.push(`- CSV 第 ${s.line} 列:${s.reason}`)
  }

  if (plan.appends.length > 0) {
    lines.push('', '### 新增', '')
    const list = plan.appends.slice(0, MAX_LIST).map((a) => a.line)
    lines.push(`CSV 第 ${list.join('、')} 列`)
  }

  if (plan.updates.length > 0) {
    lines.push('', '### 更新', '')
    for (const u of plan.updates.slice(0, MAX_LIST)) {
      const headers = u.changes.map((c) => c.header).join('、')
      lines.push(`- 總表第 ${u.rowNumber} 列(CSV 第 ${u.line} 列):${headers}`)
      if (input.detail) {
        for (const c of u.changes)
          lines.push(`  - ${c.header}:「${clip(c.before)}」→「${clip(c.after)}」`)
      }
    }
  }

  if (plan.deletedUpdates.length > 0) {
    lines.push('', '### 貼文已刪除,改成退回', '')
    for (const u of plan.deletedUpdates.slice(0, MAX_LIST))
      lines.push(`- 總表第 ${u.rowNumber} 列(CSV 第 ${u.line} 列)`)
  }

  if (plan.deletedIgnored.length > 0) {
    lines.push('', '### 貼文已刪除但不動', '')
    for (const d of plan.deletedIgnored.slice(0, MAX_LIST))
      lines.push(`- CSV 第 ${d.line} 列:${d.reason}`)
  }

  if (plan.sheetDuplicates.length > 0) {
    lines.push('', '### 總表裡同一則貼文有好幾列(只更新第一列)', '')
    for (const d of plan.sheetDuplicates) {
      lines.push(`- 第 ${d.rowNumber} 列與第 ${d.firstRowNumber} 列`)
    }
  }

  const total = Math.max(
    input.skipped.length,
    plan.appends.length,
    plan.updates.length,
    plan.deletedUpdates.length,
    plan.deletedIgnored.length,
  )
  if (total > MAX_LIST) lines.push('', `(清單只列前 ${MAX_LIST} 筆)`)
  return lines.join('\n') + '\n'
}

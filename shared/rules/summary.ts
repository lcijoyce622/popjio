import type { BuildError, BuildSummary, SkippedRow } from '../types/listing'

const TITLE = '## 刊登資料'

function cell(text: string): string {
  return text.replaceAll('|', '／')
}

function table(rows: SkippedRow[]): string[] {
  return [
    '| 分頁 | 列號 | id | 原因 |',
    '| --- | --- | --- | --- |',
    ...rows.map(
      (s) =>
        `| ${cell(s.sheet)} | ${s.row} | ${s.id === null ? '—' : cell(s.id)} | ${cell(s.reason)} |`,
    ),
  ]
}

// 打包成功時的執行摘要(markdown)
export function formatSummary(summary: BuildSummary): string {
  const lines = [
    TITLE,
    '',
    `- 讀到 ${summary.read} 列,上架 ${summary.listed} 則`,
    `- 沒放上網站:未上架 ${summary.notActive} 則、排除名單 ${summary.blocked} 則`,
  ]
  summary.warnings.forEach((w) => lines.push(`- 提醒:${w}`))
  if (summary.skipped.length === 0) {
    lines.push('- 沒有跳過的列')
  } else {
    lines.push(
      `- 跳過 ${summary.skipped.length} 列(格式不對或重複):`,
      '',
      ...table(summary.skipped),
    )
  }
  if (summary.partialSkipped.length > 0) {
    lines.push(
      `- 部分內容沒放上網站 ${summary.partialSkipped.length} 項(那則照常上架):`,
      '',
      ...table(summary.partialSkipped),
    )
  }
  return lines.join('\n')
}

// 打包失敗時的執行摘要(markdown)
export function formatBuildError(error: BuildError): string {
  return `${TITLE}\n\n- 打包失敗:${error.code} ${error.message}`
}

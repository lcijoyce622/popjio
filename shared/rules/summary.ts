import type { BuildError, BuildSummary } from '../types/listing'

const TITLE = '## 刊登資料'

function cell(text: string): string {
  return text.replaceAll('|', '／')
}

// 打包成功時的執行摘要(markdown)
export function formatSummary(summary: BuildSummary): string {
  const lines = [
    TITLE,
    '',
    `- 讀到 ${summary.read} 列,上架 ${summary.listed} 則`,
    `- 沒放上網站:未上架 ${summary.notActive} 則、排除名單 ${summary.blocked} 則`,
  ]
  if (summary.skipped.length === 0) {
    lines.push('- 沒有跳過的列')
  } else {
    lines.push(
      `- 跳過 ${summary.skipped.length} 列(格式不對或重複):`,
      '',
      '| 分頁 | 列號 | id | 原因 |',
      '| --- | --- | --- | --- |',
      ...summary.skipped.map(
        (s) =>
          `| ${cell(s.sheet)} | ${s.row} | ${s.id === null ? '—' : cell(s.id)} | ${cell(s.reason)} |`,
      ),
    )
  }
  return lines.join('\n')
}

// 打包失敗時的執行摘要(markdown)
export function formatBuildError(error: BuildError): string {
  return `${TITLE}\n\n- 打包失敗:${error.code} ${error.message}`
}

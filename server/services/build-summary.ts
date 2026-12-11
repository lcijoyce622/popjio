import { appendFile } from 'node:fs/promises'

// 印到打包輸出;summaryPath 有值(GitHub Actions 的執行摘要檔)時同時追加寫進去
export async function writeBuildSummary(text: string, summaryPath: string): Promise<void> {
  console.log(text)
  if (summaryPath) await appendFile(summaryPath, text + '\n')
}

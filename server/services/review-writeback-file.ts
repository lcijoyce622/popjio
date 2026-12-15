import { writeFile } from 'node:fs/promises'
import type { ReviewWritebackPlan } from '../../shared/types/listing'

// 把寫回清單存成 JSON 檔,給部署後的寫回步驟讀;路徑是空字串(沒設定)就不寫
export async function writeReviewWriteback(plan: ReviewWritebackPlan, path: string): Promise<void> {
  if (path === '') return
  await writeFile(path, JSON.stringify(plan, null, 2), 'utf8')
}

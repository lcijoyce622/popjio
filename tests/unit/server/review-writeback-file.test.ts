import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { writeReviewWriteback } from '../../../server/services/review-writeback-file'
import type { ReviewWritebackPlan } from '../../../shared/types/listing'

describe('T-016 UNIT-15 有設定路徑才寫寫回清單檔(AC-10 的前提)', () => {
  it('有路徑寫成 JSON;空字串不建檔', async () => {
    const plan: ReviewWritebackPlan = {
      builtOn: '2026-12-15',
      entries: [
        {
          sheet: 'pending',
          id: 'S-20261208-100000',
          row: 2,
          action: 'move',
          status: '已上架',
          listedOn: '2026-12-15',
        },
      ],
      unidentified: [],
    }
    const dir = mkdtempSync(path.join(tmpdir(), 'review-writeback-'))
    const file = path.join(dir, 'plan.json')
    await writeReviewWriteback(plan, file)
    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual(plan)

    const skipped = path.join(dir, 'none.json')
    await writeReviewWriteback(plan, '')
    expect(existsSync(skipped)).toBe(false)
  })
})

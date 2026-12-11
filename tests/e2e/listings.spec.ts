import { expect, test } from '@playwright/test'

test.describe('E2E-01 打包後的資料檔', () => {
  test('只有該放的列、更新日與打包時間格式正確', async ({ request }) => {
    const response = await request.get('/data/listings.json')
    expect(response.status()).toBe(200)
    const body = await response.json()
    expect(body.items.map((i: { id: string }) => i.id).sort()).toEqual([
      'SAMPLE01',
      'SAMPLE02',
      'SAMPLE03',
      'SAMPLE04',
      'SAMPLE08',
    ])
    expect(body.updatedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(new Date(body.builtAt).toISOString()).toBe(body.builtAt)
  })
})

test.describe('E2E-02 資料檔沒有內部欄位', () => {
  test('原文不含備註與內部欄位名', async ({ request }) => {
    const response = await request.get('/data/listings.json')
    const text = await response.text()
    expect(text).not.toContain('範例備註-不應出現')
    expect(text).not.toContain('likes')
    expect(text).not.toContain('note')
  })
})

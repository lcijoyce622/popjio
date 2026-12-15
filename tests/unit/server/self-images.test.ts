import { describe, expect, it, vi } from 'vitest'
import { loadSelfImages } from '../../../server/services/self-images'

// 不連 Google 換權杖:用假的 JWT 直接給一個權杖
vi.mock('google-auth-library', () => ({
  JWT: class {
    getAccessToken() {
      return Promise.resolve({ token: 'fake-token' })
    }
  },
}))

describe('T-007 UNIT-23 範例資料的圖片下載(AC-10)', () => {
  it('第 1 張進 Map,第 2 張讀不到進跳過', async () => {
    const { images, skipped } = await loadSelfImages({ source: 'sample', credentialsJson: '' }, [
      { id: 'S-1', index: 1, fileId: 'SAMPLEIMG1', row: 2, sheet: '待審清單' },
      { id: 'S-1', index: 2, fileId: 'NOPEIMG000', row: 2, sheet: '待審清單' },
    ])
    expect(images.has('/images/self/S-1-1.jpg')).toBe(true)
    expect(skipped).toEqual([
      { sheet: '待審清單', row: 2, id: 'S-1', reason: '第 2 張:圖片讀不到(檔案不存在)' },
    ])
  })
})

describe('T-007 ERR-03 雲端硬碟回錯誤或逾時(規格:錯誤)', () => {
  it('HTTP 403、超過 10 MB、逾時都進跳過,不丟例外、訊息不含金鑰', async () => {
    const SECRET = 'FAKE-PRIVATE-KEY-MATERIAL'
    const fakeFetch = (async (input: string | URL | Request) => {
      const url = String(input)
      if (url.includes('FILE403XXX')) return new Response('no', { status: 403 })
      if (url.includes('FILEBIGXXX')) {
        return new Response('x', { status: 200, headers: { 'content-length': '20000000' } })
      }
      throw new DOMException('timed out', 'TimeoutError')
    }) as typeof fetch

    const result = await loadSelfImages(
      {
        source: 'google',
        credentialsJson: JSON.stringify({
          client_email: 'sa@example.iam.gserviceaccount.com',
          private_key: SECRET,
        }),
      },
      [
        { id: 'S-1', index: 1, fileId: 'FILE403XXX', row: 2, sheet: '待審清單' },
        { id: 'S-1', index: 2, fileId: 'FILEBIGXXX', row: 2, sheet: '待審清單' },
        { id: 'S-1', index: 3, fileId: 'FILETIMEXX', row: 2, sheet: '待審清單' },
      ],
      fakeFetch,
    )
    expect(result.images.size).toBe(0)
    expect(result.skipped).toEqual([
      { sheet: '待審清單', row: 2, id: 'S-1', reason: '第 1 張:圖片讀不到(HTTP 403)' },
      { sheet: '待審清單', row: 2, id: 'S-1', reason: '第 2 張:圖片超過 10 MB' },
      { sheet: '待審清單', row: 2, id: 'S-1', reason: '第 3 張:圖片讀不到(TimeoutError)' },
    ])
    expect(JSON.stringify(result.skipped)).not.toContain(SECRET)
  })
})

import { describe, expect, it } from 'vitest'
import { createOnce } from '../../../server/services/prerender-once'

describe('UNIT-06 prerenderOnce(交接:打包只讀一次)', () => {
  it('打包中:同一個 key 只跑 1 次,三次拿到同一個結果', async () => {
    const once = createOnce(true)
    let calls = 0
    const fn = async () => ({ n: ++calls })
    const [a, b, c] = [await once('k', fn), await once('k', fn), await once('k', fn)]
    expect(calls).toBe(1)
    expect(b).toBe(a)
    expect(c).toBe(a)
  })

  it('打包中:fn 失敗時三次都拿到同一個錯誤', async () => {
    const once = createOnce(true)
    let calls = 0
    const boom = new Error('boom')
    const fn = async () => {
      calls++
      throw boom
    }
    const results = await Promise.allSettled([once('k', fn), once('k', fn), once('k', fn)])
    expect(calls).toBe(1)
    expect(results.map((r) => (r.status === 'rejected' ? r.reason : null))).toEqual([
      boom,
      boom,
      boom,
    ])
  })

  it('非打包中:跑 3 次', async () => {
    const once = createOnce(false)
    let calls = 0
    const fn = async () => ++calls
    await once('k', fn)
    await once('k', fn)
    await once('k', fn)
    expect(calls).toBe(3)
  })
})

import { describe, expect, it } from 'vitest'
import { createShortCache } from '../../../server/services/dev-cache'

// 假時鐘:測試自己推時間,不真的等
function fakeClock(start = 0) {
  let t = start
  return { now: () => t, advance: (ms: number) => (t += ms) }
}

describe('UNIT-01 createShortCache(開發站短暫記住結果)', () => {
  it('30 秒內同一個 key 只跑 1 次,拿到同一個結果', async () => {
    const clock = fakeClock()
    const cache = createShortCache(30_000, clock.now)
    let calls = 0
    const fn = async () => ({ n: ++calls })
    const a = await cache('k', fn)
    clock.advance(29_999)
    const b = await cache('k', fn)
    expect(calls).toBe(1)
    expect(b).toBe(a)
  })

  it('同時打開好幾頁(還在讀):共用同一次讀取', async () => {
    const cache = createShortCache(30_000, fakeClock().now)
    let calls = 0
    const fn = async () => ++calls
    const results = await Promise.all([cache('k', fn), cache('k', fn), cache('k', fn)])
    expect(calls).toBe(1)
    expect(results).toEqual([1, 1, 1])
  })

  it('滿 30 秒後重讀,拿到新結果', async () => {
    const clock = fakeClock()
    const cache = createShortCache(30_000, clock.now)
    let calls = 0
    const fn = async () => ++calls
    expect(await cache('k', fn)).toBe(1)
    clock.advance(30_000)
    expect(await cache('k', fn)).toBe(2)
    expect(calls).toBe(2)
  })

  it('失敗不記住:下一次馬上重讀', async () => {
    const cache = createShortCache(30_000, fakeClock().now)
    let calls = 0
    const fn = async () => {
      calls++
      if (calls === 1) throw new Error('429')
      return 'ok'
    }
    await expect(cache('k', fn)).rejects.toThrow('429')
    expect(await cache('k', fn)).toBe('ok')
    expect(calls).toBe(2)
  })

  it('不同 key 各自記住', async () => {
    const cache = createShortCache(30_000, fakeClock().now)
    let calls = 0
    const fn = async () => ++calls
    await cache('a', fn)
    await cache('b', fn)
    expect(calls).toBe(2)
  })

  it('記住時間是 0(打包、上線):每次都跑', async () => {
    const cache = createShortCache(0, fakeClock().now)
    let calls = 0
    const fn = async () => ++calls
    await cache('k', fn)
    await cache('k', fn)
    await cache('k', fn)
    expect(calls).toBe(3)
  })
})

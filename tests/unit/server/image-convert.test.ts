import fs from 'node:fs'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { convertImage } from '../../../server/services/image-convert'

const sample = (name: string) => fs.readFileSync(`server/sample/images/${name}`)

describe('T-007 UNIT-21 轉檔縮小、拿掉照片資訊(AC-10、AC-12)', () => {
  it('2400×1800 → 1200×900 的 JPEG,沒有照片資訊', async () => {
    const input = sample('SAMPLEIMG1.jpg')
    expect((await sharp(input).metadata()).exif).toBeDefined()

    const result = await convertImage(input)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.width).toBe(1200)
    expect(result.height).toBe(900)
    const meta = await sharp(result.jpeg).metadata()
    expect(meta.format).toBe('jpeg')
    expect(meta.exif).toBeUndefined()
    expect(result.jpeg.indexOf('Exif')).toBe(-1)
  })
})

describe('T-007 UNIT-22 不是圖片(規格:錯誤)', () => {
  it('文字檔、0 位元組', async () => {
    expect(await convertImage(sample('BROKENIMG1.jpg'))).toEqual({ ok: false, reason: 'notImage' })
    expect(await convertImage(Buffer.alloc(0))).toEqual({ ok: false, reason: 'notImage' })
  })
})

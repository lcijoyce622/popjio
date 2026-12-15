import sharp from 'sharp'
import { IMAGE_LIMITS } from '../../shared/constants/form'

// 同一張圖的像素上限:擋掉解壓縮炸彈
const MAX_INPUT_PIXELS = 50_000_000

export type ConvertResult =
  { ok: true; jpeg: Buffer; width: number; height: number } | { ok: false; reason: 'notImage' }

// 依照片方向轉正、長邊最多 1200、轉 JPEG;不呼叫 withMetadata,輸出不帶照片資訊(含拍攝地點)
export async function convertImage(input: Buffer): Promise<ConvertResult> {
  try {
    const { data, info } = await sharp(input, {
      failOn: 'error',
      limitInputPixels: MAX_INPUT_PIXELS,
    })
      .rotate()
      .resize({
        width: IMAGE_LIMITS.maxSide,
        height: IMAGE_LIMITS.maxSide,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: IMAGE_LIMITS.quality, mozjpeg: true })
      .toBuffer({ resolveWithObject: true })
    return { ok: true, jpeg: data, width: info.width, height: info.height }
  } catch {
    return { ok: false, reason: 'notImage' }
  }
}

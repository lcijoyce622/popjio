import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { JWT } from 'google-auth-library'
import { IMAGE_LIMITS } from '../../shared/constants/form'
import { IMAGE_PROBLEMS, SHEET_FETCH_TIMEOUT_MS, SHEET_NAMES } from '../../shared/constants/sheet'
import { selfImagePath } from '../../shared/rules/pending'
import type { ImageRequest, SkippedRow } from '../../shared/types/listing'
import { convertImage } from './image-convert'
import { parseServiceAccountKey } from './sheet-source'

const SCOPE = 'https://www.googleapis.com/auth/drive.readonly'
const SAMPLE_DIR = path.join('server', 'sample', 'images')
const SAFE_FILE_ID = /^[A-Za-z0-9_-]+$/

export interface SelfImage {
  jpeg: Buffer
  width: number
  height: number
}

export interface SelfImagesConfig {
  source: string
  // 服務帳號金鑰:JSON 文字,或 Nuxt 已轉好的物件
  credentialsJson: unknown
}

type Download = { ok: true; bytes: Buffer } | { ok: false; reason: string }

async function readSampleFile(fileId: string): Promise<Download> {
  if (!SAFE_FILE_ID.test(fileId))
    return { ok: false, reason: IMAGE_PROBLEMS.unreachable('檔案不存在') }
  try {
    return {
      ok: true,
      bytes: await readFile(path.join(process.cwd(), SAMPLE_DIR, `${fileId}.jpg`)),
    }
  } catch {
    return { ok: false, reason: IMAGE_PROBLEMS.unreachable('檔案不存在') }
  }
}

async function downloadFromDrive(
  fileId: string,
  token: string,
  fetchImpl: typeof fetch,
): Promise<Download> {
  try {
    const response = await fetchImpl(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
      {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(SHEET_FETCH_TIMEOUT_MS),
      },
    )
    if (response.status !== 200) {
      return { ok: false, reason: IMAGE_PROBLEMS.unreachable(`HTTP ${response.status}`) }
    }
    if (Number(response.headers.get('content-length')) > IMAGE_LIMITS.maxBytes) {
      return { ok: false, reason: IMAGE_PROBLEMS.tooLarge }
    }
    const bytes = Buffer.from(await response.arrayBuffer())
    if (bytes.length > IMAGE_LIMITS.maxBytes) return { ok: false, reason: IMAGE_PROBLEMS.tooLarge }
    return { ok: true, bytes }
  } catch (error) {
    // 訊息只放錯誤名稱,不放內容(避免帶出金鑰)
    return {
      ok: false,
      reason: IMAGE_PROBLEMS.unreachable(error instanceof Error ? error.name : 'Error'),
    }
  }
}

// 一張一張依序下載(數量少,避免被限流)並轉成網頁用的 JPEG;失敗的列進 skipped,不丟例外
export async function loadSelfImages(
  config: SelfImagesConfig,
  requests: readonly ImageRequest[],
  fetchImpl: typeof fetch = fetch,
): Promise<{ images: Map<string, SelfImage>; skipped: SkippedRow[] }> {
  const images = new Map<string, SelfImage>()
  const skipped: SkippedRow[] = []
  const skip = (request: ImageRequest, reason: string) =>
    skipped.push({
      sheet: SHEET_NAMES.pending,
      row: request.row,
      id: request.id,
      reason: `第 ${request.index} 張:${reason}`,
    })

  let token = ''
  if (config.source !== 'sample' && requests.length > 0) {
    const key = parseServiceAccountKey(config.credentialsJson)
    try {
      if (!key) throw new Error('key')
      const jwt = new JWT({ email: key.client_email, key: key.private_key, scopes: [SCOPE] })
      token = (await jwt.getAccessToken()).token ?? ''
    } catch (error) {
      const name = error instanceof Error && error.message !== 'key' ? error.name : 'NoToken'
      for (const request of requests) skip(request, IMAGE_PROBLEMS.unreachable(name))
      return { images, skipped }
    }
  }

  for (const request of requests) {
    const download =
      config.source === 'sample'
        ? await readSampleFile(request.fileId)
        : await downloadFromDrive(request.fileId, token, fetchImpl)
    if (!download.ok) {
      skip(request, download.reason)
      continue
    }
    const converted = await convertImage(download.bytes)
    if (!converted.ok) {
      skip(request, IMAGE_PROBLEMS.notImage)
      continue
    }
    images.set(selfImagePath(request.id, request.index), {
      jpeg: converted.jpeg,
      width: converted.width,
      height: converted.height,
    })
  }
  return { images, skipped }
}

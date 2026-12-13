// Muse CSV 的一列轉成總表的一列;規則見 docs/sheet.md「整理資料的轉換規則」
import { ACTIVE_STATUS } from '../constants/sheet'
import {
  INTERNAL_HEADERS,
  MUSE_HEADERS,
  NO_VALUES,
  NOT_DUPLICATE_VALUES,
  POST_STATES,
  REJECT_REASONS,
} from '../constants/muse'
import {
  makeExcerpt,
  resolveCategories,
  resolveCount,
  resolveDate,
  resolveFee,
  resolveIsOrg,
  resolveRegion,
  resolveType,
  type RejectReason,
} from './muse-fields'
import { parsePermalink } from './permalink'

// 匯入會寫的總表欄位(Threads 帳號、IG 帳號不寫:空白時網站用貼文網址的帳號)
export const IMPORT_HEADERS = [
  '貼文網址',
  '收錄日',
  '類型',
  '細項',
  '類別',
  '縣市',
  '行政區',
  '開頭一小段',
  '費用',
  '機構',
  '狀態',
  INTERNAL_HEADERS.rejectReason,
  INTERNAL_HEADERS.likes,
  INTERNAL_HEADERS.comments,
  INTERNAL_HEADERS.note,
] as const

export type ImportHeader = (typeof IMPORT_HEADERS)[number]

export interface ConvertedRow {
  line: number // CSV 的列號(標題是第 1 列)
  key: string // 貼文 ID(網址 /post/ 後面那段),拿來對應總表;帳號改名也對得到
  cells: Record<ImportHeader, string>
}

export interface SkippedRow {
  line: number
  reason: string
}

export const SKIP_MESSAGES = {
  permalink: '貼文連結不是 Threads 貼文',
  date: '發文日期看不出來',
  flagged: '重複標記有值',
  duplicate: (line: number) => `貼文連結和第 ${line} 列重複`,
  postState: `貼文狀態不是${Object.values(POST_STATES).join('、')}或空白`,
} as const

// CSV 說已刪除的貼文:不轉換,只拿來把總表的上架列改成退回
export interface DeletedMark {
  line: number
  key: string
}

const isNo = (value: string) =>
  (NO_VALUES as readonly string[]).includes(value.trim().toLowerCase())

export function convertMuseRow(
  record: Record<string, string>,
  line: number,
): { ok: true; row: ConvertedRow } | { ok: false; skipped: SkippedRow } {
  const get = (header: string) => (record[header] ?? '').trim()
  const permalink = parsePermalink(get(MUSE_HEADERS.permalink))
  if (!permalink) return { ok: false, skipped: { line, reason: SKIP_MESSAGES.permalink } }
  const flag = get(MUSE_HEADERS.duplicate)
  const notDuplicate = (NOT_DUPLICATE_VALUES as readonly string[]).includes(flag.toLowerCase())
  if (flag && !notDuplicate) return { ok: false, skipped: { line, reason: SKIP_MESSAGES.flagged } }
  const date = resolveDate(get(MUSE_HEADERS.postedAt))
  if (!date) return { ok: false, skipped: { line, reason: SKIP_MESSAGES.date } }

  const content = record[MUSE_HEADERS.content] ?? ''
  const reasons: RejectReason[] = []
  const relevant = get(MUSE_HEADERS.isRelevant)
  if (relevant && isNo(relevant)) reasons.push(REJECT_REASONS.irrelevant)

  const type = resolveType({
    unified: get(MUSE_HEADERS.needUnified),
    raw: get(MUSE_HEADERS.needRaw),
    classFormat: get(MUSE_HEADERS.classFormat),
    spaceType: get(MUSE_HEADERS.spaceType),
    content,
  })
  if (!type.ok) reasons.push(type.reason)

  const rawCategories = get(MUSE_HEADERS.categories)
  const categories = resolveCategories(rawCategories, get(MUSE_HEADERS.domain), content)
  if (!categories.ok) reasons.push(categories.reason)

  const excerpt = makeExcerpt(content)
  if (!excerpt.ok) reasons.push(excerpt.reason)

  const region = resolveRegion(get(MUSE_HEADERS.region))
  const rejected = reasons.length > 0

  return {
    ok: true,
    row: {
      line,
      key: permalink.code,
      cells: {
        貼文網址: permalink.url,
        收錄日: date,
        類型: type.type,
        細項: type.ok ? type.subtype : '',
        類別: categories.ok ? categories.labels.join('、') : rawCategories,
        縣市: region.county,
        行政區: region.district,
        開頭一小段: excerpt.text,
        費用: resolveFee(get(MUSE_HEADERS.fee)),
        機構: resolveIsOrg(get(MUSE_HEADERS.poster)),
        狀態: rejected ? '退回' : ACTIVE_STATUS,
        退回原因: rejected ? reasons[0]! : '',
        按讚數: resolveCount(get(MUSE_HEADERS.likes)),
        留言數: resolveCount(get(MUSE_HEADERS.comments)),
        備註: get(MUSE_HEADERS.batch),
      },
    },
  }
}

// 整份 CSV 轉換;同一則貼文出現多次只留第一次。
// 貼文狀態是已刪除的另外列出(不轉換);沒有內容欄的 CSV 只看已刪除,其他列算「只有檢查結果」
export function convertMuseRecords(
  records: Record<string, string>[],
  options: { hasContent?: boolean } = {},
): {
  rows: ConvertedRow[]
  skipped: SkippedRow[]
  deleted: DeletedMark[]
  checkedOnly: number
} {
  const hasContent = options.hasContent ?? true
  const rows: ConvertedRow[] = []
  const skipped: SkippedRow[] = []
  const deleted: DeletedMark[] = []
  let checkedOnly = 0
  const seen = new Map<string, number>()
  const states = Object.values(POST_STATES) as string[]
  records.forEach((record, index) => {
    const line = index + 2
    const state = (record[MUSE_HEADERS.postState] ?? '').trim()
    if (state && !states.includes(state)) {
      skipped.push({ line, reason: SKIP_MESSAGES.postState })
      return
    }
    let key: string
    let row: ConvertedRow | undefined
    if (state === POST_STATES.deleted || !hasContent) {
      const permalink = parsePermalink(record[MUSE_HEADERS.permalink] ?? '')
      if (!permalink) {
        skipped.push({ line, reason: SKIP_MESSAGES.permalink })
        return
      }
      key = permalink.code
    } else {
      const result = convertMuseRow(record, line)
      if (!result.ok) {
        skipped.push(result.skipped)
        return
      }
      row = result.row
      key = row.key
    }
    const first = seen.get(key)
    if (first !== undefined) {
      skipped.push({ line, reason: SKIP_MESSAGES.duplicate(first) })
      return
    }
    seen.set(key, line)
    if (row) rows.push(row)
    else if (state === POST_STATES.deleted) deleted.push({ line, key })
    else checkedOnly++
  })
  return { rows, skipped, deleted, checkedOnly }
}

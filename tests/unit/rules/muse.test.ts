import { describe, expect, it } from 'vitest'
import {
  findColumnMismatches,
  isPastedCsvColumn,
  joinPastedCsvColumn,
  parseCsv,
  parseCsvChecked,
  tableToRecords,
} from '../../../shared/rules/csv'
import { convertMuseRecords, convertMuseRow } from '../../../shared/rules/muse'
import {
  limitLineBreaks,
  makeExcerpt,
  resolveCategories,
  resolveDate,
  resolveFee,
  resolveRegion,
  resolveType,
} from '../../../shared/rules/muse-fields'

const URL = 'https://www.threads.com/@sample.nail/post/ABC123'
const CONTENT = '新手美甲小班開課囉,一班四人,零基礎可報名。'

function record(overrides: Record<string, string> = {}): Record<string, string> {
  return {
    批次: '第三批',
    貼文連結: URL,
    發文日期: '2026/12/1',
    內容: CONTENT,
    需求類型_統一: '老師招生',
    需求類型_原始: '',
    領域: '美業',
    類別: '美甲',
    地區: '台北市大安區',
    費用: '每堂 1,200 元',
    發文者身分: '個人工作室',
    主要內容是不是這個需求: '是',
    空間類型: '',
    上課形式: '',
    愛心數: '12',
    留言數: '3',
    重複標記: '',
    ...overrides,
  }
}

describe('parseCsv', () => {
  it('處理 BOM、雙引號、格子裡的逗號與換行', () => {
    const text = '﻿批次,內容\r\n1,"第一行\n第二行,有逗號 ""引號"""\n\n2,短\n'
    expect(parseCsv(text)).toEqual([
      ['批次', '內容'],
      ['1', '第一行\n第二行,有逗號 "引號"'],
      ['2', '短'],
    ])
  })

  it('第一列當標題,缺的格子當空字串', () => {
    const { records } = tableToRecords([[' 批次 ', '內容'], ['1']])
    expect(records).toEqual([{ 批次: '1', 內容: '' }])
  })
})

describe('類型與細項', () => {
  const base = { unified: '', raw: '', classFormat: '', spaceType: '', content: '' }
  it('老師招生看上課形式分課程或體驗課', () => {
    expect(resolveType({ ...base, unified: '老師招生' })).toEqual({
      ok: true,
      type: '我想學',
      subtype: '課程',
    })
    expect(resolveType({ ...base, unified: '找學生', classFormat: '體驗課、一對一' })).toEqual({
      ok: true,
      type: '我想學',
      subtype: '體驗課',
    })
  })

  it('徵模特細項留空;想找老師', () => {
    expect(resolveType({ ...base, unified: '徵模特' })).toEqual({
      ok: true,
      type: '徵模特',
      subtype: '',
    })
    expect(resolveType({ ...base, raw: '找老師' })).toEqual({
      ok: true,
      type: '有人想學',
      subtype: '想找老師',
    })
  })

  it('找空間看空間類型,沒有就看內容,都沒有就退回', () => {
    const space = { ...base, unified: '出租空間' }
    expect(resolveType({ ...space, spaceType: '床位出租' })).toMatchObject({ subtype: '桌位分租' })
    expect(resolveType({ ...space, spaceType: '時租' })).toMatchObject({ subtype: '時租' })
    expect(
      resolveType({ ...base, unified: '找合租或求租', spaceType: '找人一起合租' }),
    ).toMatchObject({
      subtype: '合租',
    })
    expect(resolveType({ ...base, unified: '求租' })).toMatchObject({ subtype: '有人求租' })
    expect(resolveType({ ...space, content: '工作室整間頂讓' })).toMatchObject({ subtype: '整間' })
    expect(resolveType({ ...space, content: '歡迎來看看' })).toEqual({
      ok: false,
      type: '找空間',
      reason: '缺空間類型',
    })
  })

  it('徵人、其他照實填並退回', () => {
    expect(resolveType({ ...base, unified: '徵人' })).toEqual({
      ok: false,
      type: '徵人',
      reason: 'v1 不收徵人',
    })
    expect(resolveType({ ...base, unified: '其他' })).toEqual({
      ok: false,
      type: '其他',
      reason: 'v1 不收其他',
    })
  })
})

describe('類別', () => {
  it('細分寫法、美髮新秘、超過 3 個', () => {
    expect(resolveCategories('按摩美體-頭療、按摩美體-其他', '', '')).toEqual({
      ok: true,
      labels: ['按摩美體'],
    })
    expect(resolveCategories('美髮', '', '新秘妝髮跟妝')).toEqual({
      ok: true,
      labels: ['彩妝新秘'],
    })
    expect(resolveCategories('美甲,美睫,霧眉紋繡,熱蠟除毛', '', '')).toEqual({
      ok: true,
      labels: ['美甲', '美睫', '霧眉紋繡'],
    })
  })

  it('其他美髮、運動身心退回', () => {
    expect(resolveCategories('美髮', '', '剪髮燙髮')).toEqual({
      ok: false,
      reason: 'v1 不收此類別',
    })
    expect(resolveCategories('運動身心-瑜伽', '', '')).toEqual({
      ok: false,
      reason: 'v1 不收此類別',
    })
  })

  it('類別寫其他:照內容歸類,判斷不了退回', () => {
    expect(resolveCategories('其他', '', '教你接睫毛')).toEqual({ ok: true, labels: ['美睫'] })
    expect(resolveCategories('其他', '', '歡迎詢問')).toEqual({ ok: false, reason: '類別無法判斷' })
  })
})

describe('縣市與行政區', () => {
  it('拆縣市與行政區,台換成臺', () => {
    expect(resolveRegion('台北市大安區')).toEqual({ county: '臺北市', district: '大安區' })
    expect(resolveRegion('高雄市 左營區')).toEqual({ county: '高雄市', district: '左營區' })
  })

  it('縣轄市填所屬的縣', () => {
    expect(resolveRegion('彰化市')).toEqual({ county: '彰化縣', district: '彰化市' })
  })

  it('線上、看不出來填未提;行政區超過 10 字留空', () => {
    expect(resolveRegion('線上')).toEqual({ county: '未提', district: '' })
    expect(resolveRegion('北部')).toEqual({ county: '未提', district: '' })
    expect(resolveRegion('臺中市西屯區近逢甲夜市旁邊巷子')).toEqual({
      county: '臺中市',
      district: '',
    })
  })
})

describe('開頭一小段', () => {
  it('換行超過 2 次,後面的換行改成空格', () => {
    expect(limitLineBreaks('a\nb\nc\nd\ne')).toBe('a\nb\nc d e')
  })

  it('200 字以內不動;超過就斷在最近的句號或逗號', () => {
    expect(makeExcerpt(CONTENT)).toEqual({ ok: true, text: CONTENT })
    const long = `${'一'.repeat(100)}。${'二'.repeat(60)},${'三'.repeat(80)}`
    expect(makeExcerpt(long)).toEqual({ ok: true, text: `${'一'.repeat(100)}。${'二'.repeat(60)}` })
  })

  it('含聯絡方式再往前斷;斷完不到 10 字退回', () => {
    expect(makeExcerpt('新手美甲小班開課囉,一班四人。報名請打 0912-345-678')).toEqual({
      ok: true,
      text: '新手美甲小班開課囉,一班四人。',
    })
    expect(makeExcerpt('報名請加賴:abc,新手美甲小班')).toMatchObject({
      ok: false,
      reason: '說明含聯絡方式',
    })
  })
})

describe('其他欄位', () => {
  it('費用超過 30 字或看不出來留空', () => {
    expect(resolveFee('每堂 1,200 元')).toBe('每堂 1,200 元')
    expect(resolveFee('未提')).toBe('')
    expect(resolveFee('摘要看不出來')).toBe('')
    expect(resolveFee('課程費 摘要看不出來;政府補助最高 30,000')).toBe('')
    expect(resolveFee('抓不到')).toBe('')
    expect(resolveFee('一'.repeat(31))).toBe('')
  })

  it('日期轉成 YYYY-MM-DD', () => {
    expect(resolveDate('2026/1/5 12:30')).toBe('2026-01-05')
    expect(resolveDate('2026年12月1日')).toBe('2026-12-01')
    expect(resolveDate('昨天')).toBeNull()
  })
})

describe('convertMuseRow', () => {
  it('整列轉成總表欄位', () => {
    const result = convertMuseRow(record({ 發文者身分: '美甲補習班' }), 2)
    expect(result).toEqual({
      ok: true,
      row: {
        line: 2,
        key: 'ABC123',
        cells: {
          貼文網址: URL,
          收錄日: '2026-12-01',
          類型: '我想學',
          細項: '課程',
          類別: '美甲',
          縣市: '臺北市',
          行政區: '大安區',
          開頭一小段: CONTENT,
          費用: '每堂 1,200 元',
          機構: '是',
          狀態: '上架',
          退回原因: '',
          按讚數: '12',
          留言數: '3',
          備註: '第三批',
        },
      },
    })
  })

  it('不是這個需求退回', () => {
    const result = convertMuseRow(record({ 主要內容是不是這個需求: '否' }), 2)
    expect(result.ok && result.row.cells).toMatchObject({
      狀態: '退回',
      退回原因: '內容不是這個需求',
    })
  })

  it('網址不對、有重複標記、日期看不出來就跳過', () => {
    expect(convertMuseRow(record({ 貼文連結: 'https://example.com' }), 2)).toMatchObject({
      ok: false,
    })
    expect(convertMuseRow(record({ 重複標記: '重複' }), 3)).toMatchObject({ ok: false })
    expect(convertMuseRow(record({ 重複標記: '無' }), 3)).toMatchObject({ ok: true })
    expect(convertMuseRow(record({ 發文日期: '' }), 4)).toMatchObject({ ok: false })
  })

  it('CSV 裡同一則貼文只留第一次', () => {
    const { rows, skipped } = convertMuseRecords([record(), record({ 貼文連結: `${URL}?xmt=1` })])
    expect(rows).toHaveLength(1)
    expect(skipped).toEqual([{ line: 3, reason: '貼文連結和第 2 列重複' }])
  })

  it('貼文狀態已刪除另外列出,不轉換;寫法不對就跳過', () => {
    const { rows, skipped, deleted, checkedOnly } = convertMuseRecords([
      record({ 貼文狀態: '已刪除', 內容: '', 發文日期: '' }),
      record({ 貼文連結: 'https://www.threads.com/@a.b/post/NEW1', 貼文狀態: '存在' }),
      record({ 貼文連結: 'https://www.threads.com/@a.b/post/NEW2', 貼文狀態: '無法確認' }),
      record({ 貼文連結: 'https://www.threads.com/@a.b/post/NEW3', 貼文狀態: '刪了' }),
      record({ 貼文連結: 'https://www.threads.net/@renamed/post/ABC123' }),
    ])
    expect(deleted).toEqual([{ line: 2, key: 'ABC123' }])
    expect(rows.map((r) => r.key)).toEqual(['NEW1', 'NEW2'])
    expect(skipped).toEqual([
      { line: 5, reason: '貼文狀態不是存在、已刪除、無法確認或空白' },
      { line: 6, reason: '貼文連結和第 2 列重複' },
    ])
    expect(checkedOnly).toBe(0)
  })

  it('沒有內容欄的 CSV 只看已刪除', () => {
    const only = (link: string, state: string) => ({ 貼文連結: link, 貼文狀態: state })
    const result = convertMuseRecords(
      [only(URL, '已刪除'), only('https://www.threads.com/@a.b/post/X1', '存在'), only('x', '')],
      { hasContent: false },
    )
    expect(result).toEqual({
      rows: [],
      deleted: [{ line: 2, key: 'ABC123' }],
      checkedOnly: 1,
      skipped: [{ line: 4, reason: '貼文連結不是 Threads 貼文' }],
    })
  })
})

describe('貼在 A 欄的 CSV', () => {
  const header = '批次,貼文連結,內容'
  const pasted = [
    [header],
    ['1,https://www.threads.com/@a/post/X,"第一段,有逗號'],
    [],
    ['第二段"'],
    ['2,https://www.threads.com/@a/post/Y,短'],
  ]

  it('只有 A 欄且 A1 是標題才認得;多欄格式不受影響', () => {
    expect(isPastedCsvColumn(pasted, '貼文連結')).toBe(true)
    expect(
      isPastedCsvColumn(
        [
          ['批次', '貼文連結'],
          ['1', 'x'],
        ],
        '貼文連結',
      ),
    ).toBe(false)
    expect(isPastedCsvColumn([[header], ['a', 'b']], '貼文連結')).toBe(false)
    expect(isPastedCsvColumn([['隨便一行,沒有標題']], '貼文連結')).toBe(false)
  })

  it('A 欄接回 CSV,空白列當空字串,引號內的換行與逗號保留', () => {
    const parsed = parseCsvChecked(joinPastedCsvColumn(pasted))
    expect(parsed.unclosedQuote).toBe(false)
    expect(parsed.rows).toEqual([
      ['批次', '貼文連結', '內容'],
      ['1', 'https://www.threads.com/@a/post/X', '第一段,有逗號\n\n第二段'],
      ['2', 'https://www.threads.com/@a/post/Y', '短'],
    ])
    expect(findColumnMismatches(parsed.rows)).toEqual([])
  })

  it('引號沒關上、格數不同會被找出來', () => {
    expect(parseCsvChecked('a,b\n1,"沒關').unclosedQuote).toBe(true)
    expect(findColumnMismatches([['a', 'b'], ['1'], ['1', '2']])).toEqual([{ index: 2, cells: 1 }])
  })
})

import { describe, expect, it } from 'vitest'
import { checkExcerpt, checkSelfExcerpt } from '../../../shared/rules/text'

describe('ERR-02 開頭一小段的各種違規寫法', () => {
  it('含網址、電話、LINE、信箱、角括號回 excerptForbidden', () => {
    const forbidden = [
      '詳情請看 www.abc.com 喔',
      '詳情請看 abc.com.tw 喔',
      '報名請打 0912-345-678',
      '報名請打 0912345678',
      '報名請打 02-2345-6789',
      '加賴 abc123 報名請洽',
      'LINE ID: abc 報名請洽',
      '報名請寄信 a@b.co 謝謝',
      '<script>alert</script>',
    ]
    for (const text of forbidden) {
      expect(checkExcerpt(text), text).toBe('excerptForbidden')
    }
  })

  it('字數不在 10 到 200 回 excerptLength(2026-12-14 使用者決定放寬到 200)', () => {
    expect(checkExcerpt('九個字的說明啊啊啊')).toBe('excerptLength')
    expect(checkExcerpt('美'.repeat(200))).toBeNull()
    expect(checkExcerpt('美'.repeat(201))).toBe('excerptLength')
  })

  it('換行超過 2 次回 excerptLineBreaks', () => {
    expect(checkExcerpt('第一行\n第二行\n第三行\n第四行說明')).toBe('excerptLineBreaks')
  })

  it('含數字但不是電話回 null', () => {
    expect(checkExcerpt('新手美甲小班,一班 4 人,週六 10:00 上課')).toBeNull()
  })
})

describe('T-007 UNIT-26 自助刊登說明 500 字、不限換行(規格:輸入)', () => {
  it('checkSelfExcerpt', () => {
    expect(checkSelfExcerpt('美'.repeat(500))).toBeNull()
    expect(checkSelfExcerpt('美'.repeat(501))).toBe('selfExcerptLength')
    expect(checkSelfExcerpt('美'.repeat(9))).toBe('selfExcerptLength')
    expect(checkSelfExcerpt('第一行\n第二行\n第三行\n第四行\n第五行還有字')).toBeNull()
    expect(checkSelfExcerpt('歡迎來問 0912-345-678 平日')).toBe('excerptForbidden')
  })

  it('整理貼文的 checkExcerpt 不變', () => {
    expect(checkExcerpt('美'.repeat(201))).toBe('excerptLength')
    expect(checkExcerpt('第一行\n第二行\n第三行\n第四行說明')).toBe('excerptLineBreaks')
  })
})

import { describe, expect, it } from 'vitest'
import {
  accountLinks,
  contactButtons,
  contactLinks,
  isListingPath,
  listingPath,
  reportFormLink,
  reportLink,
} from '../../../shared/rules/links'

describe('UNIT-01 listingPath(AC-13)', () => {
  it('編號接在 /p/ 後面,特殊字元編碼', () => {
    expect(listingPath('DgxiH8tk6c8')).toBe('/p/DgxiH8tk6c8')
    expect(listingPath('S-20261211-153045')).toBe('/p/S-20261211-153045')
    expect(listingPath('a/b')).toBe('/p/a%2Fb')
  })
})

describe('UNIT-02 contactLinks 三種格式與缺項(AC-8、AC-11)', () => {
  it('三項都有', () => {
    expect(
      contactLinks({
        permalink: 'https://www.threads.com/@sample.nail/post/SAMPLE01',
        threads: 'sample.nail',
        ig: 'sample.nail.ig',
      }),
    ).toEqual({
      post: 'https://www.threads.com/@sample.nail/post/SAMPLE01',
      threads: 'https://www.threads.com/@sample.nail',
      ig: 'https://www.instagram.com/sample.nail.ig/',
    })
  })

  it('只有 IG,post、threads 是 null', () => {
    expect(contactLinks({ permalink: null, threads: null, ig: 'only.ig' })).toEqual({
      post: null,
      threads: null,
      ig: 'https://www.instagram.com/only.ig/',
    })
  })

  it('不合格的那項是 null', () => {
    expect(contactLinks({ permalink: null, threads: null, ig: 'Bad Name' })).toEqual({
      post: null,
      threads: null,
      ig: null,
    })
    expect(contactLinks({ permalink: null, threads: '.dot', ig: null })).toEqual({
      post: null,
      threads: null,
      ig: null,
    })
    expect(contactLinks({ permalink: 'javascript:alert(1)', threads: null, ig: null })).toEqual({
      post: null,
      threads: null,
      ig: null,
    })
  })

  it('reportLink 只收 https', () => {
    expect(reportLink('')).toBeNull()
    expect(reportLink('http://forms.gle/x')).toBeNull()
    expect(reportLink(' https://forms.gle/x ')).toBe('https://forms.gle/x')
  })
})

describe('isListingPath 與 listingPath 共用前綴', () => {
  it('/p/ 開頭算詳情頁', () => {
    expect(isListingPath(listingPath('abc'))).toBe(true)
    expect(isListingPath('/p/')).toBe(true)
    expect(isListingPath('/course')).toBe(false)
  })
})

describe('contactButtons 主按鈕規則(T-007 2026-12-15 改:帳號改在卡片底部,按鈕只剩原貼文)', () => {
  const post = 'https://www.threads.com/@a/post/X1'
  const threads = 'https://www.threads.com/@a'
  const ig = 'https://www.instagram.com/a/'

  it('有原貼文:只有「看原貼文」', () => {
    expect(contactButtons({ post, threads, ig })).toEqual({ main: { href: post, kind: 'post' } })
  })

  it('沒有原貼文:沒有按鈕(Threads、IG 都只在卡片底部)', () => {
    expect(contactButtons({ post: null, threads, ig })).toEqual({ main: null })
    expect(contactButtons({ post: null, threads: null, ig })).toEqual({ main: null })
    expect(contactButtons({ post: null, threads: null, ig: null })).toEqual({ main: null })
  })
})

describe('accountLinks 卡片底部的帳號(T-007 2026-12-15)', () => {
  it('Threads 在前、IG 在後,帳號去掉 @、轉小寫', () => {
    expect(accountLinks({ threads: '@Sample.Model', ig: 'sample.model.ig' })).toEqual([
      { kind: 'threads', name: 'sample.model', href: 'https://www.threads.com/@sample.model' },
      { kind: 'ig', name: 'sample.model.ig', href: 'https://www.instagram.com/sample.model.ig/' },
    ])
  })

  it('只有一個就只給一個;格式不對的不給', () => {
    expect(accountLinks({ threads: null, ig: 'only.ig' })).toEqual([
      { kind: 'ig', name: 'only.ig', href: 'https://www.instagram.com/only.ig/' },
    ])
    expect(accountLinks({ threads: 'a b', ig: null })).toEqual([])
  })
})

describe('T-017 UNIT-01 三種申請類型的預填網址(AC-2、需求 5)', () => {
  const BASE = 'https://docs.google.com/forms/d/e/X/viewform'
  const LISTING = 'https://popjio.lcijoyce622.workers.dev/p/ABC'
  const cases = [
    ['report', '檢舉不當內容或疑似詐騙'],
    ['takedown', '下架我的貼文'],
    ['edit', '修改我的貼文'],
  ] as const
  for (const [kind, label] of cases) {
    it(kind, () => {
      const url = new URL(reportFormLink(BASE, LISTING, kind)!)
      expect(url.pathname).toBe('/forms/d/e/X/viewform')
      expect(url.searchParams.get('usp')).toBe('pp_url')
      expect(url.searchParams.get('entry.912360268')).toBe(label)
      expect(url.searchParams.get('entry.1338877597')).toBe(LISTING)
    })
  }
})

describe('T-017 UNIT-02 表單網址沒設定或不是 https → null(規格:錯誤)', () => {
  it('空字串、http', () => {
    expect(reportFormLink('', 'https://popjio.com/p/ABC', 'report')).toBeNull()
    expect(reportFormLink('http://forms.gle/x', 'https://popjio.com/p/ABC', 'report')).toBeNull()
  })
})

describe('T-017 UNIT-03 原網址已帶參數時保留', () => {
  it('?hl=zh-TW 還在,三個預填參數也在', () => {
    const url = new URL(
      reportFormLink(
        'https://docs.google.com/forms/d/e/X/viewform?hl=zh-TW',
        'https://popjio.com/p/ABC',
        'edit',
      )!,
    )
    expect(url.searchParams.get('hl')).toBe('zh-TW')
    expect(url.searchParams.get('usp')).toBe('pp_url')
    expect(url.searchParams.get('entry.912360268')).toBe('修改我的貼文')
    expect(url.searchParams.get('entry.1338877597')).toBe('https://popjio.com/p/ABC')
  })
})

import { describe, expect, it } from 'vitest'
import {
  contactButtons,
  contactLinks,
  isListingPath,
  listingPath,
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

describe('contactButtons 主按鈕規則', () => {
  const post = 'https://www.threads.com/@a/post/X1'
  const threads = 'https://www.threads.com/@a'
  const ig = 'https://www.instagram.com/a/'

  it('有原貼文:主按鈕是原貼文,Threads 與 IG 另外給', () => {
    expect(contactButtons({ post, threads, ig })).toEqual({
      main: { href: post, kind: 'post' },
      threads,
      ig,
    })
  })

  it('沒有原貼文、有 Threads:主按鈕改去 Threads,threads 不重複給', () => {
    expect(contactButtons({ post: null, threads, ig })).toEqual({
      main: { href: threads, kind: 'threads' },
      threads: null,
      ig,
    })
  })

  it('只有 IG:沒有主按鈕', () => {
    expect(contactButtons({ post: null, threads: null, ig })).toEqual({
      main: null,
      threads: null,
      ig,
    })
  })

  it('都沒有:全是 null', () => {
    expect(contactButtons({ post: null, threads: null, ig: null })).toEqual({
      main: null,
      threads: null,
      ig: null,
    })
  })
})

import { describe, expect, it } from 'vitest'
import { parsePermalink } from '../../../shared/rules/permalink'

describe('UNIT-08 貼文網址', () => {
  it('Threads 貼文回帳號、代碼、乾淨網址;其他回 null', () => {
    expect(parsePermalink('https://www.threads.com/@nail.lab/post/DAbc_12-x')).toEqual({
      account: 'nail.lab',
      code: 'DAbc_12-x',
      url: 'https://www.threads.com/@nail.lab/post/DAbc_12-x',
    })
    expect(parsePermalink('https://www.threads.net/@nail.lab/post/DAbc?xmt=AQ')).toEqual({
      account: 'nail.lab',
      code: 'DAbc',
      url: 'https://www.threads.com/@nail.lab/post/DAbc',
    })
    expect(parsePermalink('https://www.instagram.com/p/DAbc')).toBeNull()
    expect(parsePermalink('http://www.threads.com/@nail.lab/post/DAbc')).toBeNull()
    expect(parsePermalink('https://www.threads.com/@abc!!/post/DAbc')).toBeNull()
  })
})

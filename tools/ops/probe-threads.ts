// 暫時的探測腳本:看 Threads 對存在/不存在的貼文各回什麼。只印列號與訊號,不印網址與內容。
import { JWT } from 'google-auth-library'
import { parsePermalink } from '../../shared/rules/permalink'

const UAS: Record<string, string> = {
  chrome:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  bot: 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
  plain: 'popjio-link-check/1.0',
}

async function readSheet(): Promise<string[][]> {
  const key = JSON.parse(process.env.GOOGLE_SA_JSON ?? '{}') as { client_email: string; private_key: string }
  const jwt = new JWT({
    email: key.client_email,
    key: key.private_key,
    scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
  })
  const { token } = await jwt.getAccessToken()
  const range = encodeURIComponent("'總表'")
  const r = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${process.env.SHEET_ID}/values/${range}`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  return ((await r.json()) as { values: string[][] }).values
}

function signals(html: string, account: string, code: string) {
  const title = /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ?? ''
  const ogDesc = /<meta[^>]+property="og:description"[^>]*>/i.exec(html)?.[0] ?? ''
  const ogTitle = /<meta[^>]+property="og:title"[^>]*content="([^"]*)"/i.exec(html)?.[1] ?? ''
  const ogUrl = /<meta[^>]+property="og:url"[^>]*content="([^"]*)"/i.exec(html)?.[1] ?? ''
  return {
    len: html.length,
    titleHasAcct: title.toLowerCase().includes(account),
    titleGeneric: title.trim(),
    ogTitleHasAcct: ogTitle.toLowerCase().includes(account),
    ogDescLen: ogDesc.length,
    ogUrlHasCode: ogUrl.includes(code),
    codeCount: html.split(code).length - 1,
    login: /\/login/.test(html) && /Log in|登入/.test(html),
    notAvail: /not available|isn't available|page isn.t available|找不到|無法使用/i.test(html),
  }
}

async function probe(label: string, url: string, account: string, code: string, ua: string) {
  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': UAS[ua]!, 'Accept-Language': 'zh-TW,zh;q=0.9,en;q=0.8', Accept: 'text/html' },
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
    })
    const html = await r.text()
    const finalPath = new URL(r.url).pathname
    const s = signals(html, account, code)
    const fp = finalPath.includes(code) ? 'same' : finalPath.replace(account, '<acct>')
    // 已知存在的列不印標題(可能帶內容)
    if (!label.startsWith('fake')) s.titleGeneric = s.titleHasAcct ? '(has acct)' : s.titleGeneric.slice(0, 40)
    console.log(JSON.stringify({ label, ua, status: r.status, finalPath: fp, ...s }))
  } catch (e) {
    console.log(JSON.stringify({ label, ua, error: (e as Error).message }))
  }
}

const table = await readSheet()
const header = table[0]!.map((h) => h.trim())
const iUrl = header.indexOf('貼文網址')
const iStatus = header.indexOf('狀態')
const live = table
  .map((r, i) => ({ row: i + 1, url: r[iUrl] ?? '', status: (r[iStatus] ?? '').trim() }))
  .filter((r) => r.row > 1 && r.status === '上架')
const sample = [...live.slice(0, 6), ...live.slice(-4)]
const first = parsePermalink(sample[0]!.url)!

for (const ua of Object.keys(UAS)) {
  for (const s of sample) {
    const p = parsePermalink(s.url)
    if (p) await probe(`row${s.row}`, p.url, p.account, p.code, ua)
  }
  // 對照組:同帳號不存在的代碼、不存在的帳號
  const fakeCode = first.code.slice(0, -3) + 'zZq'
  await probe('fake-code', `https://www.threads.com/@${first.account}/post/${fakeCode}`, first.account, fakeCode, ua)
  await probe('fake-code2', `https://www.threads.com/@${first.account}/post/DAAAAAAAAAA`, first.account, 'DAAAAAAAAAA', ua)
  await probe('fake-acct', `https://www.threads.com/@zz_no_such_user_9q/post/${first.code}`, 'zz_no_such_user_9q', first.code, ua)
}

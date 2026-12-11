import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const PUBLIC_DIR = '.output/public'
const HEADERS_FILE = path.join(PUBLIC_DIR, '_headers')
const PLACEHOLDER = '__INLINE_SCRIPT_HASHES__'

function fail(reason) {
  console.error(`csp-hash 失敗:${reason}`)
  process.exit(1)
}

function listHtml(dir) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...listHtml(full))
    else if (entry.name.endsWith('.html')) out.push(full)
  }
  return out
}

function isExecutableInline(attrs) {
  if (/\bsrc\s*=/i.test(attrs)) return false
  const type = attrs.match(/\btype\s*=\s*["']?([^"'\s>]+)/i)
  if (!type) return true
  return ['module', 'text/javascript', 'importmap'].includes(type[1])
}

if (!fs.existsSync(HEADERS_FILE)) fail(`找不到 ${HEADERS_FILE}`)
const headers = fs.readFileSync(HEADERS_FILE, 'utf8')
if (!headers.includes(PLACEHOLDER)) fail(`${HEADERS_FILE} 裡找不到佔位字 ${PLACEHOLDER}`)

const hashes = new Set()
for (const file of listHtml(PUBLIC_DIR)) {
  const html = fs.readFileSync(file, 'utf8')
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (!isExecutableInline(match[1])) continue
    const digest = crypto.createHash('sha256').update(match[2], 'utf8').digest('base64')
    hashes.add(`'sha256-${digest}'`)
  }
}

if (hashes.size === 0) fail('沒有找到任何內嵌程式,一個雜湊值都沒有')

const list = [...hashes].sort()
fs.writeFileSync(HEADERS_FILE, headers.replaceAll(PLACEHOLDER, list.join(' ')))
console.log(`已寫入 ${list.length} 個雜湊值`)

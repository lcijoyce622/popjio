import fs from 'node:fs'
import { describe, expect, it } from 'vitest'

// 部署設定:網域只寫在正式站那份,預覽站不會去搶 popjio.com(T-006 AC-7)
function readJsonc(file: string): Record<string, unknown> {
  const text = fs
    .readFileSync(file, 'utf8')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/,(\s*[}\]])/g, '$1')
  return JSON.parse(text) as Record<string, unknown>
}

describe('UNIT-03 部署設定:網域只在正式站', () => {
  it('wrangler.jsonc', () => {
    const config = readJsonc('wrangler.jsonc')
    expect(config.routes).toBeUndefined()
    const prod = (config.env as Record<string, Record<string, unknown>> | undefined)?.production
    expect(prod?.name).toBe('popjio')
    expect(prod?.routes).toEqual([{ pattern: 'popjio.com', custom_domain: true }])
  })

  it('deploy.yml 正式站用 production、預覽站用 popjio-dev', () => {
    const yml = fs.readFileSync('.github/workflows/deploy.yml', 'utf8')
    expect(yml).toContain('--env production')
    expect(yml).toContain('--name popjio-dev')
  })

  it('deploy.yml 不另外寫正式網址(換網址只改 nuxt.config.ts 一處,AC-6)', () => {
    const yml = fs.readFileSync('.github/workflows/deploy.yml', 'utf8')
    expect(yml).not.toContain('https://popjio.com')
  })
})

describe('T-007 UNIT-25 部署設定帶表單網址(AC-1 入口)', () => {
  it('打包步驟帶 Actions 變數,整份不寫死表單網址', () => {
    const yml = fs.readFileSync('.github/workflows/deploy.yml', 'utf8')
    expect(yml).toContain('NUXT_PUBLIC_FORM_URL_POST: ${{ vars.FORM_URL_POST }}')
    expect(yml).not.toContain('docs.google.com')
    expect(yml).not.toContain('forms.gle')
  })
})

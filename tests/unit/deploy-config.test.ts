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

describe('T-016 UNIT-22 沒有每天自動更新、手動按照常可以(AC-11)', () => {
  it('deploy.yml 沒有 schedule、cron,有 workflow_dispatch', () => {
    const yml = fs.readFileSync('.github/workflows/deploy.yml', 'utf8')
    expect(yml).not.toContain('schedule:')
    expect(yml).not.toContain('cron:')
    expect(yml).toContain('workflow_dispatch:')
  })
})

describe('T-016 UNIT-23 寫回只在正式站、部署之後(AC-10)', () => {
  it('寫回那步在正式站部署之後,且只在 main', () => {
    const yml = fs.readFileSync('.github/workflows/deploy.yml', 'utf8')
    expect(yml).toContain('review-writeback.ts')
    const deployAt = yml.indexOf('部署到 Cloudflare(正式站)')
    const writebackAt = yml.indexOf('review-writeback.ts')
    expect(deployAt).toBeGreaterThan(-1)
    expect(writebackAt).toBeGreaterThan(deployAt)
    const before = yml.slice(0, writebackAt).split('\n').slice(-4, -1).join('\n')
    expect(before).toContain("if: github.ref_name == 'main'")
  })
})

describe('T-017 UNIT-04 部署設定把 FORM_URL_REPORT 接進打包(AC-5)', () => {
  it('打包步驟帶下架與檢舉表單網址變數', () => {
    const yml = fs.readFileSync('.github/workflows/deploy.yml', 'utf8')
    expect(yml).toContain('NUXT_PUBLIC_FORM_URL_REPORT: ${{ vars.FORM_URL_REPORT }}')
  })
})

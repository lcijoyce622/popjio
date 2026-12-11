# tests/

- `unit/`:Vitest 單元測試(`npm run test:unit`)。`layout.test.ts` 測斷點常數,`listing.test.ts` 測入口類型、細項、類別、縣市常數與總表欄位對照。
  - `rules/`:`date`、`account`、`text`、`permalink`、`sheet`、`parse`、`publish`、`summary` 各一個測試檔。
  - `server/sheet-source.test.ts`:範例資料日期換算、讀不到試算表的錯誤。
- `e2e/`:Playwright(`npm run test:e2e`),只跑 Chromium,對 `npm run generate` 後用 `wrangler dev` 起的站測試(會套用 `_headers`)。
  - `shell.spec.ts`:頁首頁尾連結、三種寬度、主色與標題字型。
  - `headers.spec.ts`:CSP 標頭、注入程式被擋、嚴格 CSP 下頁面正常。
  - `font.spec.ts`:粉圓體只載入用到的切片。
  - `listings.spec.ts`:`/data/listings.json` 的內容與沒有內部欄位。

## 改的時候要注意

- e2e 打包一律用範例資料(`playwright.config.ts` 的 `webServer.env` 帶 `NUXT_LISTINGS_SOURCE=sample`)。
- e2e 會先打包再起站,第一次較慢;已有站在跑時會沿用,改了程式要先關掉。
- 字型切片總數靠數 `.output/public` 的檔,打包前不會有。

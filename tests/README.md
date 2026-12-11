# tests/

- `unit/`:Vitest 單元測試(`npm run test:unit`)。`layout.test.ts` 測斷點常數,`listing.test.ts` 測入口類型常數。
- `e2e/`:Playwright(`npm run test:e2e`),只跑 Chromium,對 `npm run generate` 後用 `wrangler dev` 起的站測試(會套用 `_headers`)。
  - `shell.spec.ts`:頁首頁尾連結、三種寬度、主色與標題字型。
  - `headers.spec.ts`:CSP 標頭、注入程式被擋、嚴格 CSP 下頁面正常。
  - `font.spec.ts`:粉圓體只載入用到的切片。

## 改的時候要注意

- e2e 會先打包再起站,第一次較慢;已有站在跑時會沿用,改了程式要先關掉。
- 字型切片總數靠數 `.output/public` 的檔,打包前不會有。

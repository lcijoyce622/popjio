# tests/

- `unit/`:Vitest 單元測試(`npm run test:unit`)。`layout.test.ts` 測斷點常數,`rules/` 下每個檔對應一份規則函式的測試(含 `labels.test.ts` 代碼查名稱)。`listing.test.ts` 測入口類型、細項、類別、縣市常數與總表欄位對照。
  - `rules/`:`date`、`account`、`text`、`permalink`、`sheet`、`parse`、`publish`、`summary`、`filter`、`listing-card`、`listings-view` 各一個測試檔。
  - `server/sheet-source.test.ts`:範例資料日期換算、讀不到試算表的錯誤。
- `e2e/`:Playwright(`npm run test:e2e`),只跑 Chromium,對 `npm run generate` 後用 `wrangler dev` 起的站測試(會套用 `_headers`)。
  - `shell.spec.ts`:頁首頁尾連結、三種寬度、主色與標題字型、手機按鈕可點範圍至少 44px。
  - `headers.spec.ts`:CSP 標頭、注入程式被擋、嚴格 CSP 下頁面正常。
  - `font.spec.ts`:粉圓體只載入用到的切片。
  - `listings.spec.ts`:`/data/listings.json` 的內容與沒有內部欄位。
  - `home.spec.ts`:首頁四個入口與區塊、本週新收錄(四種各最新一則)、泡泡滑過回饋、依類別逛、關掉 JavaScript 仍有卡片、三種寬度排法、每頁只帶需要的資料、首頁資料下載失敗(ERR-07)。
  - `list.spec.ts`:列表頁篩類別與縣市、網址直接開、換入口保留條件、找空間細項、關鍵字、沒結果、分批載入、返回位置、只看本週新增、鍵盤操作、網址參數亂填、卡片欄位順序、往下滑的目前條件列、卡片鍵盤焦點框。

## 改的時候要注意

- e2e 打包一律用範例資料(`playwright.config.ts` 的 `webServer.env` 帶 `NUXT_LISTINGS_SOURCE=sample`)。
- e2e 會先打包再起站,第一次較慢;已有站在跑時會沿用,改了程式要先關掉。
- 字型切片總數靠數 `.output/public` 的檔,打包前不會有。

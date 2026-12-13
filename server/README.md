# server/

打包時在 Nitro 執行的程式(`docs/architecture.md`)。只能引用 `shared/`,不能引用 `app/`、`tools/`。

## 分層

- `routes/`:路由,只負責接參數、呼叫服務、回傳。
- `services/`:讀試算表、寫執行摘要等碰到外部的事。
- 判斷與檢查的純函式在 `shared/rules/`,不在這裡寫。

## 檔案

- `services/sheet-source.ts`:`readSheet(config)`。`source` 為 `sample` 讀 `sample/sheet.json`,其他讀 Google 試算表(唯讀服務帳號,逾時 20 秒);失敗回 `SHEET_UNREACHABLE`,訊息不含金鑰內容。
- `services/build-summary.ts`:`writeBuildSummary(text, summaryPath)`,印到打包輸出;`summaryPath`(由 `runtimeConfig.buildSummaryPath` 帶入 `GITHUB_STEP_SUMMARY`)有值時追加寫進去。
- `services/prerender-once.ts`:`prerenderOnce(key, fn)`,打包期間同一個 key 只跑一次、重複使用結果(失敗也重用);開發模式交給 `devCache`。
- `services/dev-cache.ts`:`devCache(key, fn)`,開發站同一個 key 在 30 秒(`DEV_SHEET_CACHE_MS`)內重用結果,還在讀的那次也共用;失敗不記住。打包和上線每次都跑。`createShortCache(ttlMs, now)` 可以換時鐘(測試用)。
- `routes/sitemap.xml.ts`、`routes/robots.txt.ts`:打包時產生固定的 `sitemap.xml`(只列首頁、四個入口、兩個說明頁)與 `robots.txt`,網址來自設定 `siteUrl`。
- `routes/data/listings.json.ts`:`/data/listings.json`,打包時預先產生。讀試算表包在 `prerenderOnce`(打包期間只讀一次)和 `devCache`(開發站 30 秒內只讀一次;真的去讀時開發站紀錄印 `[listings] 讀試算表`)裡;讀不到試算表就丟 500,讓打包失敗。
- `sample/sheet.json`:範例資料,收錄日的 `{{today-N}}` 會換成台北今天往前推 N 天。

## 環境變數(私有設定,不放 `public`)

- `NUXT_LISTINGS_SOURCE`:`sample` 讀範例資料;不設就讀 Google 試算表。
- `NUXT_SHEET_ID`:試算表代碼。
- `NUXT_GOOGLE_SA_READONLY_JSON`:唯讀服務帳號金鑰整份 JSON。

怎麼建服務帳號、本機怎麼帶金鑰:`docs/sheet.md`。

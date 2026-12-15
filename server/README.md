# server/

打包時在 Nitro 執行的程式(`docs/architecture.md`)。只能引用 `shared/`,不能引用 `app/`、`tools/`。

## 分層

- `routes/`:路由,只負責接參數、呼叫服務、回傳。
- `services/`:讀試算表、寫執行摘要等碰到外部的事。
- 判斷與檢查的純函式在 `shared/rules/`,不在這裡寫。

## 檔案

- `services/sheet-source.ts`:`readSheet(config)`。`source` 為 `sample` 讀 `sample/sheet.json`,其他讀 Google 試算表(唯讀服務帳號,逾時 20 秒);失敗回 `SHEET_UNREACHABLE`,訊息不含金鑰內容。
- `services/image-convert.ts`:`convertImage(input)`,依照片方向轉正、長邊最多 1200、轉 JPEG(品質 80),不保留照片資訊;不是圖片回 `notImage`。
- `services/self-images.ts`:`loadSelfImages(config, requests)`,用唯讀服務帳號(雲端硬碟唯讀範圍)依序下載自助刊登的圖並轉檔;`source` 為 `sample` 讀 `sample/images/`;失敗的進跳過清單、不丟例外。
- `services/listings-build.ts`:`loadListingsBuild()`,打包時整份流程(讀試算表、檢查每列、下載轉檔圖片、寫執行摘要);資料檔與圖片路由共用同一份結果。
- `services/review-writeback-file.ts`:`writeReviewWriteback(plan, path)`,把審核寫回清單寫成 JSON;`path`(`runtimeConfig.reviewWritebackPath`,由 `REVIEW_WRITEBACK_PATH` 帶入)空白時不寫。正式站部署後由 `tools/ops/review-writeback.ts` 讀。
- `services/build-summary.ts`:`writeBuildSummary(text, summaryPath)`,印到打包輸出;`summaryPath`(由 `runtimeConfig.buildSummaryPath` 帶入 `GITHUB_STEP_SUMMARY`)有值時追加寫進去。
- `services/prerender-once.ts`:`prerenderOnce(key, fn)`,打包期間同一個 key 只跑一次、重複使用結果(失敗也重用);開發模式交給 `devCache`。
- `services/dev-cache.ts`:`devCache(key, fn)`,開發站同一個 key 在 30 秒(`DEV_SHEET_CACHE_MS`)內重用結果,還在讀的那次也共用;失敗不記住。打包和上線每次都跑。`createShortCache(ttlMs, now)` 可以換時鐘(測試用)。
- `routes/sitemap.xml.ts`、`routes/robots.txt.ts`:打包時產生固定的 `sitemap.xml`(只列首頁、四個入口、兩個說明頁)與 `robots.txt`,網址來自設定 `siteUrl`。
- `routes/data/listings.json.ts`:`/data/listings.json`,打包時預先產生,呼叫 `loadListingsBuild`(包在 `prerenderOnce` 打包期間只做一次、`devCache` 開發站 30 秒內只做一次;真的去讀時開發站紀錄印 `[listings] 讀試算表`);讀不到試算表就丟 500,讓打包失敗。
- `routes/images/self/[file].ts`:`/images/self/<id>-<第幾張>.jpg`,回打包時轉好的 JPEG;檔名不合格式或沒有這張都是 404。打包工具只從網頁讀要產生的網址,所以圖片網址由列表頁一起登記。
- `sample/sheet.json`:範例資料(總表、排除名單、待審清單、已處理),收錄日的 `{{today-N}}` 會換成台北今天往前推 N 天。
- `sample/images/`:範例圖片(待審清單範例列的圖片欄填檔名去掉 `.jpg` 的代碼;含一張故意壞掉的)。

## 環境變數(私有設定,不放 `public`)

- `NUXT_LISTINGS_SOURCE`:`sample` 讀範例資料;不設就讀 Google 試算表。
- `NUXT_SHEET_ID`:試算表代碼。
- `NUXT_GOOGLE_SA_READONLY_JSON`:唯讀服務帳號金鑰整份 JSON。

怎麼建服務帳號、本機怎麼帶金鑰:`docs/sheet.md`。

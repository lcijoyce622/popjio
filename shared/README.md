# shared/

架構文件「規則」「常數與型別」兩層(`docs/architecture.md`)。

## 檔案

- `constants/layout.ts`:`BREAKPOINTS`(平板 768、電腦 1100;手機為 767 以下)。
- `constants/listing.ts`:`LISTING_TYPES` 與型別 `ListingType`(四個入口的代碼與文字);`LISTING_SUBTYPES`(細項)、`CATEGORIES`、`COUNTIES`、`UNKNOWN_COUNTY`、字數與帳號格式上限、`TIMEZONE`。
- `constants/sheet.ts`:試算表分頁名稱、欄位標題對照(`MAIN_COLUMNS`、`BLOCKLIST_COLUMNS`)、狀態、跳過原因文字。
- `types/listing.ts`:`Listing`、`ListingsFile`、`SheetRows`、`BuildError`、`BuildSummary` 等資料型別。
- `rules/date.ts`:台北日期、加天數、試算表日期格式。
- `rules/account.ts`:帳號正規化。
- `rules/permalink.ts`:Threads 貼文網址拆解。
- `rules/text.ts`:違規內容檢查、開頭一小段、費用、行政區。
- `rules/sheet.ts`:`mapSheetTable`(試算表儲存格依標題轉成列)。
- `rules/parse.ts`:`parseMainRow`(總表一列轉成刊登)。
- `rules/publish.ts`:`buildListingsFile`(狀態、排除名單、id 重複,產生資料檔與摘要)。
- `rules/summary.ts`:`formatSummary`、`formatBuildError`(執行摘要文字)。

## 改的時候要注意

- 只能引用 `shared/` 自己;不碰網路、檔案、瀏覽器儲存,也不讀站台設定(`useRuntimeConfig`、`useAppConfig`),設定由上層當參數傳入。ESLint 會擋 `app/`、`server/`、`tools/`、`#app`、`#imports` 的引用與這兩個函式。
- 改常數要跑 `npm run test:unit`;改 `LISTING_TYPES` 也會影響頁首,要跑 `npm run test:e2e`。

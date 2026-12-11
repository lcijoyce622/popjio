# shared/

架構文件「規則」「常數與型別」兩層(`docs/architecture.md`)。

## 檔案

- `constants/layout.ts`:`BREAKPOINTS`(平板 768、電腦 1100;手機為 767 以下)。
- `constants/listing.ts`:`LISTING_TYPES` 與型別 `ListingType`(四個入口的代碼與文字)。

## 改的時候要注意

- 只能引用 `shared/` 自己;不碰網路、檔案、瀏覽器儲存,也不讀站台設定(`useRuntimeConfig`、`useAppConfig`),設定由上層當參數傳入。ESLint 會擋 `app/`、`server/`、`tools/`、`#app`、`#imports` 的引用與這兩個函式。
- 改常數要跑 `npm run test:unit`;改 `LISTING_TYPES` 也會影響頁首,要跑 `npm run test:e2e`。

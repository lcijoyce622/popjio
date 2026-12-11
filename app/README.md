# app/

架構文件「頁面」「元件」「組合函式」三層(`docs/architecture.md`)。

## 檔案

- `app.vue`:根元件,只放 `<NuxtLayout><NuxtPage /></NuxtLayout>`。
- `pages/index.vue`:首頁(目前只有標題與「網站建置中」)。
- `layouts/default.vue`:全站外框,組合頁首、內容、頁尾。
- `components/layout/AppHeader.vue`:頁首(logo、四個入口、我的收藏);入口由 `shared/constants/listing.ts` 的 `LISTING_TYPES` 產生。
- `components/layout/AppFooter.vue`:頁尾(免責聲明、收錄與下架)。
- `assets/css/`:`tokens.css`(全站變數,取自設計規範)、`fonts.css`(粉圓體切片)、`base.css`(基本樣式)。
- `assets/images/popjio-logo.svg`:logo,複製自 `design/logo/`。

## 改的時候要注意

- 資料夾名會變成元件名前綴:`components/layout/AppHeader.vue` 要寫成 `<LayoutAppHeader />`。
- 不能引用 `server/`、`tools/`(ESLint 會擋)。
- 斷點數字寫在 CSS 裡,要與 `shared/constants/layout.ts` 一致。
- 改頁首頁尾要跑 `npm run test:e2e`(`tests/e2e/shell.spec.ts`)。

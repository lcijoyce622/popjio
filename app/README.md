# app/

架構文件「頁面」「元件」「組合函式」三層(`docs/architecture.md`)。

## 檔案

- `app.vue`:根元件,只放 `<NuxtLayout><NuxtPage /></NuxtLayout>`。
- `pages/index.vue`:首頁,只組合 `components/home/` 的區塊加上「依類別逛」。
- `pages/[type]/index.vue`:四個入口共用的列表頁(篩選、搜尋、只看本週新增)。
- `composables/`:`useListings`(讀資料檔並依頁面只留需要的部分)、`useToday`(畫面用的「今天」)、`useListFilters`(目前網址的篩選條件)、`useInfiniteList`(滑到底多顯示一批,已顯示筆數依網址記住)。
- `layouts/default.vue`:全站外框,組合頁首、內容、頁尾。
- `components/layout/AppHeader.vue`:頁首(logo、四個入口、我的收藏);入口由 `shared/constants/listing.ts` 的 `LISTING_TYPES` 產生。
- `components/layout/HeaderMenu.vue`:頁首「更多」選單(Esc、點外面、換頁自動關閉)。
- `components/layout/AppFooter.vue`:頁尾(免責聲明、收錄與下架)。
- `components/common/`:`PopjioLoading.vue`(載入中動畫 logo)、`PopjioSad.vue`(出錯時的 logo)、`ListingsState.vue`(讀取中與讀取失敗畫面,含「重新整理」)。
- `components/home/`:`EntryGrid.vue`(四個入口泡泡)、`LatestList.vue`(本週新收錄)。
- `components/listing/`:`CategoryBlob.vue`(類別色塊)、`ListingCard.vue`(刊登卡片)、`ListingFilters.vue`(列表篩選列)。
- `assets/css/`:`tokens.css`(全站變數,取自設計規範)、`fonts.css`(粉圓體切片)、`base.css`(基本樣式)。
- `assets/images/popjio-logo.svg`:logo,複製自 `design/logo/`。

## 改的時候要注意

- 資料夾名會變成元件名前綴:`components/layout/AppHeader.vue` 要寫成 `<LayoutAppHeader />`。
- 不能引用 `server/`、`tools/`(ESLint 會擋)。
- 斷點數字寫在 CSS 裡,要與 `shared/constants/layout.ts` 一致。
- 改頁首頁尾要跑 `npm run test:e2e`(`tests/e2e/shell.spec.ts`)。

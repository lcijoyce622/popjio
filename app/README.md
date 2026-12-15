# app/

架構文件「頁面」「元件」「組合函式」三層(`docs/architecture.md`)。

## 檔案

- `app.vue`:根元件,只放 `<NuxtLayout><NuxtPage /></NuxtLayout>`。
- `pages/index.vue`:首頁,只組合 `components/home/` 的區塊加上「依類別逛」。
- `pages/[type]/index.vue`:四個入口共用的列表頁(篩選、搜尋、只看本週新增);打包時順便登記這一類每一則的詳情頁網址與自助刊登圖片的網址。
- `pages/favorites.vue`:我的收藏(說明、卡片、下架的收藏自動移除並提示、沒有收藏、分批顯示)。
- `pages/about.vue`、`pages/disclaimer.vue`:收錄與下架、免責聲明(每段一張 `InfoCard`);`about.vue` 的自助刊登表單網址來自設定 `formUrlPost`,沒設定就不顯示按鈕;下架、修改、檢舉只從詳情頁右上角「⋯」進。
- `components/common/BrandIcon.vue`:Threads、IG 官方標誌(prop `kind`、`size`,預設 16px);只用官方檔,不改形狀和顏色,IG 圖檔在 `public/brand/`。
- `components/info/InfoCard.vue`:說明頁的白色卡片段落,prop `title`。
- `pages/p/[id].vue`:詳情頁(嵌入或自助說明、欄位、聯絡區、詐騙警語、卡片右上角「⋯」、離站提醒);下架或打錯編號交給 `error.vue`。
- `components/detail/DetailMoreMenu.vue`:詳情頁卡片右上角「⋯」,三項(檢舉、申請下架、申請修改)開下架與檢舉表單並預填是哪一則與申請類型;props `formUrl`、`listingUrl`。
- `error.vue`:全站錯誤頁,依網址分「這則已下架」(`/p/` 開頭的 404)、「找不到這個頁面」、「資料暫時讀不到」。
- `composables/`:`useListings`(讀資料檔並依頁面只留需要的部分;頁首、頁尾用 meta 範圍共用同一份快取;多回 `loaded` 給打包時等資料)、`useListing`(詳情頁只留一則)、`useThreadsEmbed`(Threads 嵌入的載入、逾時、重新載入)、`useLeaveConfirm`(離站提醒:一天一次,台北日期)、`useFormLeave`(前往 Google 表單前的提示框狀態,全站共用一個,每次點都跳;`request(event, url, kind, returnTo?)`)、`useToday`(畫面用的「今天」)、`useListFilters`(目前網址的篩選條件)、`useInfiniteList`(滑到底多顯示一批,已顯示筆數依網址記住)、`useScrolledPast`(目標元素完全捲出畫面上方時回 true,列表頁用來決定要不要顯示目前條件列)、`useHorizontalScroll`(橫向捲動列在電腦上用滑鼠滾輪左右捲、按住拖曳,拖完不算點選;首頁依類別逛、列表篩選列、頁首入口在用)、`useStoredIds`(瀏覽器儲存的 id 清單,讀寫都包 try/catch)、`useFavorites`(收藏)、`useSeen`(看過)、`useToast`(底部提示條狀態)、`useShare`(手機系統分享、其他複製連結)、`useFavoriteListings`(收藏頁的資料與狀態)、`usePopupMenu`(彈出選單的開關:Esc、點外面、換頁關閉,頁首「更多」與詳情頁「⋯」共用)、`useSplashDone`(進站全畫面動畫結束了沒,頁首 logo 等它結束才頂球)、`usePageSeo`(每頁標題、描述與分享預覽;網址從設定 `siteUrl` 組,`app.vue` 設全站預設並用 `titleTemplate` 讓分頁標題帶站名)。
- `utils/entry-icon-paths.ts`:四個入口圖示的線條路徑,給 `EntryIcon` 用。
- `utils/category-icon-paths.ts`:七個類別圖示的線條路徑,給 `CategoryBlob` 和首頁大圖背景用。
- `utils/hero-pattern.ts`:`heroPatternUrl` 把類別圖示排成一塊會重複鋪的磁磚,回傳背景圖網址,給首頁大圖背景用。
- `layouts/default.vue`:全站外框,組合進站全畫面動畫、頁首、內容、頁尾(一般頁與錯誤頁都用它)。
- `components/layout/AppHeader.vue`:頁首(logo,在首頁等進站動畫結束後頂球一次;四個入口與各入口筆數、我要刊登(首頁不放,首頁有自己的刊登一行;平板與手機只留加號)、我的收藏);入口由 `shared/constants/listing.ts` 的 `LISTING_TYPES` 產生。;「我要刊登」按鈕在 `HeaderPostButton.vue`(1099 以下只留加號);頁首選單與詳情「⋯」的外觀用 `assets/css/base.css` 的 `.popmenu`
- `components/layout/HeaderMenu.vue`:頁首「更多」選單(Esc、點外面、換頁自動關閉)。
- `components/layout/AppFooter.vue`:頁尾(免責聲明、收錄與下架)。
- `components/common/`:`PopjioLoading.vue`(載入中動畫 logo)、`PopjioSad.vue`(出錯時的 logo)、`ListingsState.vue`(讀取中與讀取失敗畫面,含「重新整理」;錯誤頁的「資料暫時讀不到」也用它)、`WarnIcon.vue`(警示三角形,離站提醒與詐騙警語共用)、`EntryIcon.vue`(四個入口的線條圖示,prop `icon`,頁首與首頁泡泡共用)、`Toast.vue`(底部提示條,放在 `layouts/default.vue`)、`ShareButton.vue`(分享按鈕,prop `variant` 為 `icon` 或 `text`)、`PopjioLogo.vue`(logo,prop `play` 為真時頂球一次、prop `idle` 為真時 P 微微晃動並彈球,減少動態效果時不動;兩個同時給以 `play` 為準)、`ConfirmDialog.vue`(離開前確認的對話框外殼:標題與內文用插槽、焦點處理與外觀都在這裡,離站提醒與前往表單提示框共用)、`FormLeaveDialog.vue`(前往 Google 表單前的提示框,掛在 `layouts/default.vue`,刊登入口與「⋯」三項共用)、`Splash.vue`(進站全畫面動畫:`<html>` 有 `has-splash` 才顯示,class 由 `nuxt.config.ts` 的 `<head>` 內嵌程式加上;播完或點一下收起)。
- `components/home/`:`EntryGrid.vue`(四個入口泡泡)、`LatestList.vue`(本週新收錄,四種入口各最新一則;電腦 4 欄、平板 2 欄、手機 1 欄)、`PostCta.vue`(「依類別逛」下方的刊登一行:會晃動的 P logo、問句、免費刊登按鈕;prop `formUrl`)。
- `components/listing/`:`CategoryBlob.vue`(類別色塊)、`ListingCard.vue`(刊登卡片;自助刊登有圖時,標籤列右邊放第一張的 72×72 小方圖;左下角帳號前面放 Threads／IG 官方標誌,只顯示不做連結)、`ListingBadges.vue`(標籤列,卡片與詳情欄位共用)、`ListingFilters.vue`(列表篩選列)、`FavoriteButton.vue`(愛心收藏按鈕,卡片與詳情共用)、`ConditionBar.vue`(往下滑、篩選列捲出畫面後固定在頂端的目前條件列,有「改條件」按鈕)。
- `components/detail/`:`DetailEmbed.vue`(Threads 嵌入與載不出來的備用內容)、`DetailSelfPost.vue`(自助刊登說明,有圖時上方放 `DetailGallery`)、`DetailGallery.vue`(自助刊登的圖,左右滑一次一張,有上一張、下一張與「1 / N」)、`DetailFields.vue`(標籤與欄位)、`DetailContact.vue`(聯絡按鈕,按鈕組合由 `contactButtons` 決定,點擊後回報要去哪)、`DetailLeaveDialog.vue`(離站提醒,原生 `<dialog>`)、`DetailScamNotice.vue`(詐騙警語)。
- `assets/css/`:`tokens.css`(全站變數,取自設計規範)、`fonts.css`(粉圓體切片)、`base.css`(基本樣式)。
- `assets/images/popjio-logo.svg`:logo 原檔,複製自 `design/logo/`;網站畫面改用 `components/common/PopjioLogo.vue`(同一份圖,可以播動畫)。

## 改的時候要注意

- 資料夾名會變成元件名前綴:`components/layout/AppHeader.vue` 要寫成 `<LayoutAppHeader />`。
- 不能引用 `server/`、`tools/`(ESLint 會擋)。
- 斷點數字寫在 CSS 裡,要與 `shared/constants/layout.ts` 一致。
- 改頁首頁尾要跑 `npm run test:e2e`(`tests/e2e/shell.spec.ts`)。

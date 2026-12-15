# shared/

架構文件「規則」「常數與型別」兩層(`docs/architecture.md`)。

## 檔案

- `constants/layout.ts`:`BREAKPOINTS`(平板 768、電腦 1100;手機為 767 以下)、`TOAST_MS`(提示條 2 秒)、`SEEN_LIMIT`(看過最多 500 則)。
- `constants/listing.ts`:`LISTING_TYPES` 與型別 `ListingType`(四個入口的代碼、網站顯示名稱 `label`、試算表「類型」欄寫法 `sheetLabel`);`LISTING_SUBTYPES`(細項;同樣有網站顯示名稱 `label` 與試算表「細項」欄寫法 `sheetLabel`,「找學生」兩項的 label 是學生、學徒)、`CATEGORIES`、`COUNTIES`、`UNKNOWN_COUNTY`、字數與帳號格式上限、`TIMEZONE`、`LIST_BATCH_SIZE`。
- `constants/sheet.ts`:試算表分頁名稱(總表、排除名單、待審清單)、欄位標題對照(`MAIN_COLUMNS`、`BLOCKLIST_COLUMNS`、`PENDING_COLUMNS`)、狀態、跳過原因文字、圖片與貼文沒放上網站的原因(`IMAGE_PROBLEMS`、`POST_PROBLEMS`)。
- `constants/form.ts`:自助刊登表單的題目、選項、說明文字、檢查用格式、退回原因四選一(`REJECT_REASONS`)、圖片上限(`IMAGE_LIMITS`)、圖片路徑前綴、下架與檢舉表單的題目代號與選項(`REPORT_FORM`、`ReportKind`)、前往表單提示框文字(`FORM_LEAVE`、`FormLeaveKind`);建表單腳本與待審清單欄位共用這一份。
- `constants/districts.ts`:`DISTRICTS`,22 縣市的行政區清單(共 368 個),給表單下拉與待審清單檢查用。
- `constants/detail.ts`:`EMBED_TIMEOUT_MS`(嵌入逾時 8 秒)、`EMBED_POLL_MS`、`THREADS_EMBED_SCRIPT`(官方嵌入程式網址)。
- `constants/seo.ts`:站名 `SITE_NAME`、預覽圖路徑 `OG_IMAGE_PATH`、各頁描述、`SITEMAP_PATHS`。
- `constants/storage.ts`:`STORAGE_KEYS`(瀏覽器儲存的鍵名,含收藏、看過)、`StoredIdsKey`。
- `types/listing.ts`:`Listing`(含 `images`)、`ListingImage`、`ListingsFile`、`SheetRows`(含 `pending`)、`BuildError`、`BuildSummary`(含 `partialSkipped`)、`ImageRequest`、`PendingRowResult`、`ListFilters`(列表篩選條件)等資料型別。
- `rules/date.ts`:台北日期、加天數、試算表日期格式、`daysBetween`(相差天數)、`formatUpdatedOn`(更新日顯示)、`formatBuiltAt`(打包時間顯示)。
- `rules/account.ts`:帳號正規化。
- `rules/permalink.ts`:Threads 貼文網址拆解、`threadsProfileUrl`(Threads 帳號頁網址)。
- `rules/text.ts`:違規內容檢查、開頭一小段、費用、行政區、`checkSelfExcerpt`(自助刊登說明:10～500 字、不限換行)。
- `rules/sheet.ts`:`mapSheetTable`(試算表儲存格依標題轉成列)。
- `rules/parse.ts`:`parseMainRow`(總表一列轉成刊登)。
- `rules/pending.ts`:待審清單(表單回應)一列轉成刊登:`parseSubmittedAt`(送出時間)、`selfListingId`(`S-` 加送出時間)、`parseDriveFileIds`(圖片格取雲端硬碟檔案代碼,最多 5 個)、`parsePendingRow`(逐欄檢查,貼文網址要跟 Threads 帳號同一人);另有 `selfImagePath`、`isSelfImageFile`(圖片網址與檔名格式)。
- `rules/publish.ts`:`buildListingsFile`(狀態、排除名單、id 重複,讀總表、已處理與待審清單,產生資料檔、摘要與要下載的圖 `imageRequests`)、`attachImages`(把下載好的圖放進對應那則)。
- `rules/review-writeback.ts`:審核寫回(T-016):`computeReviewWriteback`(打包時算每列該寫的狀態、要不要搬到已處理)、`planSheetOps`(寫回當下依目前分頁內容,算出要補的標題、要寫的格、要加到已處理的列、要刪的列號)。
- `rules/summary.ts`:`formatSummary`、`formatBuildError`(執行摘要文字)。
- `rules/filter.ts`:列表篩選與排序(`filterListings`、`sortListings`、`latestPerType`:四種入口各取最新一則)、網址參數與篩選條件互轉(`parseListQuery`、`toListQuery`、`sharedQuery`)、`isNew`(是否本週新增)、`filterSubtypes`(各入口可選的細項,只有找空間有)。
- `rules/labels.ts`:代碼查中文名稱(`typeLabel`、`subtypeLabel`、`categoryLabel`、`countyLabel`)、`toListingType`(網址參數轉入口代碼,不合法回 null)。
- `rules/listings-view.ts`:`pickListings`(每頁只帶需要的資料;meta 範圍多帶 `counts`,每種入口的刊登數)、`toListingsStatus`(讀取狀態)、`pickListing`(詳情頁只留一則)、`toListingStatus`(詳情頁讀取狀態,含 `missing`)。
- `rules/listing-card.ts`:`describeListing`(卡片要顯示的標籤與文字)。
- `rules/links.ts`:`listingPath`(詳情頁網址)、`contactLinks`(聯絡連結,每項重新檢查)、`reportLink`(檢舉表單網址,只收 https)、`reportFormLink`(下架與檢舉表單的預填網址,帶入是哪一則與申請類型)、`isListingPath`(網址是不是詳情頁)、`contactButtons`(聯絡區主按鈕與次按鈕的組合)。
- `rules/detail.ts`:`describeDetail`(詳情頁的標籤與欄位)。
- `rules/leave-confirm.ts`:`needsLeaveConfirm`(離站提醒一天一次的判斷)。
- `rules/id-list.ts`:`StoredIdsStatus`(儲存讀得到沒有)、`parseIdList`(讀出存起來的 id 清單)、`toggleId`、`addRecent`、`removeIds`(收藏、看過共用)。
- `rules/favorites.ts`:`splitFavorites`(收藏頁:還在的刊登與已下架的 id)、`toFavoritesStatus`(收藏頁狀態)。
- `rules/share.ts`:`shareMethod`(手機系統分享或複製連結)。
- `rules/seo.ts`:`pageTitle`(頁面標題加站名,站名本身不重複)、`absoluteUrl`(正式網址接路徑)、`sitemapXml`、`robotsTxt`。

## 改的時候要注意

- 只能引用 `shared/` 自己;不碰網路、檔案、瀏覽器儲存,也不讀站台設定(`useRuntimeConfig`、`useAppConfig`),設定由上層當參數傳入。ESLint 會擋 `app/`、`server/`、`tools/`、`#app`、`#imports` 的引用與這兩個函式。
- 改常數要跑 `npm run test:unit`;改 `LISTING_TYPES` 也會影響頁首,要跑 `npm run test:e2e`。

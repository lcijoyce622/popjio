---
ticket: T-007
status: done
size: 大
mode: 陪跑
branch: feat/T-007-self-post-2
verified: tree:e1b3a5f40d59ad3c3a3a01b104fddf2fc86581a2
updated: 2026-12-15
---

# T-007 plan:自助刊登表單與審核

對應的單:T-007(單放在個人資料夾,跑 `python3 ~/code/ai-config/hooks/scripts/card_location.py` 找)。需求、驗收條件、規格檢查都在單上,這裡只寫工程的部分。實作清單:`.git/task/T-007/brief.md`。

## 契約(工程面)

- 完成條件:單上的驗收條件全部通過;`npm run check`、`npm run test:unit`、開發模式 e2e 全過;合併前打包版全套全過;上線前跑 `/release-check`;用真試算表在本機跑一次「填表 → 勾通過 → 網站出現(含圖)」。
- 不做(工程面):
  - 不做表單送出當下的自動處理(排除名單不進待審清單、同帳號同類型標「重複」):單的規格寫「重複由營運者判斷」、AC-7 由打包時的排除名單擋。
  - 不改檢舉／下架表單 `formUrlReport` 的設定。
  - 正式站與預覽站共用同一份表單、同一個試算表(沿用 T-002 決策「先共用同一組 `SHEET_ID`」)。
  - 總表(整理的貼文)的行政區照舊是文字,不改成對照行政區清單檢查;行政區清單只給表單和待審清單用。
  - 圖片不做裁切、濾鏡、放大看圖;轉不了的格式(例如 HEIC)不另外通知刊登者,打包時跳過那張圖、執行摘要列出。
- 分流:大(對到 `sizeRules`「外人送資料進來」「新的資料結構」「隱私或安全設定」:待審清單是新分頁、刊登者上傳圖片、填表要登入 Google)。
- 工程決定:
  - 打包多讀一個分頁「待審清單」;只放「通過」有勾、「退回原因」空白的列,`id` = `S-` + 送出時間(`S-20261211-153045`),收錄日 = 通過日期,跟總表共用排除名單與逐欄檢查。
  - 待審清單分頁沒建或名稱打錯時打包會失敗,摘要顯示「讀不到試算表(HTTP 400)」(Google 整份讀取直接回錯);上線順序:先建表單與分頁 → 再合併程式。
  - 待審清單「通過」欄由腳本預先放好第 2～1000 列的勾選框(使用者決定,2026-12-14);「時間戳記」空白、「通過」不是 `TRUE` 的列直接略過,不算進讀到和未上架。
  - 表單網址放 GitHub 的 Actions 變數 `FORM_URL_POST`(不是祕密),`deploy.yml` 打包時帶成 `NUXT_PUBLIC_FORM_URL_POST`;程式裡不寫死。
  - 圖片:打包時用同一個服務帳號、加唯讀的雲端硬碟範圍下載,每張轉成 JPEG(依照片方向轉正、長邊最多 1200 像素、品質 80),不保留照片裡的資訊(拍攝地點等;使用者決定,2026-12-14),存成網站自己的 `/images/self/<id>-<第幾張>.jpg`;資料檔只放這些路徑和寬高,不放雲端硬碟的檔案代碼。

## 上游對照

- 技術設計「工作拆分」T-007:Google 表單(試做 3)→ 第 1～4 步;待審清單 → 第 3、5、6 步;打包讀取通過的列 → 第 5～14 步;`docs/operations.md` → 第 19 步。單上需求 8(圖片)→ 第 9～16 步。
- 要先試做(試做 3):Google 表單能做到哪些檢查。要先有第 1～3 步的腳本才建得出表單,所以這張的順序是:先做第 1～3 步 → 使用者跑腳本建表單 → 逐條試填違規內容 → 結果寫回技術設計「要先試做」與決策紀錄(第 4 步),再做第 5 步以後。打包這一側不管表單擋不擋得到,一律全部檢查,所以作法不會因試做結果改變。
- 偏離技術設計(使用者決定,2026-12-14,改單時同意):技術設計與產品規劃寫「不收圖片」→ 改成最多 5 張;打包的服務帳號多要雲端硬碟唯讀範圍;`Listing` 多一個欄位 `images`;表單由腳本產生。第 20 步改技術設計與產品規劃。
- 架構:規則放 `shared/rules/`(`pending.ts`);常數放 `shared/constants/`(`form.ts`、`districts.ts`);下載與轉檔放 `server/services/`(`self-images.ts`、`image-convert.ts`、`listings-build.ts`);圖片路由放 `server/routes/images/self/`;表單以線上那份為準,不放產生腳本(2026-12-15 使用者決定,原本的 `tools/form/` 已拿掉)。
- 畫面:卡片顯示第一張、詳情可以左右滑看全部。用既有 token `--r-card`、`--line`;卡片的圖放哪有兩種排法,做出來截圖給使用者選(第 15 步)。

## 作法

1. `shared/constants/districts.ts`(新)｜`DISTRICTS`｜22 縣市各自的鄉鎮市區名稱(共 368 個),鍵是 `COUNTIES` 的代碼;來源:內政部戶政司「全國鄉鎮市區代碼」｜新寫,放 `shared/constants/`;鍵沿用 `shared/constants/listing.ts` 的 `COUNTIES`｜UNIT-01
2. `shared/constants/form.ts`(新)｜`FORM_TEXT`、`FORM_TYPE_CHOICES`、`FORM_SUBTYPE_CHOICES`、`FORM_QUESTIONS`、`FORM_ACCOUNT_REGEX`、`FORM_EXCERPT_REGEX`、`REJECT_REASONS`、`IMAGE_LIMITS`｜表單標題、說明、送出後那段話(產品規劃原文)、四個「你要刊登什麼」選項對到入口代碼、各細項選項對到細項代碼、每題標題(細項、行政區每個分支一題,標題不重複)、帳號與說明的表單檢查、四種退回原因、圖片上限(最多 5 張、每張 10 MB、長邊 1200、品質 80)｜代碼沿用 `LISTING_TYPES`、`LISTING_SUBTYPES`、`CATEGORIES`、`COUNTIES`;字數沿用 `EXCERPT_LENGTH`｜UNIT-02、UNIT-03
3. 【2026-12-15 拿掉:表單以線上那份為準,使用者決定;設定改記在 `docs/operations.md` 第 5 段】`tools/form/build-form-script.ts`(新)｜`buildFormScript()`、指令進入點｜依第 1、2 步常數產生一段 Google Apps Script 文字印到畫面:建表單、分支(類型 → 細項、縣市 → 行政區)、類別最多 3 個、帳號格式、說明字數、確認勾選、送出後那段話、收信箱(使用者決定,2026-12-14)、接到試算表並把回應分頁改名「待審清單」、補「通過」(勾選框)「通過日期」「退回原因」(下拉四選一)三欄｜新寫,放 `tools/form/`;執行方式沿用 `tools/ops/import-muse.ts` 用 `npx tsx`｜UNIT-03、FORM-01～FORM-09
4. 【難】試做 3(跟使用者一起)｜—｜使用者跑腳本建表單、手動加一題「圖片」(上傳檔案,最多 5 個、只收圖片、每個 10 MB)、把上傳資料夾共用給服務帳號;逐條試填 FORM-01～FORM-09;結果(做得到／做不到哪些檢查、上傳多張後回應格長怎樣、送出時間格式)寫進 `docs/tech-v1.md`「要先試做」那列和決策紀錄;依實際格式回頭確認第 6 步的送出時間與圖片網址格式;確認預先放好勾選框後,新回覆仍寫在第 2 列往下接｜—｜FORM-01～FORM-09
5. `shared/constants/sheet.ts`｜`SHEET_NAMES`、`PENDING_COLUMNS`、`SKIP_REASONS`、`IMAGE_PROBLEMS`｜加 `pending: '待審清單'`;待審清單欄位對照(時間戳記、類型、三個細項、類別、縣市、22 個行政區、簡短說明、Threads、IG、圖片、通過、通過日期、退回原因);跳過原因加 `submittedAt`、`approvedAt`、`approvedAtFuture`、`noAccount`、`districtNotInCounty`;圖片原因(讀不到、不是圖片、超過 10 MB)｜沿用 `MAIN_COLUMNS` 寫法、`SKIP_REASONS`｜UNIT-04
6. 【難】`shared/rules/pending.ts`(新)｜`parseSubmittedAt(raw)`、`selfListingId(submittedAt)`、`parseDriveFileIds(cell)`、`parsePendingRow(record, sheet, today)`｜送出時間(`2026/12/11 下午 3:30:45` 與 `2026/12/11 15:30:45` 兩種)轉成 `S-20261211-153045`;圖片格(逗號分開的雲端硬碟網址)取檔案代碼,不合格的網址略過、最多取前 5 個;類型用 `FORM_TYPE_CHOICES`、細項用 `FORM_SUBTYPE_CHOICES` 的表單文字對代碼(表單文字跟總表的 `sheetLabel` 不同,不沿用 `parseType`、`parseSubtype`);一列轉成 `{ listing, imageFileIds }` 或跳過原因,檢查順序:送出時間 → 通過日期 → 類型 → 細項 → 類別 → 縣市 → 行政區(要在那個縣市的清單裡)→ 說明 → Threads／IG(格式、至少一個)｜沿用 `shared/rules/parse.ts` 的 `Step`、`parseCategories`、`parseCounty`、`parseOptionalAccount`(改成匯出)、`shared/rules/text.ts` 的 `checkExcerpt`、`shared/rules/date.ts` 的 `parseSheetDate`｜UNIT-05～UNIT-12
7. `shared/types/listing.ts`｜`Listing`、`SheetRows`、`BuildSummary`、新 `ListingImage`、`ImageRequest`、`PendingRowResult`｜`Listing` 加 `images: ListingImage[]`(`{ src, width, height }`,沒圖是空陣列);`SheetRows` 加 `pending`;`BuildSummary` 加 `partialSkipped: SkippedRow[]`(圖片與貼文沒放上網站的,原因前綴「第 N 張:」或「貼文:」)｜沿用既有型別｜UNIT-13
8. `shared/rules/parse.ts`｜`parseMainRow`｜整理的貼文 `images: []`;第 6 步要共用的小函式改成匯出(行為不變)｜沿用本檔｜UNIT-14(迴歸)
9. 【難】`shared/rules/publish.ts`｜`buildListingsFile`、新 `attachImages(file, images)`｜待審清單:「時間戳記」空白且「通過」不是 `TRUE` → 略過不計;「通過」不是 `TRUE` 或填了退回原因 → 算未上架;通過的列逐列檢查、id 重複、排除名單,跟總表同一套;回傳多一個 `imageRequests`(id、第幾張、檔案代碼、列號);`attachImages` 把下載成功的圖照原本順序填進對應那則(失敗的那張跳過,後面的往前補)｜沿用本檔 `isBlocked`、`firstRowById`｜UNIT-15～UNIT-19
10. `shared/rules/summary.ts`｜`formatSummary`｜分頁寫「待審清單」的跳過列照原表格;多一行「部分內容沒放上網站 N 項」與表格(分頁、列號、id、原因;原因前面帶「第 N 張:」或「貼文:」);只寫列號與原因,不寫格子內容｜沿用本檔表格寫法｜UNIT-20
11. `server/services/image-convert.ts`(新)｜`convertImage(input: Buffer)`｜用 `sharp` 依照片方向轉正、長邊縮到最多 1200、轉 JPEG 品質 80、不保留照片資訊;不是圖片或解不開回 `{ ok: false, reason }`｜新寫,放 `server/services/`;新增套件 `sharp@0.35.6`(2026-11-28 發布)｜UNIT-21、UNIT-22
12. `server/services/self-images.ts`(新)｜`loadSelfImages(config, requests)`｜範例資料:讀 `server/sample/images/<檔案代碼>.jpg`;真資料:用服務帳號(範圍 `drive.readonly`)下載 `https://www.googleapis.com/drive/v3/files/<代碼>?alt=media`,逾時 20 秒、超過 10 MB 不收;每張呼叫 `convertImage`;成功的放進 `Map<圖片路徑, { jpeg, width, height }>`,失敗的回跳過原因｜金鑰解析沿用 `server/services/sheet-source.ts` 的 `parseServiceAccountKey`、逾時沿用 `SHEET_FETCH_TIMEOUT_MS`｜UNIT-23、ERR-03
13. `server/services/sheet-source.ts`｜`readSheet`、`mapBoth`、`readSample`｜一次多讀「待審清單」分頁;範例資料多一張表｜沿用本檔｜UNIT-24、ERR-01
14. `server/services/listings-build.ts`(新)、`server/routes/data/listings.json.ts`、`server/routes/images/self/[file].ts`(新)、`app/pages/[type]/index.vue`｜`loadListingsBuild()`、`prerenderRoutes`｜原本路由裡的 `loadListings` 搬到服務:讀試算表 → `buildListingsFile` → `loadSelfImages` → `attachImages` → 寫執行摘要;回 `{ file, images }`,用 `prerenderOnce` 與 `devCache` 包住;資料檔路由回 `file`;圖片路由回 `image/jpeg`,找不到回 404;打包時要產生哪些圖,由 `app/pages/[type]/index.vue` 登記詳情頁網址的地方一起登記圖片網址(打包工具只從網頁找要產生的網址,資料檔回應的標頭不會讀)｜沿用 `server/routes/data/listings.json.ts` 現有流程、`prerenderOnce`、`devCache`｜E2E-01、E2E-05、ERR-04
15. 【難】`app/components/listing/ListingCard.vue`、`app/components/detail/DetailSelfPost.vue`、新 `app/components/detail/DetailGallery.vue`｜卡片和詳情加圖｜詳情:說明文字上方一排圖,左右滑一次一張(`scroll-snap`),兩張以上顯示「1 / 3」與上一張、下一張按鈕(鍵盤可操作),每張 `width`、`height`、`alt="刊登者提供的圖片(第 N 張)"`、第二張起 `loading="lazy"`;卡片:只放第一張,先做兩種排法(A:標籤那一列右邊 72×72、`object-fit: cover`;B:地區那一列上方滿版、`aspect-ratio: 16/9`、`object-fit: cover`;規格見實作清單),三種寬度截圖給使用者選再定案｜沿用 `DetailSelfPost.vue` 外框、`ListingCard.vue` 格線、全站 `.iconbtn`｜UI-01～UI-04
16. `app/pages/p/[id].vue`｜`useSeoMeta`｜有圖的那則 `ogImage` 換成第一張的完整網址(`absoluteUrl(siteUrl, images[0].src)`)、`ogImageWidth`、`ogImageHeight`;沒圖的不設,沿用 `app.vue` 全站預覽圖｜沿用 `shared/rules/seo.ts` 的 `absoluteUrl`、`app/composables/usePageSeo.ts`｜SEO-01、SEO-02
17. `server/sample/sheet.json`、`server/sample/images/`(新)｜範例資料｜待審清單 8 列(試算表第 2～9 列,見實作清單「測試資料」);圖檔 `SAMPLEIMG1.jpg`(自己產生的色塊圖、寫入拍攝地點)、`SAMPLEIMG2.jpg`、`BROKENIMG1.jpg`(不是圖片的文字檔);通過日期用 `{{today-20}}`,不影響首頁「本週新收錄」與 `/course` 的筆數｜沿用 `{{today-N}}` 寫法｜E2E-01～E2E-06
18. `.github/workflows/deploy.yml`、`tests/unit/deploy-config.test.ts`｜打包步驟的 `env`｜加 `NUXT_PUBLIC_FORM_URL_POST: ${{ vars.FORM_URL_POST }}`;測試加「表單網址來自 Actions 變數、沒有寫死 `docs.google.com`」｜沿用 `NUXT_SHEET_ID` 那兩行｜UNIT-25、MAN-03
19. `docs/operations.md`(新)、`docs/sheet.md`｜營運說明｜審核步驟(看帳號、內容、圖)、勾通過與填通過日期、退回原因四選一、疑似詐騙加排除名單、下架已上架的自助刊登(取消勾選或填退回原因)、「改了沒出現」怎麼查、重建表單(跑第 3 步腳本)、上傳資料夾共用給服務帳號;「改了沒出現」加「看到讀不到試算表(HTTP 400),先確認待審清單分頁名稱」;`sheet.md` 加待審清單欄位段｜沿用 `docs/sheet.md` 第 9 段「改了沒出現」｜DOC-01
20. `docs/tech-v1.md`、`docs/product.md`、`docs/architecture.md`、各資料夾 `README.md`｜文件｜技術設計:共用接口(第 5～16 步實際函式)、試做 3 結果、決策紀錄(收最多 5 張圖、拿掉照片資訊、收填表人信箱只給營運者、雲端硬碟唯讀範圍、表單由腳本產生、行政區清單);產品規劃:表單欄位表加圖片、「不收的」拿掉圖片與電子信箱(改成收填表人的 Google 信箱,只給營運者聯絡)、資安要求改寫、改寫「送出後自動處理」(排除名單改由打包擋、重複由營運者判斷)與「營運者審核時看的」(欄位改成通過／通過日期／退回原因)兩段、決策紀錄;架構:`tools/form/`、`server/routes/images/`;`shared/`、`server/`、`app/`、`tests/` 的 README｜—｜DOC-02

21. `shared/constants/listing.ts`、`shared/rules/text.ts`、`shared/constants/form.ts`、`shared/rules/pending.ts`｜`SELF_EXCERPT_LENGTH`、新 `checkSelfExcerpt`、`FORM_EXCERPT_REGEX`、`FORM_HELP.excerpt`、`FORM_ERRORS.excerpt`｜自助刊登說明 10～500 字、不限換行、照樣不能有網址電話 LINE 信箱角括號;整理貼文的 `checkExcerpt` 不變(10～200、最多換行 2 次);表單檢查改 `{10,500}`(使用者決定,2026-12-14)｜沿用 `shared/rules/text.ts` 的 `checkExcerpt`、`hasForbiddenContent`｜UNIT-26、UNIT-03
22. 【難】`shared/constants/form.ts`、`tools/form/build-form-script.ts`、`shared/constants/sheet.ts`、`shared/rules/pending.ts`、`shared/rules/summary.ts`、`app/pages/p/[id].vue`｜選填「Threads 貼文網址」｜表單在 IG 帳號後加一題(選填,網址格式檢查);待審清單多一欄(選填,舊表單手動加);打包時用 `parsePermalink` 檢查,Threads 帳號沒填就用貼文的帳號,有填但不同 → 不放貼文、那則照常上架,原因「貼文:…」進摘要「部分內容沒放上網站」;詳情頁自助刊登有貼文時,在說明下方加嵌入貼文,「前往原貼文」照 `contactButtons` 以貼文為主按鈕(使用者決定,2026-12-14)｜沿用 `shared/rules/permalink.ts` 的 `parsePermalink`、`app/components/detail/DetailEmbed.vue`、`shared/rules/links.ts` 的 `contactButtons`｜UNIT-27～UNIT-29、E2E-07、E2E-08

## 範圍對照

- AC-1 → 第 3、4 步(表單接到待審清單)、第 9 步(沒勾通過不上架);AC-2 → 第 6、9 步;AC-3 → 第 2～4 步;AC-4 → 第 6、10 步;AC-5 → 第 6 步;AC-6 → 第 6 步(id 用送出時間);AC-7 → 第 9 步;AC-8 → 第 2、3 步;AC-9 → 第 4 步;AC-10 → 第 9～15 步;AC-11 → 第 16 步;AC-12 → 第 11 步;AC-13 → 第 22 步;AC-14 → 第 22 步。
- 會不會改到需求以外的行為:
  - 資料檔每則多一個 `images` 欄位(整理的貼文都是空陣列),畫面其他地方不讀它。
  - 打包多讀一個分頁:待審清單沒建好時,正式站與預覽站的打包都會失敗(舊版照常上線)——避不開,因為缺分頁就讀不到審核結果;上線順序寫進 `docs/operations.md`。
  - 打包服務帳號多要雲端硬碟唯讀範圍:這把金鑰外流時,對方能讀到共用給服務帳號的資料夾(只有上傳資料夾)。

## 影響範圍

- 工具查到的:本專案 `impact.tool` 是 none,改用搜尋。
  - `buildListingsFile`:`server/routes/data/listings.json.ts`、`tests/unit/rules/publish.test.ts`。
  - `SheetRows`:`server/services/sheet-source.ts`、`shared/rules/publish.ts`、`tests/unit/rules/publish.test.ts`、`tests/unit/server/sheet-source.test.ts`。
  - `Listing` 加欄位:`tests/e2e/detail.spec.ts`、`tests/e2e/favorites.spec.ts` 等自己組刊登資料的測試(`ExtraListing`、`selfListing`)要補 `images: []`;`tests/e2e/listings.spec.ts` 檢查欄位清單。
  - `formatSummary`:`server/routes/data/listings.json.ts`、`tests/unit/rules/summary.test.ts`。
  - `ListingCard.vue`:首頁「本週新收錄」、列表頁、收藏頁(架構文件「共用的寫法」);`DetailSelfPost.vue`:詳情頁。
- 人工補的:
  - 範例資料筆數:`tests/e2e/list.spec.ts` ACT-07 斷言 `/course` 50 則、ACT-04 斷言時租只有 SAMPLE04、`/seeking?cat=nail` 沒結果;`tests/e2e/home.spec.ts` 本週新收錄四則與 `/model` 的 id 清單。範例的自助刊登放在「徵模特」「找空間(整間、桌位分租)」「找學生(美睫)」,通過日期 20 天前,不進本週新收錄、不改 `/course` 筆數。改完跑這兩份確認。
  - CSP:`public/_headers` 的 `img-src 'self' data:` 已允許站內圖片,不用改。
  - `sitemap.xml` 固定頁清單不加圖片與詳情頁(詳情頁 noindex)。
  - 踩雷紀錄「打包時每一頁都讀一次試算表」:圖片下載也要包在 `prerenderOnce` 裡,否則每頁下載一次。
  - 踩雷紀錄「服務帳號金鑰被判成不是有效的 JSON」:下載圖片時金鑰解析沿用 `parseServiceAccountKey`。

## 作法選擇

- 圖片:這張全做,最多 5 張、不用另勾同意、拿掉拍攝地點(使用者決定,2026-12-14;原本選保留,同日改成拿掉)。沒選:只收一張——使用者要讓刊登者放想放的圖;另勾同意——有上傳就是要顯示,多一格容易忘了勾;保留照片資訊——拍攝地點會跟著圖公開,別人下載就查得到在哪拍的。代價:填表前要登入 Google;打包多下載與轉檔;多一個套件。
- 圖片大小:縮成長邊 1200 的網頁用大小(工程決定,使用者同意改單時一併同意)。沒選:放上傳的原檔——手機原圖一張好幾 MB、一則最多 5 張,列表和詳情會載很慢。
- 建表單:程式產生一段 Google 自動化腳本,使用者貼上執行一次建好(使用者決定)。沒選:手動逐題建——22 個縣市各一段行政區、三種細項分支,手動容易漏設;之後改選項也要重點一遍。上傳圖片那題 Google 的腳本做不出來,要手動加一題。
- 行政區:跟著縣市變的下拉(使用者決定)。沒選:文字欄——跟產品規劃不一致。代價:多一份 368 個行政區的清單、表單多 22 段。
- 圖片存放:打包時從雲端硬碟下載、轉檔後存成網站自己的檔。沒選:直接連雲端硬碟的公開網址——要把每張圖改成任何人可看,檔名還帶上傳者的 Google 名稱;雲端硬碟網址也不保證能當圖片嵌入,CSP 要多開外站。
- 轉檔工具:`sharp`。沒選:純 JavaScript 的轉檔套件——大圖慢,解碼格式少。

## 階段紀錄

- S1 開工:先把 T-015、T-006 的驗收勾選推上去開 PR 自動合併(使用者同意,PR #28 已合併);從最新 `dev` 切 `feat/T-007-self-post`;檔位陪跑(大改動預設)。
- S2 釐清:判大(外人送資料進來、新的資料結構、隱私或安全設定)。使用者決定:圖片這張全做、表單用腳本建、行政區用下拉;改單兩次(2026-12-14,使用者同意):規格加圖片、隱私、搜尋分享;圖片最多 5 張、不另勾同意、圖縮成網頁大小、拿掉拍攝地點(使用者先選保留,同日改成拿掉);驗收條件 AC-10(卡片第一張、詳情看全部)、AC-11(分享預覽用第一張)、AC-12(拿掉拍攝地點)。
- 範圍調整二(使用者決定,2026-12-14,改單已同意):自助刊登說明改 10～500 字不限換行(整理貼文維持 200 字、換行 2 次);新增選填 Threads 貼文網址與詳情嵌入(需求 9、AC-13、AC-14);作法第 21、22 步。
- 範圍調整(使用者決定,2026-12-14):說明與整理貼文開頭一小段上限 100 → 200 字,`EXCERPT_LENGTH`、表單檢查、`docs/sheet.md` 一起改;匯入 Muse 之後也取 200 字內斷句;第 20 步產品規劃與技術設計同步改。
- 試做 3 進行中(2026-12-14):送出時間格式 `2026/12/14 下午 2:01:16`、類別 `美甲, 美睫`、圖片欄 `https://drive.google.com/open?id=…`、新回覆寫在第 2 列往下(預先放的勾選框不影響);招生細項多了「其他」選項(腳本補 `showOtherOption(false)`);說明的錯誤訊息被改成「10 到 200 字」待使用者決定;建表單腳本第一次執行因分頁名稱沒定義失敗,補上後重跑成功。
- S4 實作:第 5～14、16～18、21、22 步與第 15 步詳情由 sonnet 實作(陪跑;停下來問 0 次、自己決定 5 筆見「自己決定的事」、升級 0 次);check 全過、單元 208 條全過、開發模式 e2e 148 過 1 失敗(卡片,等第 15 步)。
- S6 審查:需求盲審、慣例審、架構審都沒有 🔴;🟡 共 7 項與改單一處使用者決定全部照改(2026-12-14),處理見 [T-007-review.md](T-007-review.md);改完 check、單元 208 過。
- S4 文件與快速檢查:第 15 步卡片定 A(使用者決定);第 19 步主對話寫、第 20 步 sonnet 寫;快速檢查 check 全過(要用 Node 24,預設 Node 20 跑 lint 會壞)、單元 208 過、開發模式 e2e 152 過 24 略過。
- S4 實作(主對話部分):第 1～3 步主對話自己做(行政區清單、表單常數、產生建表單腳本;跟試做 3 綁在一起,要跟使用者來回);行政區名稱與數量對照維基百科一致(政府資料集網頁抓不到);本機 `node_modules` 少了 `tsx`,照 lock 檔 `npm ci` 重裝。UNIT-01～03 先失敗後通過。
- S4 詳情頁最終改版進行中(2026-12-15,使用者定案、同意 Meta 品牌守則):卡片毛玻璃 70%、帳號收進卡片底部(官方 logo)、聯絡區只剩看原貼文、嵌入貼文蓋保護層先跳離站提醒、自助刊登區塊去框去標題、縮圖一排左右滑;已改 `shared/rules/links.ts`(`contactButtons` 只回原貼文、新增 `accountLinks`)、`detail.ts` 拿掉 `account`,單元過;e2e 已先改成新行為並新增 ACT-11、UI-12,開發模式 10 條先失敗;元件還沒改。交接見 `sandbox/T-007-handoff.md`(不進版本)。
- S4 詳情頁最終改版完成(2026-12-15):元件照定案改完(主對話自己做);`npm run check` 全過、單元 31 檔 204 條全過、開發模式 e2e 155 過 25 略過(只在打包版跑);測試改兩處:保護按鈕名稱是「直接到 Threads 看原貼文」的一部分,改成完全比對;詳情圖片數量改成只數刊登者的圖(IG 標誌是圖片檔)。八種狀態截圖 `sandbox/detail-proposals/final3-impl/實作結果-八種狀態.png`(真試算表資料加六種假情境)。
- 本機打包版確認(2026-12-15):使用者用真試算表跑 `npm run generate`(讀到 763 列、上架 463 則、測試貼文 3 張圖產生)、`npm run preview` 實際點過詳情頁改版,回覆「都正常」。
- 需求 11 詳情右下角改發文日(使用者決定 2026-12-15,改單已同意:格式 `2026/12/15`、自助刊登用送出那天):主對話自己做;先失敗 5 條後通過;單元 206 過、check 全過、打包版全套 180 過(ERR-06 單獨重跑);文件同步產品規劃畫面資訊表、技術設計 `Listing`、`DetailText`。
- 上線前檢查(2026-12-15,含未提交改動):check 全過;套件漏洞中度 9 個都在 Nuxt 打包工具那串(原本就有,新加的 `sharp` 沒有);真試算表打包成功 40 秒(讀到 763 列、上架 462 則,測試列已不通過);打包檔沒有金鑰;手機與電腦各頁 200、詳情不存在 404;詳情頁的 console 錯誤是 Threads 嵌入自己的訊息;分享預覽標籤齊全、網域都是 popjio.com、預覽圖 1200×630、詳情 noindex 且不在 sitemap;詳情頁描述沿用全站預設(原本就有)。
- S4 詳情頁圖片與貼文分開(2026-12-15,使用者看真貼文嵌入後提出、選 A 加 B):有附貼文時 `DetailSelfPost` 改小標題、淡粉虛線框、縮圖點開放大(`<dialog>` 內沿用 `DetailGallery`,新增 `start` 參數),頁面在嵌入貼文前加「Threads 原貼文」;沒附貼文維持原樣;縮圖補 alt(E2E-04 抓到);表單圖片題加拍照建議(Chrome 改)。主對話自己做。
- S4 帳號分支(2026-12-15,使用者決定、改單三處已同意):表單在 Chrome 改成先問有沒有 Threads、分兩段必填;表單以線上為準,拿掉 `tools/form/` 與 UNIT-03;`你的 IG 帳號` 欄打包時跟 IG 帳號合併讀(UNIT-30 先失敗後通過);文件 operations 第 5 段改成記錄線上表單設定。主對話自己做。
- S7 送出(2026-12-15):第一個 commit `a43a88e`(使用者同意);GitHub Actions 變數 `FORM_URL_POST` 由主對話設定(使用者要求);待審清單兩筆測試資料使用者已刪。
- S8 回饋(2026-12-15):任務紀錄已記;寫回踩雷紀錄「Threads 嵌入時間是美西時間」(使用者同意);資安自動審查兩點判定表單流程碰不到、不改。專案設定 `autoMerge`,狀態先改 done 再推。
- 跟 dev 整合(2026-12-15,使用者同意):PR #31 跟 dev 的「列表卡片改版」衝突,照 /deliver 衝突做法從最新 dev 切 `feat/T-007-self-post-2`、把 T-007 壓成一份併入;發文日統一:卡片與詳情都讀 `postedOn`(自助刊登 = 送出表單那天),日期轉換改用 dev 的 `formatPostedOn`(拿掉重複的 `toSlashDate`);產品規劃畫面資訊表合併;卡片小方圖改放說明右邊 64px(排法 A,使用者看 A／B 對照圖選,`sandbox/card-thumb/卡片照片-AB對照.png`);測試配合新卡片:E2E-01 改看卡片帳號與發文日、詳情「自助刊登」標籤、資料檔收錄日 = 通過日期;UI-02 內距改 12+2;`tests/unit/rules/listing-card.test.ts` 補 `postedOn` 並加自助刊登用送出日一條。
- 重新送出(2026-12-15):第 4 次把關後使用者同意 commit;新分支 `feat/T-007-self-post-2` 推上去開新 PR、關掉 #31,CI 全過自動合併。
- S3 plan:作法 20 步;測試 UNIT、FORM、E2E、UI、SEO、ERR、MAN、DOC 八類。plan 審查:🔴 6 項、🟡 3 項,使用者決定全部照改、勾選框預先放好(2026-12-14),已改進 plan 與實作清單;使用者確認後 `approved`。

## 自己決定的事

陪跑,實作 agent 在回報裡列出的自己決定(2026-12-14),主對話看過同意:

- 第 6 步 UNIT-06:預期物件補上 `excerpt` 與 `postProblem: null`｜為什麼:`Listing` 必填、第 22 步多了欄位｜錯了的代價:無,只是補齊
- 第 10 步:「部分內容沒放上網站」那一行只在 N 大於 0 時出現｜為什麼:沒有問題時不多一行｜錯了的代價:改一行
- 第 12 步 ERR-03:用 `vi.mock('google-auth-library')` 給假權杖｜為什麼:測試不連 Google｜錯了的代價:無
- 第 17 步:範例待審清單多放「確認事項」欄｜為什麼:跟真表單欄位一致｜錯了的代價:無(程式不讀)
- 第 15 步:卡片小方圖先選 A(標籤那一列右邊 72×72,2026-12-14);跟 dev 卡片改版整合後改放說明右邊 64px(使用者看 A／B 對照圖重新選 A,2026-12-15)｜為什麼:新卡片左上已有類別圖示,原位置放不下｜使用者決定
- 第 22 步:詳情頁嵌入改成整理貼文與自助刊登共用一個 `<DetailEmbed v-if="links.post">`｜為什麼:照實作清單寫法兩個判斷會接在同一條鏈上｜錯了的代價:整理貼文的嵌入顯示若有差異,`tests/e2e/detail.spec.ts` 會抓到(已全過)

## 修改檔案

正式改動:

- [新增] `shared/constants/districts.ts` — 22 縣市的行政區清單
- [新增] `shared/constants/form.ts` — 表單題目、選項、檢查、送出後那段話、圖片上限
- [修改] `shared/constants/sheet.ts` — 待審清單分頁與欄位、跳過原因
- [修改] `shared/constants/listing.ts` — 說明與開頭一小段上限 100 → 200(使用者決定,2026-12-14;整理貼文與匯入 Muse 一起適用)
- [新增] `shared/rules/pending.ts` — 待審清單一列轉成刊登
- [修改] `shared/rules/parse.ts` — `images: []`、共用小函式匯出
- [修改] `shared/rules/publish.ts` — 讀通過的列、`attachImages`
- [修改] `shared/rules/summary.ts` — 圖片沒放上網站的清單
- [修改] `shared/types/listing.ts` — `ListingImage`、`images` 欄位、`pending`、`imageSkipped`
- [新增] `server/services/image-convert.ts` — 轉檔
- [新增] `server/services/self-images.ts` — 下載刊登者的圖
- [新增] `server/services/listings-build.ts` — 打包時整份資料的流程(從路由搬出)
- [修改] `server/services/sheet-source.ts` — 多讀待審清單
- [修改] `server/routes/data/listings.json.ts` — 改呼叫 `loadListingsBuild`
- [修改] `app/pages/[type]/index.vue` — 打包時一起登記圖片網址
- [新增] `server/routes/images/self/[file].ts` — 圖片
- [修改] `server/sample/sheet.json` — 待審清單範例
- [新增] `server/sample/images/SAMPLEIMG1.jpg`、`server/sample/images/SAMPLEIMG2.jpg`、`server/sample/images/BROKENIMG1.jpg` — 範例圖
- [刪除] `tools/form/build-form-script.ts` — 原本產生建表單的腳本;表單改以線上為準(2026-12-15)
- [修改] `app/components/listing/ListingCard.vue` — 卡片的第一張圖(跟 dev 卡片改版整合後放說明右邊 64px,2026-12-15)
- [修改] `tests/unit/rules/listing-card.test.ts` — 卡片假資料補 `postedOn`、自助刊登發文日用送出那天
- [修改] `shared/rules/listing-card.ts` — 卡片發文日改讀 `postedOn`(跟 dev 整合,2026-12-15)
- [修改] `docs/pitfalls.md` — 寫回「Threads 嵌入框的發文時間是美西時間」(S8,使用者同意)
- [修改] `app/components/detail/DetailSelfPost.vue`、[新增] `app/components/detail/DetailGallery.vue` — 詳情左右滑看圖;有附貼文時縮圖一排左右滑(沿用 `useHorizontalScroll`)、點開放大;不加框、不加小標題(2026-12-15)
- [修改] `app/pages/p/[id].vue` — 分享預覽圖、自助刊登有貼文時嵌入;卡片毛玻璃、帳號收進卡片底部(官方標誌,先跳離站提醒)、收錄日 11px(2026-12-15,所有詳情頁)
- [修改] `app/components/detail/DetailContact.vue` — 只留「看原貼文」(2026-12-15)
- [修改] `app/components/detail/DetailEmbed.vue` — 拿掉提醒行、貼文上蓋透明保護按鈕(2026-12-15)
- [新增] `app/components/common/BrandIcon.vue`、`public/brand/instagram-glyph.png` — Threads、IG 官方標誌(2026-12-15)
- [修改] `shared/rules/links.ts`、`shared/rules/detail.ts` — 聯絡按鈕只剩原貼文、新增 `accountLinks`、拿掉 `account`(2026-12-15)
- [修改] `shared/types/listing.ts`、`shared/rules/parse.ts`、`shared/rules/pending.ts`、`shared/rules/date.ts`、`shared/rules/detail.ts`、`app/pages/p/[id].vue` — 多存發文日 `postedOn`,詳情右下角改顯示 `YYYY/MM/DD`(需求 11,2026-12-15)
- [修改] `shared/rules/text.ts` — `checkSelfExcerpt`
- [修改] `.github/workflows/deploy.yml` — 表單網址
- [修改] `package.json`、`package-lock.json` — 加 `sharp`

測試、文件、展示:

- [不進這張] `.claude/launch.json` — 本機開發站啟動設定,不 commit(使用者決定,2026-12-15)

- [新增] `tests/unit/rules/pending.test.ts`、`tests/unit/server/image-convert.test.ts`、`tests/unit/server/self-images.test.ts`、`tests/unit/form.test.ts`(原 `form-script.test.ts`,只留選項對照)
- [修改] `tests/unit/rules/links.test.ts`(發文日:`tests/unit/rules/detail.test.ts`、`tests/unit/rules/pending.test.ts`、`tests/unit/rules/parse.test.ts`、`tests/unit/rules/publish.test.ts`)、`tests/unit/rules/detail.test.ts`、`tests/unit/rules/publish.test.ts`、`tests/unit/rules/summary.test.ts`、`tests/unit/rules/parse.test.ts`、`tests/unit/listing.test.ts`、`tests/unit/server/sheet-source.test.ts`、`tests/unit/deploy-config.test.ts`
- [新增] `tests/e2e/self-post.spec.ts`
- [修改] `tests/e2e/detail.spec.ts`、`tests/e2e/favorites.spec.ts`、`tests/e2e/listings.spec.ts`(刊登資料補 `images`、資料檔不含檔案代碼)
- [新增] `docs/operations.md`
- [修改] `tests/unit/rules/text.test.ts`、`tests/unit/rules/muse.test.ts` — 字數上限 200
- [修改] `docs/sheet.md`、`docs/tech-v1.md`、`docs/product.md`、`docs/architecture.md`、`shared/README.md`、`server/README.md`、`app/README.md`、`tests/README.md`

## 測試項目

### 單元(UNIT)

- [x] **UNIT-01** 行政區清單完整(表單下拉的前置)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Cannot find module` districts(主對話實作前))
  - 前置:`DISTRICTS`
  - 預期:22 個鍵剛好等於 `COUNTIES` 的代碼;總數 368;臺北市 12、新北市 29、連江縣 4;每個縣市內沒有重複
  - 判斷:`toEqual` 比鍵陣列、`toBe` 比數字
- [x] **UNIT-02** 表單選項對得到程式代碼(AC-2)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Cannot find module` form(主對話實作前))
  - 前置:`FORM_TYPE_CHOICES`、`FORM_SUBTYPE_CHOICES`
  - 預期:四個類型選項各對到一個 `LISTING_TYPES` 代碼且不重複;每個細項選項的代碼都在該入口的 `LISTING_SUBTYPES` 裡;招生 2、想學 2、空間 5、徵模特 0
  - 判斷:逐一 `toContain`、數量 `toBe`
- **UNIT-03**(已拿掉)產生的腳本內容(AC-3、AC-8)— 拿掉(2026-12-15 使用者決定表單以線上為準,沒有腳本可測;AC-3、AC-8 改由 FORM-02、FORM-07 等真表單實測)
  - 前置:`buildFormScript()` 的輸出
  - 預期:含送出後那段話全文;含 `requireSelectAtMost(3)`;帳號檢查的正規式對 `@ABC.Def`、`abc_def.1` 判合格,對 `.abc`、`abc.`、`a b`、31 個字判不合格;說明檢查的正規式對 9 字不合格、10 字合格、200 字合格、201 字不合格;22 個縣市都有自己的行政區段落;含 `setCollectEmail(true)`;不含「同意網站顯示」
  - 判斷:字串 `toContain`／`not.toContain`;正規式用 `new RegExp(...)` 實際比對
- [x] **UNIT-04** 待審清單欄位對照(AC-1)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Cannot find module '../../../shared/rules/pending'`)
  - 前置:只有標題列的待審清單,少「通過日期」一欄
  - 預期:`mapSheetTable` 回 `SHEET_FORMAT`,訊息含「待審清單缺必要欄位:通過日期」
  - 判斷:`toEqual` 比錯誤物件
- [x] **UNIT-05** 送出時間轉 id(AC-6)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Cannot find module '../../../shared/rules/pending'`)
  - 資料:`2026/12/11 下午 3:30:45`、`2026/12/11 上午 12:05:09`、`2026/12/11 下午 12:00:00`、`2026/12/11 15:30:45`、`2026-12-11 15:30:45`、`2026/2/30 15:30:45`、空白
  - 預期:`S-20261211-153045`、`S-20261211-000509`、`S-20261211-120000`、`S-20261211-153045`、`S-20261211-153045`、不合格、不合格
  - 判斷:`toBe`;不合格回 `null`
- [x] **UNIT-06** 合格的通過列轉成刊登(AC-2、AC-5)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Cannot find module '../../../shared/rules/pending'`)
  - 資料:時間戳記 `2026/12/11 下午 3:30:45`、類型「我想找老師或當學徒」、細項(想學)「想當學徒」、類別「美甲, 美睫」、縣市「臺北市」、行政區(臺北市)「大安區」、說明「想找美甲老師帶我入門,平日晚上可以」、Threads `@ABC.Def`、IG 空白、圖片空白、通過 `TRUE`、通過日期 `2026/12/12`;today `2026-12-14`
  - 預期:`{ id: 'S-20261211-153045', source: 'self', type: 'seeking', subtype: 'apprentice', categories: ['nail','lash'], county: 'taipei', district: '大安區', threads: 'abc.def', ig: null, permalink: null, fee: null, isOrg: false, listedAt: '2026-12-12', images: [] }`,`imageFileIds` 是 `[]`
  - 判斷:`toEqual` 整個物件
- [x] **UNIT-07** Threads、IG 都空白(AC-4)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Cannot find module '../../../shared/rules/pending'`)
  - 資料:同 UNIT-06,Threads、IG 都空白
  - 預期:跳過,原因「Threads 和 IG 帳號至少要填一個」
  - 判斷:`toEqual` 比 `skipped`
- [x] **UNIT-08** 說明含電話、網址、LINE、信箱、角括號(AC-4)— 自動(換行 3 次那筆拿掉:自助說明不限換行,改由 UNIT-26 測) — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Cannot find module '../../../shared/rules/pending'`)
  - 資料:說明分別為「歡迎來問 0912-345-678 平日都在」「看作品 https://a.com 歡迎詢問」「加賴:abc123 平日晚上都在」「信箱 me@example.com 歡迎來信」「<b>新手</b>美甲小班招生中」「第一行\n第二行\n第三行\n第四行還有字」
  - 預期:前五個原因「開頭一小段不能有網址、電話、LINE、信箱或角括號」,最後一個「開頭一小段最多換行 2 次」
  - 判斷:`toBe` 比原因文字
- [x] **UNIT-09** 細項、行政區對不上(規格:輸入)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Cannot find module '../../../shared/rules/pending'`)
  - 資料:類型「我在招生」但只有細項(空間)有值「時租」;縣市「臺北市」、行政區(臺北市)「板橋區」
  - 預期:前者「細項不在這個類型的清單」;後者「行政區不在這個縣市」;另一筆合格資料類型「我有空間或想找空間」、細項(空間)「整間出租」→ `type: 'space'`、`subtype: 'whole'`
  - 判斷:`toBe`
- [x] **UNIT-10** 通過日期壞掉或在未來(AC-2)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Cannot find module '../../../shared/rules/pending'`)
  - 資料:通過日期空白、`2026/13/01`、`2026/12/15`(today `2026-12-14`)
  - 預期:前兩個「通過日期格式不對(要 YYYY-MM-DD)」,第三個「通過日期在未來」
  - 判斷:`toBe`
- [x] **UNIT-11** 圖片格取檔案代碼(AC-10)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Cannot find module '../../../shared/rules/pending'`)
  - 資料:一個網址 `https://drive.google.com/open?id=1AbC_dEf-2`;三個網址用 `, ` 分開;六個合格網址;合格與 `https://evil.com/open?id=1AbCdEfGhIj` 混在一起
  - 預期:`['1AbC_dEf-2']`;三個代碼照原順序;只取前五個;只留合格的那個
  - 判斷:`toEqual`
- [x] **UNIT-12** 雲端硬碟網址解析(規格:安全)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Cannot find module '../../../shared/rules/pending'`)
  - 資料:`https://drive.google.com/open?id=1AbC_dEf-2`、`https://drive.google.com/file/d/1AbC_dEf-2/view`、`http://drive.google.com/open?id=1AbC_dEf-2`、`javascript:alert(1)`、空白
  - 預期:`['1AbC_dEf-2']`、`['1AbC_dEf-2']`、`[]`、`[]`、`[]`
  - 判斷:`toEqual`
- [x] **UNIT-13** 型別:`Listing` 有 `images`(AC-10)— 自動(型別檢查) — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;型別檢查:`npm run typecheck` 通過;先失敗:parse 的既有案例缺 `images`)
  - 判斷:`npm run typecheck` 通過;整理的貼文與自助刊登都帶 `images`
- [x] **UNIT-14** 總表照舊(迴歸)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:parse UNIT-11 缺 `images`)
  - 前置:`tests/unit/rules/parse.test.ts` 既有案例
  - 預期:全部通過,刊登多 `images: []`
  - 判斷:既有斷言不改,只補 `images: []`
- [x] **UNIT-15** 只放勾通過、沒退回的列(AC-1、AC-2)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`expected [] to deeply equal ['S-20261210-093000']`(待審清單還沒被讀))
  - 資料:待審清單 5 列:通過 `FALSE`;通過 `TRUE`;通過 `TRUE` 且退回原因「內容不符」;通過空白;只有通過 `FALSE`、其他全空(預先放好的勾選框)
  - 預期:只有第 2 列上架;`notActive` 算 3;第 5 列不算進 `read`
  - 判斷:`items.map(i => i.id)` `toEqual`、`summary.notActive` `toBe(3)`
- [x] **UNIT-16** 排除名單擋自助刊登(AC-7)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`expected [] to deeply equal ['S-20261210-093000']`(待審清單還沒被讀))
  - 資料:通過列 IG `Blocked.One`,排除名單 `@blocked.one`
  - 預期:不上架,`blocked` 算 1
  - 判斷:`toBe`
- [x] **UNIT-17** 排序、刪掉別列不改 id(AC-6)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`expected [] to deeply equal ['S-20261210-093000']`(待審清單還沒被讀))
  - 資料:同三列,原順序與倒過來、刪掉第一列各跑一次
  - 預期:同一列的 id 三次都一樣
  - 判斷:`toBe`
- [x] **UNIT-18** 同一秒送出兩則(規格:資料量)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`expected [] to deeply equal ['S-20261210-093000']`(待審清單還沒被讀))
  - 資料:兩列時間戳記相同、都通過
  - 預期:留第一列,第二列跳過「id 重複(同第 2 列)」,分頁「待審清單」
  - 判斷:`toEqual` 比 `skipped`
- [x] **UNIT-19** `attachImages`(AC-10)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`attachImages is not a function`)
  - 資料:一則自助刊登要三張圖,第 2 張下載失敗、第 1 張 1200×900、第 3 張 900×1200;另一則沒圖
  - 預期:那則 `images` 為 `[{ src: '/images/self/S-20261211-153045-1.jpg', width: 1200, height: 900 }, { src: '/images/self/S-20261211-153045-3.jpg', width: 900, height: 1200 }]`;另一則 `[]`;其他欄位不變
  - 判斷:`toEqual`
- [x] **UNIT-20** 執行摘要(AC-4)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`expected '…' to contain '部分內容沒放上網站 1 項'`)
  - 資料:待審清單跳過一列(第 3 列,原因「Threads 和 IG 帳號至少要填一個」)、圖片失敗一張(第 4 列第 2 張,「圖片不是圖片檔」)
  - 預期:跳過表格有一列 `| 待審清單 | 3 | S-… | Threads 和 IG 帳號至少要填一個 |`;多一行「部分內容沒放上網站 1 項」與表格,原因「第 2 張:圖片不是圖片檔」;摘要不含說明文字內容
  - 判斷:`toContain`;`not.toContain` 說明內容
- [x] **UNIT-21** 轉檔縮小、拿掉照片資訊(AC-10、AC-12)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Cannot find module '../../../server/services/image-convert'`;弄壞驗證(加 `withMetadata`)失敗 `expected Buffer[69,120,105,102…] to be undefined`,已還原)
  - 前置:`server/sample/images/SAMPLEIMG1.jpg`(2400×1800,寫入 GPS 緯度 25.0330、經度 121.5654);先斷言 `sharp(input).metadata()` 的 `exif` 有值
  - 預期:輸出是 JPEG,寬 1200、高 900;`sharp(output).metadata()` 的 `exif` 是 `undefined`;輸出位元組裡找不到 `Exif` 字樣
  - 判斷:`toBe`、`toBeUndefined`、`indexOf` 為 -1
  - 弄壞驗證:把 `convertImage` 改成 `.withMetadata()` 保留照片資訊,確認這條會失敗
- [x] **UNIT-22** 不是圖片(規格:錯誤)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Cannot find module '../../../server/services/image-convert'`)
  - 資料:`BROKENIMG1.jpg`(內容是文字)、0 位元組
  - 預期:`{ ok: false, reason: 'notImage' }`
  - 判斷:`toEqual`
- [x] **UNIT-23** 範例資料的圖片下載(AC-10)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Cannot find module '/server/services/self-images'`)
  - 資料:requests `[{ id: 'S-1', index: 1, fileId: 'SAMPLEIMG1', row: 2 }, { id: 'S-1', index: 2, fileId: 'NOPEIMG000', row: 2 }]`,source `sample`
  - 預期:`/images/self/S-1-1.jpg` 在 Map 裡;第 2 張進跳過,原因「第 2 張:圖片讀不到(檔案不存在)」
  - 判斷:`has`、`toEqual`
- [x] **UNIT-24** 範例資料有待審清單(AC-1)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Target cannot be null or undefined`(`rows.pending` 不存在))
  - 預期:`readSheet({ source: 'sample' })` 的 `rows.pending` 有 8 列,通過日期 `{{today-20}}` 換成實際日期
  - 判斷:`toHaveLength(8)`、日期 `toBe(addDays(today, -20))`
- [x] **UNIT-25** 部署設定帶表單網址(AC-1 入口)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`expected '…' to contain 'NUXT_PUBLIC_FORM_URL_POST: …'`)
  - 前置:`.github/workflows/deploy.yml`
  - 預期:打包步驟 `env` 有 `NUXT_PUBLIC_FORM_URL_POST: ${{ vars.FORM_URL_POST }}`;整份不含 `docs.google.com`、`forms.gle`
  - 判斷:`toContain`、`not.toContain`

- [x] **UNIT-26** 自助刊登說明 500 字、不限換行(規格:輸入)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`checkSelfExcerpt` 不存在)
  - 資料:500 字、501 字、9 字、`第一行\n第二行\n第三行\n第四行\n第五行還有字`、含 `0912-345-678` 的 20 字
  - 預期:`checkSelfExcerpt` 分別 `null`、`'selfExcerptLength'`、`'selfExcerptLength'`、`null`、`'excerptForbidden'`;`checkExcerpt`(整理貼文)對 201 字仍回 `'excerptLength'`、換行 3 次仍回 `'excerptLineBreaks'`
  - 判斷:`toBe`
- [x] **UNIT-27** 本人貼文網址(AC-13)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Cannot find module '../../../shared/rules/pending'`)
  - 資料:同 UNIT-06,Threads `@ABC.Def`、貼文網址 `https://www.threads.com/@abc.def/post/DAbc123`
  - 預期:`listing.permalink` 為 `https://www.threads.com/@abc.def/post/DAbc123`、`threads` 為 `abc.def`;沒有部分跳過
  - 判斷:`toBe`
- [x] **UNIT-28** 貼文不是本人或格式錯(AC-14)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Cannot find module '../../../shared/rules/pending'`)
  - 資料:Threads `abc.def`、貼文網址 `https://www.threads.com/@other.one/post/DAbc123`;另一列貼文網址 `https://evil.com/@abc.def/post/X`
  - 預期:兩列都上架、`permalink` 為 `null`;部分跳過原因分別「貼文:不是這個 Threads 帳號發的」「貼文:不是 Threads 貼文網址」
  - 判斷:`toEqual`
- [x] **UNIT-29** Threads 帳號沒填、只有貼文網址(AC-13)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Cannot find module '../../../shared/rules/pending'`)
  - 資料:Threads、IG 空白,貼文網址 `https://www.threads.net/@post.only/post/DXyz`
  - 預期:上架,`threads` 為 `post.only`,`permalink` 為該網址;不回 `noAccount`
  - 判斷:`toBe`

### 表單(FORM,真表單手動;試做 3)

- [x] **UNIT-30** 只有 IG 的人填「你的 IG 帳號」(AC-2、帳號分支)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 205 條全過(2026-12-15);來源:範例資料;先失敗:拿掉合併讀那行後 2 條失敗「Threads 空白、你的 IG 帳號有填 → 上架」「格式不對一樣擋」)
  - 資料:Threads、IG 空白,「你的 IG 帳號」填 `@Only_IG`;另一筆填 `a b`
  - 預期:第一筆上架、IG 是 `only_ig`;第二筆跳過,原因「IG 帳號格式不對」;欄位對照有「你的 IG 帳號」且非必要欄
  - 判斷:`toBe`、`toEqual`
- [x] **FORM-01** 合格送出進待審清單(AC-1)— ✅ 佐證:2026-12-14 用 Chrome 填(招生、課程、美甲、臺北市、大安區、`@ABC.Def`、附 1 張圖)→ 待審清單第 3 列,時間戳記 `2026/12/14 下午 2:01:16`,通過欄 `FALSE`(來源:試算表連接器讀值)— 手動
  - 步驟:用真表單填一張合格的(招生、課程、美甲、臺北市、大安區、說明 20 字、Threads `popjio.test`)送出
  - 預期:待審清單多一列,時間戳記、各欄有值;通過欄是沒勾的勾選框
  - 判斷:截圖待審清單那列
- [x] **FORM-02** 類別勾 4 個(AC-3)— ✅ 佐證:2026-12-15 用 Chrome 重測真表單(來源:真表單):勾到第 4 個馬上顯示「請選 1 到 3 個類別」,截圖 `sandbox/form-check/FORM-02-類別勾4個.jpg`(2026-12-14 第一次測也是同樣結果)— 手動
  - 預期:表單顯示「請選 1 到 3 個類別」,不能送出
  - 判斷:截圖
- [x] **FORM-03** 類型分支(規格:輸入)— 手動 — ✅ 佐證:2026-12-15 用 Chrome 重驗(來源:真表單,沒送出,草稿已清除):招生只剩「課程」「體驗課」(截圖);徵模特直接跳到類別、想學只有想找老師／想當學徒、空間五種(2026-12-14 已驗)
  - 步驟:四種類型各選一次
  - 預期:招生出現課程、體驗課;想學出現想找老師、想當學徒;空間出現五種;徵模特直接跳到類別
  - 判斷:截圖四張
- [x] **FORM-04** 縣市分支(規格:輸入)— ✅ 佐證:臺北市 12 個、連江縣 4 個,不選可以繼續— 手動
  - 步驟:選臺北市、連江縣
  - 預期:行政區下拉只有那個縣市的(臺北市 12 個、連江縣 4 個),可以不選
  - 判斷:截圖
- [x] **FORM-05** 帳號格式(規格:輸入、AC-5)— 手動 — ✅ 佐證:`a b` 顯示「只要填帳號名稱,例如 popjio.tw」(2026-12-14 Chrome 截圖);`abc.` 擋下、`@ABC.Def` 可送出(試做 3);來源:真表單
  - 資料:`@ABC.Def`、`abc.`、`a b`
  - 預期:第一個可以送出;後兩個顯示「只要填帳號名稱,例如 popjio.tw」
  - 判斷:截圖
- [x] **FORM-06** 說明字數(規格:輸入)— 手動 — ✅ 佐證:2026-12-15 用 Chrome 實測(來源:真表單,沒送出,草稿已清除):9 字、501 字(50 字一段打 10 次再加 1 字)都顯示「說明要 10 到 500 字」;500 字(498 字加 2 個換行)可以繼續到下一段
  - 資料:9 字、501 字、500 字(含換行)
  - 預期:9 字、501 字都顯示「說明要 10 到 500 字」;500 字含換行可以繼續(上限 2026-12-14 使用者決定放寬到 500、不限換行)
  - 判斷:截圖
- [x] **FORM-07** 送出後那段話(AC-8)— ✅ 佐證:2026-12-15 帳號分支改版後用 Chrome 重測(來源:真表單,送出一筆說明「測試刪除用,請勿通過」、Threads 帳號 `popjio.test`、沒勾通過):送出後顯示「收到了。我們看過後才會上架,通常在下次更新(每週一)時出現;沒有上架代表不符合刊登規範。」跟 `docs/product.md:195` 逐字相同,截圖 `sandbox/form-check/FORM-07-送出後.jpg`;這筆要從待審清單刪掉 — 手動
  - 預期:送出後看到「收到了。我們看過後才會上架,通常在下次更新(每週一)時出現;沒有上架代表不符合刊登規範。」
  - 判斷:截圖,逐字對照產品規劃
- [x] **FORM-08** 上傳多張圖片(AC-10、規格:隱私)— 手動 — ✅ 佐證:2026-12-15 真表單送出一筆(來源:真表單與真試算表,說明寫「測試刊登,請勿通過」、沒勾通過):選 6 張時第 6 張被擋(使用者操作回報),留 3 張送出;待審清單新的一列「圖片」是三個 `https://drive.google.com/open?id=…` 用「, 」分開,`parseDriveFileIds` 實跑拆出 3 個檔案代碼;「電子郵件地址」有填表人信箱;「你的 IG 帳號」空白、「你有 Threads 帳號嗎?」是「有」、「通過」是 FALSE;上傳題設定與要登入 Google 見 2026-12-14
  - 步驟:登入 Google、上傳三張 jpg、送出;再試上傳第 6 張
  - 預期:打開表單就要求登入;第 6 張傳不上去;待審清單「圖片」欄是三個雲端硬碟網址用逗號分開;檔案在表單的上傳資料夾;「電子郵件地址」欄有填表人的信箱
  - 判斷:截圖
- [x] **FORM-09** 表單擋不到的(AC-4、AC-9)— ✅ 佐證:說明含電話照樣送出(待審清單第 4 列,2026-12-14),由打包擋;兩個帳號空白在 2026-12-15 改帳號分支後表單就送不出去(見 FORM-10)— 手動
  - 資料:Threads、IG 都空白;說明寫「歡迎來問 0912-345-678 平日都在」
  - 預期:表單照樣送得出去(記成「表單做不到,由打包擋」寫進技術設計)
  - 判斷:截圖

### 打包後的網站(E2E,範例資料)

- [x] **FORM-10** 帳號分支(AC-4、需求 1)— 手動 — ✅ 佐證:2026-12-15 用 Chrome 實測真表單(沒送出,草稿已清除):選「有」→ 區段「Threads 帳號」,空白顯示「這是必填問題」、填 `https://www.threads.com/@abc` 顯示「只要填帳號名稱,例如 @popjio_studio」、填 `@popjio_studio` 直接跳到「圖片與確認」(不經 IG 那段);選「沒有,只有 IG」→ 區段「IG 帳號」,「你的 IG 帳號」空白顯示「這是必填問題」、填好到「圖片與確認」;來源:真表單
  - 預期:兩條路線帳號都必填、格式錯擋下、有 Threads 的人不會被要求填 IG
  - 判斷:頁面文字
  - 補驗(2026-12-15):貼文網址題原本存成「相符項目數」(整串要對上),帶 `?xmt=AQGz` 的網址被擋;改成「包含」後同一串可以繼續,不帶查詢字串的也照樣可以
- [x] **E2E-01** 通過的自助刊登出現在網站(AC-2)— 自動 — ✅ 通過(佐證:打包版 `npm run test:e2e` 179 過、ACT-02 單獨重跑 3 次通過(2026-12-15,跟 dev 整合後,tree:e1b3a5f);來源:範例資料;先失敗:第一次寫時找不到卡片;整合後改斷言)
  - 預期:資料檔那則收錄日 = 通過日期(20 天前);`/model` 卡片底部有 `@abc.def` 和發文日 `2026/10/01`;詳情有「自助刊登」標籤,右下角 `2026/10/01`
  - 判斷:`toBe`、`toContainText`、`toHaveText`
- [x] **E2E-02** 沒通過、退回、排除名單、不合格的都不在網站(AC-1、AC-4、AC-7)— 自動 — ✅ 通過(佐證:打包版 `npm run test:e2e` 176 過 0 略過 0 失敗(2026-12-14,審查照改後);來源:範例資料;一寫就過(資料沒這幾列),補「含 `S-20261001-101500`」對照斷言後先失敗)
  - 預期:`/data/listings.json` 的 id 不含範例待審清單第 3、6、7、8 列的 id(沒勾通過、退回、排除名單、說明含電話);整份不含範例「電子郵件地址」欄的值 `self.sample@example.com`
  - 判斷:`not.toContain` 每個 id 與信箱
- [x] **E2E-03** 帳號 `@ABC.Def` 顯示 `abc.def`(AC-5)— 自動 — ✅ 通過(佐證:打包版 `npm run test:e2e` 176 過 0 略過 0 失敗(2026-12-14,審查照改後);來源:範例資料;先失敗:找不到元素)
  - 前置:範例待審清單第 4 列 Threads 填 `@ABC.Def`
  - 預期:詳情帳號顯示 `@abc.def`;Threads 按鈕連結 `https://www.threads.com/@abc.def`
  - 判斷:`toHaveText`、`toHaveAttribute('href', …)`
- [x] **E2E-04** 有圖的卡片與詳情(AC-10)— 自動 — ✅ 通過(佐證:打包版 `npm run test:e2e` 176 過 0 略過 0 失敗(2026-12-14,審查照改後);來源:範例資料;先失敗:數量不對;第 4 列補「卡片要存在」斷言後先失敗;卡片段 UI 定 A 後通過)
  - 前置:範例待審清單第 5 列(找空間、兩張圖)、第 9 列(一張圖)、第 4 列(沒圖)
  - 預期:第 5 列卡片只有一張 `img`,`src` 為 `/images/self/<id>-1.jpg`;詳情有兩張 `img`(`-1.jpg`、`-2.jpg`),顯示「1 / 2」;第 9 列詳情一張、沒有「1 / 1」與上一張下一張按鈕;第 4 列卡片與詳情沒有 `img`;每張 `naturalWidth` 大於 0、`alt` 含「刊登者提供的圖片」
  - 判斷:`toHaveCount`、`toHaveAttribute`、`evaluate(img => img.naturalWidth)` 大於 0
- [x] **E2E-05** 網站上的圖是縮過的 JPEG、沒有照片資訊(AC-10、AC-12)— 自動 — ✅ 通過(佐證:打包版 `npm run test:e2e` 176 過 0 略過 0 失敗(2026-12-14,審查照改後);來源:範例資料;先失敗:找不到圖片)
  - 步驟:`request.get('/images/self/<第 5 列 id>-1.jpg')`
  - 預期:`content-type` 是 `image/jpeg`;內容小於原檔 `SAMPLEIMG1.jpg`;用 `sharp` 讀寬 1200;內容找不到 `Exif` 字樣
  - 判斷:`toBe`、`toBeLessThan`、`indexOf` 為 -1
- [x] **E2E-06** 圖片壞掉那則照常上架(規格:錯誤)— 自動 — ✅ 通過(佐證:打包版 `npm run test:e2e` 176 過 0 略過 0 失敗(2026-12-14,審查照改後);來源:範例資料;先失敗:找不到元素)
  - 前置:範例待審清單第 2 列(只附 `BROKENIMG1`)
  - 預期:那則有上架,卡片與詳情沒有 `img`;`/images/self/<那個 id>-1.jpg` 回 404
  - 判斷:`toHaveCount(0)`、`status()` `toBe(404)`

- [x] **E2E-07** 自助刊登嵌入本人貼文(AC-13)— 自動 — ✅ 通過(佐證:打包版 `npm run test:e2e` 176 過 0 略過 0 失敗(2026-12-14,審查照改後);來源:範例資料;先失敗:找不到嵌入)
  - 前置:範例待審清單第 9 列貼文網址 `https://www.threads.com/@self.learn/post/SELFPOST1`;Threads 用 `tests/e2e/helpers/threads.ts` 攔截
  - 預期:詳情有 `section.self`(說明與圖)且下方有嵌入框;主按鈕「看原貼文,在 Threads 聯絡對方」的 `href` 是那則貼文網址(2026-12-15 按鈕改名)
  - 判斷:`toBeVisible`、`toHaveAttribute('href', …)`
- [x] **E2E-08** 貼文不是本人時不嵌入(AC-14)— 自動 — ✅ 通過(佐證:打包版 `npm run test:e2e` 176 過 0 略過 0 失敗(2026-12-14,審查照改後);來源:範例資料;先失敗:數量不對)
  - 前置:範例待審清單第 5 列貼文網址 `https://www.threads.com/@someone.else/post/SELFPOST2`(Threads 帳號 `self.space`)
  - 預期:那則有上架;詳情沒有嵌入框;沒有「看原貼文,在 Threads 聯絡對方」、沒有聯絡按鈕;卡片底部「Threads 帳號 self.space」連到 Threads 帳號頁(2026-12-15 改)
  - 判斷:`toHaveCount(0)`、`toHaveAttribute('href', 'https://www.threads.com/@self.space')`

### 畫面(UI)

- [x] **UI-01** 卡片排法給使用者選(AC-10)— 手動 — ✅ 佐證:2026-12-14 A、B 各三種寬度截圖,使用者選 A;2026-12-15 跟 dev 卡片改版整合後重做 A(說明右邊 64px)、B(取代類別圖示)對照圖 `sandbox/card-thumb/卡片照片-AB對照.png`,使用者選 A
- [x] **UI-02** 有圖的卡片不跑版(AC-10)— 自動 — ✅ 通過(佐證:打包版 `npm run test:e2e` 179 過、ACT-02 單獨重跑 3 次通過(2026-12-15,跟 dev 整合後,tree:e1b3a5f);來源:範例資料;先失敗:3 failed(卡片沒 img);整合後內距改 12+2)
  - 預期:375、768、1280 寬,有圖跟沒圖的卡片同寬(差 ≤ 1);圖左邊 ≥ 卡片左邊、右邊 ≤ 卡片右邊 − 14(內距 12 + 邊框 2)
- [x] **UI-03** 詳情圖片不跑版(AC-10)— 自動 — ✅ 通過(佐證:打包版 `npm run test:e2e` 176 過 0 略過 0 失敗(2026-12-14,審查照改後);來源:範例資料;先失敗:找不到元素)
  - 前置:手機 375 打開第 5 列那則
  - 預期:一次只看到一張(圖寬等於圖片區寬,差 1 像素內);頁面沒有橫向捲動(`document.documentElement.scrollWidth` ≤ `clientWidth`)
  - 判斷:`boundingBox()`、`evaluate`
- [x] **UI-04** 詳情換張(AC-10)— 自動 — ✅ 通過(佐證:打包版 `npm run test:e2e` 176 過 0 略過 0 失敗(2026-12-14,審查照改後);來源:範例資料;先失敗:點「下一張」逾時)
  - 前置:電腦 1280 打開第 5 列那則
  - 步驟:1. 按「下一張」 2. 按「上一張」 3. 用 Tab 移到「下一張」按 Enter
  - 預期:1. 顯示「2 / 2」,第二張在圖片區內 2. 回到「1 / 2」 3. 顯示「2 / 2」
  - 判斷:`toHaveText`、`toBeInViewport`

### 分享預覽(SEO)

- [x] **UI-05** 有附貼文:分段標題、縮圖、點圖放大(AC-10、AC-13,使用者決定 2026-12-15)— 自動 — ✅ 通過(佐證:開發模式 `npm run test:e2e:dev -- tests/e2e/self-post.spec.ts tests/e2e/detail.spec.ts` 36 過 8 略過(2026-12-15);截圖 `sandbox/detail-proposals/改後-有附貼文.png`、`改後-點圖放大.png`;來源:範例資料第 9 列;先失敗:`getByRole('heading', { name: '刊登者附的圖片與說明' })` element(s) not found)
  - 預期:手機 375 看到兩個小標題;沒有大圖輪播;「放大第 1 張圖」是正方形、寬小於 120;點了開出「刊登者附的圖片」對話框、圖片看得到;Esc 關掉
- [x] **UI-06** 沒附貼文:維持原本的大圖左右滑(使用者決定 2026-12-15)— 自動 — ✅ 佐證:通過(同上;截圖 `改後-沒附貼文.png`;來源:範例資料第 5 列;回歸測試,現況本來就是這樣,一寫就過屬預期)
  - 預期:大圖輪播 2 張;沒有兩個小標題;沒有縮圖按鈕
- [x] **ACT-11** 點嵌入的貼文也先跳離站提醒(AC-15,使用者決定,2026-12-15)— 自動 — ✅ 通過(佐證:開發模式 `npm run test:e2e:dev` 155 過 25 略過(2026-12-15);來源:範例資料 SAMPLE01;先失敗:改元件前開發模式跑過,保護按鈕找不到)
  - 預期:保護按鈕「到 Threads 看原貼文」蓋滿嵌入框;點貼文正中間跳離站提醒、沒開新分頁;按「我知道了,前往」開原貼文
- [x] **UI-13** 卡片底部帳號與離站提醒(AC-15)— 自動 — ✅ 通過(佐證:打包版 `npm run test:e2e` 179 過、ERR-06 單獨重跑通過、0 略過(2026-12-15);沿用 `tests/e2e/detail.spec.ts` UI-04(兩個帳號連結含官方標誌、聯絡區只剩一顆)、ACT-04、ACT-05(點卡片底部帳號先跳提醒)、`tests/e2e/self-post.spec.ts` E2E-03、E2E-08;來源:範例資料;先失敗:改元件前開發模式 10 條失敗,含這幾條)
  - 預期:整理的貼文與自助刊登都在卡片底部顯示帳號與官方標誌,連結名稱「Threads 帳號 …」「IG 帳號 …」;今天第一次點帳號先跳離站提醒
- [x] **UNIT-31** 詳情右下角是發文日(AC-16,使用者決定 2026-12-15)— 自動 — ✅ 通過(佐證:`npm run test:unit` 31 檔 206 條全過(2026-12-15);來源:測試資料;先失敗:`expected undefined to be '2026/12/08'`、pending 與 parse 少了 `postedOn`)
  - 預期:`describeDetail` 回 `postedOn: '2026/12/08'`、沒有 `ago`;月日補 0;整理的貼文 `postedOn` = 收錄日;自助刊登 `postedOn` = 送出時間的日期(送出 12/11、通過 12/12 → `2026-12-11`)
- [x] **UI-14** 詳情右下角顯示發文日(AC-16)— 自動 — ✅ 通過(佐證:打包版 `npm run test:e2e` 179 過、ACT-02 單獨重跑 3 次通過(2026-12-15,跟 dev 整合後,tree:e1b3a5f);UI-01(整理的貼文顯示昨天的 `YYYY/MM/DD`、沒有「天前收錄」)、E2E-01(自助刊登詳情 `2026/10/01` = 送出那天,不是通過日);真資料截圖 `sandbox/detail-proposals/final3-impl/詳情-發文日.png`,整理貼文 Dfl66KqjxfG 顯示 2026/11/11,用貼文代碼換算是台北 2026-11-11 15:14,一致)
  - 預期:整理的貼文右下角是收錄日的 `YYYY/MM/DD`;自助刊登是送出表單那天;整合後列表卡片也顯示同一個發文日
- [x] **UI-12** 自助刊登 5 張縮圖一排左右滑(使用者決定,2026-12-15)— 自動,只在打包版 — ✅ 通過(佐證:打包版 `npm run test:e2e` 179 過 1 失敗(ERR-06 舊的偶發問題,單獨重跑通過)0 略過(2026-12-15);單獨跑 UI-12 也通過;來源:範例資料加 5 張圖的假刊登;先失敗:改元件前開發模式跑過,縮圖會換行)
  - 預期:5 張同一列、可橫向捲、沒有捲軸;電腦按住拖曳會捲、放開不開放大;單純點第 5 張開放大、顯示「5 / 5」
- [x] **SEO-01** 有圖那則的分享預覽圖(AC-11)— 自動,只在打包版 — ✅ 通過(佐證:打包版 `npm run test:e2e` 176 過 0 略過 0 失敗(2026-12-14,審查照改後);來源:範例資料;打包版才跑(`buildOnly`):有圖那則 og:image `https://popjio.com/images/self/S-20261001-110000-1.jpg`、沒圖 `/og.png`)
  - 前置:讀打包產物 `.output/public/p/<第 5 列 id>.html`
  - 預期:`og:image` 是 `https://popjio.com/images/self/<id>-1.jpg`;沒圖那則(第 4 列)的 `og:image` 是全站的 `https://popjio.com/og.png`
  - 判斷:`toBe`
- [ ] **SEO-02** 真的分享到 Threads、LINE(AC-11)— 手動,上線後
  - 預期:有圖那則的預覽圖是第一張;平台會快取舊預覽,第一次貼就要用新網址
  - 判斷:截圖

### 異常與邊界(ERR)

- [ ] **ERR-01** 待審清單分頁不存在(規格:錯誤)— 自動 — 自動部分 ✅ 通過(空表 → `SHEET_FORMAT`「待審清單沒有標題列」;佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`mapBoth is not a function`(後改名 `mapSheets`);真 Google 缺分頁 HTTP 400 未實測,見下方說明);真 Google 缺分頁 HTTP 400 未實測:要用金鑰在本機讀真試算表,等使用者跑 MAN-01 時一起做;測不到(使用者決定不測,2026-12-15):只有營運者把分頁改名才會發生,真 Google 缺分頁不實測
  - 前置:`mapBoth` 的待審清單傳空表;真 Google 讀不存在的分頁由 MAN-02 前在本機實測一次(暫時把分頁名稱改掉跑 `npm run dev`)
  - 預期:空表 → `SHEET_FORMAT`,訊息「待審清單沒有標題列」;真 Google → 打包失敗,摘要「讀不到試算表(HTTP 400)」
  - 判斷:`toEqual`
- [x] **ERR-02** 說明與帳號照純文字顯示(規格:安全)— 自動 — ✅ 通過(佐證:打包版 `npm run test:e2e` 176 過 0 略過 0 失敗(2026-12-14,審查照改後);來源:範例資料;沿用既有 `tests/e2e/detail.spec.ts` ERR-05,照舊通過)
  - 前置:沿用 `tests/e2e/detail.spec.ts` ERR-05
  - 預期:照舊通過
  - 判斷:既有斷言
- [x] **ERR-03** 雲端硬碟回錯誤或逾時(規格:錯誤)— 自動 — ✅ 通過(佐證:`npx vitest run` 31 檔 208 條全過(2026-12-14,審查照改後);來源:範例資料;先失敗:`Cannot find module '/server/services/self-images'`)
  - 前置:`loadSelfImages` 傳入假的 `fetch`:一張回 HTTP 403、一張超過 10 MB(`content-length: 20000000`)、一張丟 `TimeoutError`
  - 預期:三張都進跳過,原因分別「第 1 張:圖片讀不到(HTTP 403)」「第 2 張:圖片超過 10 MB」「第 3 張:圖片讀不到(TimeoutError)」;不丟例外;訊息不含金鑰
  - 判斷:`toEqual`
- [x] **ERR-04** 圖片網址亂打(規格:安全)— 自動 — ✅ 通過(佐證:打包版 `npm run test:e2e` 176 過 0 略過 0 失敗(2026-12-14,審查照改後);來源:範例資料;一寫就過(路由沒寫時本來就 404);多層防護,弄壞驗證:拿掉檔名檢查照樣 404,證明擋下的是「只回打包時轉好的圖」那層,檔名檢查是多一層)
  - 步驟:開 `/images/self/..%2F..%2Fnuxt.config.ts`、`/images/self/S-NOPE.jpg`、`/images/self/S-20261001-110000-9.jpg`
  - 預期:都是 404
  - 判斷:`status()` `toBe(404)`

### 上線與文件(MAN、DOC)

- [x] **MAN-01** 本機用真試算表跑完整一次(AC-1、AC-2、AC-10)— 手動 — ✅ 佐證:2026-12-15 使用者在本機用真試算表跑 `npm run generate`(來源:真試算表與真雲端硬碟):待審清單只勾通過第 5 列 → 資料檔自助刊登 1 則 `S-20261215-002201`(徵模特、美甲、嘉義市、Threads `popjio_studio`、收錄日 2026-12-15),沒勾的第 2～4 列不在網站;3 張圖下載成 `/images/self/S-20261215-002201-1～3.jpg`,長邊 1200(1200×800、1200×800、1200×1200),檔內沒有 Exif、GPS;打包版預覽 `/model` 卡片有小方圖、`/p/S-20261215-002201` 詳情頁 1/3 可左右滑(截圖);總表照常 463 則上架、跳過 4 列(既有資料問題,不是這張單造成)
  - 補驗真貼文嵌入(AC-13,2026-12-15):第 5 列改成 Threads 帳號 `@anna00068`、貼文網址取總表一則她發的貼文並加上 `?xmt=AQGzTest`,重跑打包 → 資料檔 `permalink` 是去掉查詢字串的 `https://www.threads.com/@anna00068/post/Dfmk9bXEhKL`;打包版詳情頁在說明下方嵌入那則真貼文(截圖),「看原貼文,在 Threads 聯絡對方」連到同一網址、「對方的 Threads」連到帳號頁
  - 前置:`.env` 的真試算表;FORM-08 那筆
  - 步驟:勾通過、填今天 → `npm run dev` 打開 `/<類型>`
  - 預期:那則出現、三張圖都看得到、收錄日是今天;執行輸出的摘要沒有那列的跳過
  - 判斷:截圖
- [ ] **MAN-02** 正式站與預覽站的打包讀得到待審清單(規格:錯誤)— 手動,合併後
  - 預期:預覽站的「更新網站」成功,執行摘要的讀到列數含待審清單
  - 判斷:Actions 執行摘要截圖
- [ ] **MAN-03** 「收錄與下架」頁出現「填寫刊登表單」(AC-1 入口)— 手動,合併後
  - 前置:GitHub Actions 變數 `FORM_URL_POST` 設好
  - 預期:預覽站 `/about` 有按鈕,點了在新分頁開表單
  - 判斷:截圖
- [x] **DOC-01** `docs/operations.md` 有四段(需求 6)— 手動 — ✅ 佐證:審核、疑似詐騙(排除名單)、下架、改了沒出現各一段,另有重建表單、共用上傳資料夾、上線順序
  - 預期:審核步驟、退回原因、怎麼加排除名單、「改了沒出現」怎麼查各一段,另有重建表單與共用上傳資料夾
  - 判斷:對照單上需求 6
- [x] **DOC-02** 技術設計寫進試做 3 結果(AC-9)— 手動 — ✅ 佐證:`docs/tech-v1.md`「要先試做」第三列結果寫 2026-12-14 與擋得到／擋不到清單
  - 預期:`docs/tech-v1.md`「要先試做」第三列「結果」有日期與做得到／做不到的清單
  - 判斷:讀檔

### 防呆對照

- 輸入(說明字數、換行、帳號格式、行政區):表單先擋(FORM-04～06),打包再擋一次(UNIT-08、UNIT-09)
- 輸入(類別最多 3 個):表單擋(FORM-02),打包沿用 `parseCategories`(UNIT-06)
- 輸入(圖片最多 5 張、每張 10 MB、只收圖片):表單上傳題設定(FORM-08);打包只取前 5 個網址(UNIT-11)、超過 10 MB 或不是圖片就不放那張(UNIT-22、ERR-03、E2E-06)
- 資料量(同一秒兩則):UNIT-18
- 狀態與流程(待審 → 通過／退回):UNIT-15
- 錯誤(不合格的列、圖片失敗列在摘要):UNIT-20、E2E-06;分頁不存在 ERR-01
- 權限(待審清單只有營運者看):試算表不共用、不發佈(`docs/operations.md`),資料檔不含內部欄位與檔案代碼(`tests/e2e/listings.spec.ts`)
- 安全(不收網址電話 LINE 信箱、圖片網址只認雲端硬碟、圖片路由只認合格檔名):UNIT-08、UNIT-12、ERR-04
- 隱私(要登入、信箱只在待審清單、拿掉拍攝地點):FORM-08、UNIT-03、E2E-02、UNIT-21、E2E-05
- 搜尋與分享:SEO-01、SEO-02;詳情頁 noindex 沿用 `tests/e2e/detail.spec.ts`

## 測試結果

結果直接勾在上方測試項目。驗證版本:tree:e1b3a5f40d59ad3c3a3a01b104fddf2fc86581a2(2026-12-15 跟最新 dev 整合後;單元 32 檔 213 過、check 全過、打包版全套 179 過,ACT-02 單獨重跑 3 次都過)))。

## 驗收把關

第 1 次把關(2026-12-15,派 `acceptance-reviewer`;依據:plan 審查出現過 🔴、審查後改過單和 plan、實作有自己決定的事)。把關版本 tree:992239defa3f12d30728dfa51164afcd31c66715。

結論:有待確認的。有四條驗收條件還不能標達成:兩條是上線或合併後才能測(AC-1 表單入口按鈕、AC-11 真的分享出去),兩條是表單手動測試的佐證沒有日期、來源或截圖檔(AC-3、AC-8)。其他十條都有測試、有勾,佐證也對得上。

| 驗收條件 | 第一段(只看單和改動) | 結果 | 對應測試 | 改在哪 | 說明 |
|---|---|---|---|---|---|
| AC-1 | 不適用 | ⚠️ 待確認 | UNIT-04、UNIT-15、UNIT-24、UNIT-25、FORM-01、E2E-02、MAN-01、MAN-03 | `shared/rules/publish.ts`、`server/services/sheet-source.ts`、`.github/workflows/deploy.yml` | 主要行為已經證明:FORM-01 真表單送出後,待審清單第 3 列出現、通過欄是 FALSE;MAN-01 用真試算表打包,沒勾通過的列不在網站上。還差 MAN-03 沒勾(合併後到 `/about` 確認有「填寫刊登表單」按鈕)。 |
| AC-2 | 不適用 | ✅ 達成 | UNIT-02、UNIT-06、UNIT-10、UNIT-15、UNIT-30、E2E-01、MAN-01 | `shared/rules/pending.ts`、`shared/rules/publish.ts` | E2E-01 確認卡片有「自助刊登」,收錄日是通過日期(20 天前);MAN-01 用真資料打包,收錄日 2026-12-15 等於填的通過日期。 |
| AC-3 | 不適用 | ⚠️ 待確認 | FORM-02 | 線上 Google 表單(程式不管) | 佐證只寫「顯示『請選 1 到 3 個類別』(截圖)」,沒有日期和來源;截圖在 `sandbox/` 裡找不到,沒辦法打開核對。補上:在 `plan/T-007-plan.md:302` 寫明測試日期、「來源:真表單」和截圖路徑。 |
| AC-4 | 不適用 | ✅ 達成 | UNIT-07、UNIT-08、UNIT-20、FORM-09、FORM-10、E2E-02 | `shared/rules/pending.ts`、`shared/rules/text.ts`、`shared/rules/summary.ts` | 四段串起來:FORM-09 證明說明有電話時表單照樣送得出去;UNIT-08(`tests/unit/rules/pending.test.ts:138`)證明會被判成禁止內容;UNIT-20(`tests/unit/rules/summary.test.ts:42`)證明被跳過的列和原因會寫進執行摘要;E2E-02 證明範例第 8 列(有電話)不在資料檔。小落差:摘要寫的原因是「開頭一小段不能有…」(`shared/constants/sheet.ts:94`),表單上這題叫「說明」,營運者看了可能對不上是哪一格。 |
| AC-5 | 不適用 | ✅ 達成 | UNIT-06、FORM-05、E2E-03 | `shared/rules/pending.ts` | E2E-03 確認詳情顯示 `@abc.def`,連結是 `https://www.threads.com/@abc.def`。 |
| AC-6 | 不適用 | ✅ 達成 | UNIT-05、UNIT-17 | `shared/rules/pending.ts` | UNIT-17(`tests/unit/rules/publish.test.ts:249`)把列排成原順序、倒過來、刪掉第一列各跑一次,同一列的 id 三次都一樣。 |
| AC-7 | 不適用 | ✅ 達成 | UNIT-16、E2E-02 | `shared/rules/publish.ts` | UNIT-16(`tests/unit/rules/publish.test.ts:240`)用 `Blocked.One` 對排除名單 `@blocked.one`,結果沒上架。 |
| AC-8 | 不適用 | ⚠️ 待確認 | FORM-07 | 線上 Google 表單 | 佐證只寫「送出後頁面文字逐字相同」,沒有日期、來源、截圖。12-15 表單改成帳號分支以後,也沒有重新確認送出後的那段話。補上:在 `plan/T-007-plan.md:321` 附截圖路徑或日期加來源。 |
| AC-9 | 不適用 | ✅ 達成 | FORM-09、DOC-02 | `docs/tech-v1.md:411` | 試做 3 那一列寫了日期、擋得到和擋不到的清單,12-15 帳號分支也補上了。小問題:同一格還寫「表單由 `tools/form/build-form-script.ts` 產生」,這個檔 12-15 已經刪掉,文字過時了。 |
| AC-10 | 不適用 | ✅ 達成 | UNIT-11、UNIT-13、UNIT-19、UNIT-21、UNIT-23、FORM-08、E2E-04、E2E-05、UI-01～UI-05、MAN-01 | `app/components/listing/ListingCard.vue`、`app/components/detail/DetailGallery.vue`、`app/components/detail/DetailSelfPost.vue`、`server/services/self-images.ts` | E2E-04 確認卡片只放第一張、詳情兩張可以切換,沒圖那則沒有 `img`;MAN-01 用真雲端硬碟跑出 3 張圖。我打開了 `sandbox/detail-proposals/改後-有附貼文.png`,畫面上有縮圖和說明。 |
| AC-11 | 不適用 | ⚠️ 待確認 | SEO-01、SEO-02 | `app/pages/p/[id].vue` | SEO-01 證明網頁裡設定的預覽圖是對的(有圖那則用第一張、沒圖那則用 `/og.png`);SEO-02 是上線後真的分享到 Threads、LINE,還沒勾。 |
| AC-12 | 不適用 | ✅ 達成 | UNIT-21、E2E-05 | `server/services/image-convert.ts` | UNIT-21 的範例圖寫入了拍攝地點(GPS),轉出來的圖沒有照片資訊(`exif` 是空的);也做了弄壞驗證(故意保留照片資訊,測試確實會失敗)。MAN-01 真圖檔內也沒有 Exif、GPS。 |
| AC-13 | 不適用 | ✅ 達成 | UNIT-27、UNIT-29、E2E-07、UI-05、MAN-01 | `shared/rules/pending.ts`、`app/pages/p/[id].vue` | E2E-07(`tests/e2e/self-post.spec.ts:123`)確認有嵌入框,按鈕連到那則貼文;MAN-01 用真貼文補驗過。用詞落差:12-15 使用者決定把按鈕改名為「看原貼文,在 Threads 聯絡對方」(`app/components/detail/DetailContact.vue:25`),但單上 AC-13 和 plan E2E-07 的預期(`plan/T-007-plan.md:366`)還寫「前往原貼文」。建議把這兩處的文字改成新名稱。 |
| AC-14 | 不適用 | ✅ 達成 | UNIT-28、E2E-08 | `shared/rules/pending.ts`、`shared/rules/summary.ts` | UNIT-28 的兩種情況(貼文是別人發的、網址不是 Threads)都照常上架、不嵌入,原因寫成「貼文:…」;UNIT-20 證明這類原因會進摘要的「部分內容沒放上網站」;E2E-08 確認畫面上沒有嵌入框。E2E-08 的預期(`plan/T-007-plan.md:370`)還寫「主按鈕是 Threads 帳號頁」,實際測試已經改成檢查卡片底部的帳號連結(`tests/e2e/self-post.spec.ts:147`),plan 文字過時了。 |

- 多做的:12-15 詳情頁改版不只動自助刊登,所有詳情頁都受影響:卡片毛玻璃、帳號收進卡片底部改用官方標誌、聯絡區只剩一顆原貼文按鈕、嵌入貼文上蓋一層保護按鈕、新增官方標誌元件(`app/pages/p/[id].vue`、`app/components/detail/DetailContact.vue`、`app/components/detail/DetailEmbed.vue`、`app/components/common/BrandIcon.vue`、`shared/rules/links.ts`、`shared/rules/detail.ts`)。這些不對應任何驗收條件,但 plan 第 109、110、113 行記著是使用者決定,也列進了修改檔案。
- 超出範圍:腳本以 origin/dev 比對,結果是「沒有」。把關自己比對新檔清單,多抓到一個 `.claude/launch.json`:本機開發伺服器的啟動設定,不是功能改動,plan 也沒列。
- 寫死、影響範圍少列:大改動不在這裡查。
- 兩段判定不一樣:大改動沒有第一段,不適用。
- 把關後已改(2026-12-15):AC-9 那格過時文字(`docs/tech-v1.md`)、E2E-07、E2E-08 的預期文字(plan)已更新。

第 2 次把關(2026-12-15,改單加 AC-15、補 FORM-02、FORM-07 佐證後重派):AC-3、AC-8、AC-15 改成 ✅ 達成;AC-1(MAN-03)、AC-11(SEO-02)維持 ⚠️,要合併或上線後測;多做的已寫進需求 10、AC-15,不再算多做;超出範圍沒有(`.claude/launch.json` 標不進這張);AC-13 單上用詞已改成新按鈕名稱。之後使用者加需求「詳情右下角改顯示發文日」,改完要再把關一次。
第 3 次把關(2026-12-15,加需求 11、AC-16 後重派;把關版本 tree:5a7ce7b0cdd44a0db7be65a4aac495397c44355e(改用 verify_stamp.py 的算法,不算 .md;把關後只改過 .md)):

結論:有待確認的。新加的 AC-16 可以標「達成」;只剩 AC-1 和 AC-11 是 ⚠️,這兩條都要等合併或上線後才能測,改動本身沒有缺漏。

| 驗收條件 | 第一段(只看單和改動) | 結果 | 對應測試 | 改在哪 | 說明 |
|---|---|---|---|---|---|
| AC-1 | 不適用 | ⚠️ 待確認 | UNIT-04、UNIT-15、UNIT-24、UNIT-25、FORM-01、E2E-02、MAN-01、MAN-03 | `shared/rules/publish.ts`、`server/services/sheet-source.ts`、`.github/workflows/deploy.yml` | 主要行為已經證明:真表單送出後,待審清單出現一列(FORM-01;12-15 改版後 FORM-08 又確認一次);用真試算表打包時,沒勾通過的列不在網站上(MAN-01)。還差 MAN-03 沒勾:合併後要確認「收錄與下架」頁有「填寫刊登表單」按鈕。 |
| AC-2 | 不適用 | ✅ 達成 | UNIT-02、UNIT-06、UNIT-10、UNIT-15、UNIT-30、E2E-01、MAN-01 | `shared/rules/pending.ts`、`shared/rules/publish.ts` | E2E-01 斷言卡片標「自助刊登」、收錄日是「20 天前收錄」(就是通過日期);MAN-01 用真資料打包,收錄日 2026-12-15 等於填的通過日期。 |
| AC-3 | 不適用 | ✅ 達成 | FORM-02 | 線上 Google 表單 | 打開 `sandbox/form-check/FORM-02-類別勾4個.jpg`:勾到第 4 個類別,畫面顯示「請選 1 到 3 個類別」。 |
| AC-4 | 不適用 | ✅ 達成 | UNIT-07、UNIT-08、UNIT-20、FORM-09、FORM-10、E2E-02 | `shared/rules/pending.ts`、`shared/rules/text.ts`、`shared/rules/summary.ts` | 整條流程都有測試:說明有電話時表單照樣送得出去(FORM-09)→ 打包判成禁止內容(UNIT-08)→ 原因寫進執行摘要(UNIT-20)→ 那則不在資料檔(E2E-02)。 |
| AC-5 | 不適用 | ✅ 達成 | UNIT-06、FORM-05、E2E-03 | `shared/rules/pending.ts` | E2E-03 斷言詳情顯示 `abc.def`,連結正確。 |
| AC-6 | 不適用 | ✅ 達成 | UNIT-05、UNIT-17 | `shared/rules/pending.ts` | UNIT-17 用三種情況各跑一次:原順序、順序倒過來、刪掉別列,同一列的 id 都不變。 |
| AC-7 | 不適用 | ✅ 達成 | UNIT-16、E2E-02 | `shared/rules/publish.ts` | 帳號在排除名單上,就算勾了通過也不會上架(比對時不分大小寫、有沒有 `@` 都一樣)。 |
| AC-8 | 不適用 | ✅ 達成 | FORM-07 | 線上 Google 表單 | 打開 `sandbox/form-check/FORM-07-送出後.jpg`:送出後顯示「收到了。我們看過後才會上架,通常在下次更新(每週一)時出現;沒有上架代表不符合刊登規範。」這是帳號分支改版後(12-15)重測的。 |
| AC-9 | 不適用 | ✅ 達成 | FORM-09、DOC-02 | `docs/tech-v1.md` | 試做 3 的結果寫在技術設計的「要先試做」那一列;過時的文字在第 1 次把關後已經修掉。 |
| AC-10 | 不適用 | ✅ 達成 | UNIT-11、UNIT-13、UNIT-19、UNIT-21、UNIT-23、FORM-08、E2E-04、E2E-05、UI-01～UI-05、MAN-01 | `app/components/listing/ListingCard.vue`、`app/components/detail/DetailGallery.vue`、`app/components/detail/DetailSelfPost.vue`、`server/services/self-images.ts` | E2E-04 確認卡片只放第一張、詳情看得到全部、沒附圖的照常是文字卡片;MAN-01 用真的雲端硬碟跑過。 |
| AC-11 | 不適用 | ⚠️ 待確認 | SEO-01、SEO-02 | `app/pages/p/[id].vue` | SEO-01 證明網頁裡設定的預覽圖對了:有圖那則是第一張,沒圖的用 `/og.png`。SEO-02 要上線後真的分享到 Threads、LINE,還沒勾。 |
| AC-12 | 不適用 | ✅ 達成 | UNIT-21、E2E-05 | `server/services/image-convert.ts` | 有做「故意弄壞」驗證:讓轉檔保留照片資訊,測試確實會失敗;MAN-01 的真圖檔裡也沒有 Exif 和 GPS。 |
| AC-13 | 不適用 | ✅ 達成 | UNIT-27、UNIT-29、E2E-07、UI-05、MAN-01 | `shared/rules/pending.ts`、`app/pages/p/[id].vue` | E2E-07 確認詳情頁有嵌入那則貼文,按鈕連到它。 |
| AC-14 | 不適用 | ✅ 達成 | UNIT-28、E2E-08 | `shared/rules/pending.ts`、`shared/rules/summary.ts` | 兩種情況(貼文是別人發的、網址不是 Threads)都照常上架、不嵌入貼文,原因寫進執行摘要。 |
| AC-15 | 不適用 | ✅ 達成 | ACT-11、UI-13 | `app/components/detail/DetailEmbed.vue`、`app/components/detail/DetailContact.vue`、`app/components/common/BrandIcon.vue` | ACT-11 點嵌入貼文的正中間,確認先跳出離站提醒、沒有直接開新分頁;UI-13 沿用 UI-04、ACT-04、ACT-05,檢查卡片底部帳號附官方標誌、點了先跳提醒。 |
| AC-16 | 不適用 | ✅ 達成 | UNIT-31、UI-14 | `shared/rules/pending.ts:183`、`shared/rules/parse.ts:136`、`shared/rules/detail.ts:20`、`app/pages/p/[id].vue:135` | 單元測試:送出 12-11、通過 12-12,發文日取的是 12-11 送出那天。E2E-01:範例資料送出那天是 2026/10/01、通過是 20 天前;詳情右下角顯示 `2026/10/01`,列表卡片仍是「20 天前收錄」。UI-01:整理的貼文顯示 `YYYY/MM/DD`,沒有「天前收錄」。截圖 `sandbox/detail-proposals/final3-impl/詳情-發文日.png`:整理的貼文 2026/11/11,自助刊登 2026/12/01,格式對。 |

- 多做的:沒有。詳情頁改版已寫進需求 10 和 AC-15;發文日已寫進需求 11 和 AC-16。
- 超出範圍:沒有(`.claude/launch.json` 標不進這張)。
- 寫死、影響範圍少列:大改動不在這裡查。
- 兩段判定不一樣:不適用。
- 把關沒重跑打包版畫面測試(會寫檔,不算只讀),採用 plan 的佐證。
第 4 次把關(2026-12-15,跟 dev 整合後;把關版本 tree:e1b3a5f40d59ad3c3a3a01b104fddf2fc86581a2):

結論:有待確認的。跟 dev 整合後,程式本身沒有缺漏。只有 AC-1、AC-11 還是 ⚠️,兩條都要等合併或上線後才能測。E2E-01、UI-02、AC-2、AC-10、AC-16 整合後的證明仍然成立,但 plan 上這幾條的預期與佐證文字是整合前的舊說法(已改);單上需求 11 有一句跟現在的畫面對不上,要請使用者決定。

| 驗收條件 | 第一段 | 結果 | 對應測試 | 說明 |
|---|---|---|---|---|
| AC-1 | 不適用 | ⚠️ 待確認 | UNIT-04、UNIT-15、UNIT-24、UNIT-25、FORM-01、E2E-02、MAN-01、MAN-03 | 主要行為已證明;MAN-03 合併後到 `/about` 確認按鈕。 |
| AC-2 | 不適用 | ✅ 達成 | UNIT-02、UNIT-06、UNIT-10、UNIT-15、UNIT-30、E2E-01、MAN-01 | 改過的 E2E-01:資料檔收錄日 = 通過日期、詳情標「自助刊登」。dev 改版後列表卡片有帳號時不再顯示「自助刊登」,只有詳情有。 |
| AC-3 | 不適用 | ✅ 達成 | FORM-02 | 整合沒動到。 |
| AC-4 | 不適用 | ✅ 達成 | UNIT-07、UNIT-08、UNIT-20、FORM-09、FORM-10、E2E-02 | 整合沒動到;單元重跑通過。 |
| AC-5 | 不適用 | ✅ 達成 | UNIT-06、FORM-05、E2E-03 | 連結「Threads 帳號 abc.def」正確。 |
| AC-6 | 不適用 | ✅ 達成 | UNIT-05、UNIT-17 | 整合沒動到。 |
| AC-7 | 不適用 | ✅ 達成 | UNIT-16、E2E-02 | 整合沒動到。 |
| AC-8 | 不適用 | ✅ 達成 | FORM-07 | 整合沒動到。 |
| AC-9 | 不適用 | ✅ 達成 | FORM-09、DOC-02 | 整合沒動到。 |
| AC-10 | 不適用 | ✅ 達成 | UNIT-11、UNIT-13、UNIT-19、UNIT-21、UNIT-23、FORM-08、E2E-04、E2E-05、UI-01～UI-05、MAN-01 | 小方圖改放說明右邊 64px,對照圖核對過;E2E-04 仍檢查卡片只有第 1 張;UI-02 改成內距 12+2。 |
| AC-11 | 不適用 | ⚠️ 待確認 | SEO-01、SEO-02 | SEO-02 上線後測。 |
| AC-12 | 不適用 | ✅ 達成 | UNIT-21、E2E-05 | 整合沒動到。 |
| AC-13 | 不適用 | ✅ 達成 | UNIT-27、UNIT-29、E2E-07、UI-05、MAN-01 | 整合沒動到。 |
| AC-14 | 不適用 | ✅ 達成 | UNIT-28、E2E-08 | 整合沒動到。 |
| AC-15 | 不適用 | ✅ 達成 | ACT-11、UI-13 | 整合沒動到。 |
| AC-16 | 不適用 | ✅ 達成 | UNIT-31、UI-14 | 改用 dev 的 `formatPostedOn`,結果不變;E2E-01 斷言詳情是送出那天 `2026/10/01`。 |

- 多做的:整合時列表卡片的日期也改讀發文日,自助刊登顯示送出那天(`shared/rules/listing-card.ts`);單上需求 11 還寫列表卡片照舊。
- 超出範圍:沒有。
- 單寫得不清楚:需求 11「列表卡片照舊顯示『N 天前收錄』」跟現在畫面不符。
- 處理:需求 11 照使用者同意改成「列表卡片也顯示同一個發文日」(2026-12-15),多做的那項不再算多做。
- 只列出的舊說法:`app/components/detail/DetailFields.vue` 第 1 行註解還寫「幾天前收錄在卡片右下角」(不在修改清單,沒改);`docs/tech-v1.md` 的 `ago`「詳情頁用」已改。

## 審查結果

- plan 審查:修正後可做;🔴 圖片不會被打包產生、類型細項對照表、預先放的勾選框被算數、第幾張記法、E2E-01 與卡片排法不具體,全部照改(使用者決定,2026-12-14)
- 改動審查(2026-12-14):需求盲審、慣例審、架構審都沒有 🔴;🟡 與改單一處全部照改(使用者決定,2026-12-14)
- 完整紀錄:plan/T-007-review.md

## 備註

- 上線順序:使用者建好表單與待審清單、共用上傳資料夾給服務帳號、設定 Actions 變數 `FORM_URL_POST` → 合併程式。
- 合併前打包版全套;`tests/e2e/list.spec.ts` ERR-06 偶發失敗是舊問題,單獨重跑。

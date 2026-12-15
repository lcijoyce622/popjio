# T-007 審查紀錄

## 2026-12-14 plan 審查
審的版本:plan(當時還沒有程式;第三版,圖片最多 5 張、拿掉照片資訊)

### plan-reviewer
結論:修正後可做。範圍和需求都對得上,但有一個確定會出錯的地方:照現在的寫法,網站打包時不會產生任何圖片檔。另外有幾個步驟,實作者還得自己做決定。

🔴 必修
- 第 14 步把要產生的圖片網址寫在 `/data/listings.json` 回應標頭 `x-nitro-prerender`,但打包工具只讀網頁回應的這個標頭(`node_modules/nitropack/dist/core/index.mjs:2266` 只對 HTML 呼叫 `extractLinks`,標頭在 1945 行讀),正式站的圖會全部 404。建議改到 `app/pages/[type]/index.vue:33-40` 登記詳情頁網址的地方一起登記圖片網址。
- 圖片失敗時「第幾張」的記法三處矛盾(brief 第 7 步寫原因前綴、plan 第 10 步表格多一欄、UNIT-23／ERR-03 預期不帶前綴)。建議統一成原因前綴「第 N 張:…」,表格不加欄。
- 腳本先在「通過」欄第 2～1000 列放勾選框,讀出來每列都是 `FALSE`,`shared/rules/sheet.ts:39` 只略過全空列,約 999 列會被算進讀到和未上架。建議時間戳記空白且通過不是 `TRUE` 的列直接略過;試做加確認新回覆仍寫在第 2 列。
- 第 6 步沒說類型、細項用哪張對照表;表單文字(整間出租、想找空間)跟總表 `sheetLabel` 不同,沿用 `parseType`／`parseSubtype` 會整批對不到(`docs/pitfalls.md:21` 同類)。建議用 `FORM_TYPE_CHOICES`、`FORM_SUBTYPE_CHOICES` 對代碼;UNIT-09 加「整間出租 → whole」。
- E2E-01 預期寫「詳情的顯示格式」沒給具體文字;詳情顯示「N 天前收錄」(`shared/rules/listing-card.ts:52`)。建議改成「20 天前收錄」。
- 第 15 步卡片 A、B 排法沒有規格。建議 A:`.top` 那列右邊 72×72、`object-fit: cover`、圓角 `var(--r-card)`;B:`.meta` 上方另開一列 `aspect-ratio: 16/9`、`width: 100%`、`object-fit: cover`;都用 `alt="刊登者提供的圖片(第 1 張)"`、`loading="lazy"`,愛心對齊的列跟著移動。

🟡 建議
- 待審清單分頁不存在時,真的連 Google 會整份回 HTTP 400,摘要顯示「讀不到試算表(HTTP 400)」,不是格式錯誤(推測)。建議改寫工程決定那句,`operations.md`「改了沒出現」加「看到 HTTP 400 先確認待審清單分頁名稱」。
- UNIT-21 沒先確認原圖真的帶拍攝地點,範例圖做錯會白過。建議前置先斷言輸入的 `exif` 有值。
- 產品規劃「送出後自動處理」「營運者審核時看的」兩段跟這張不一致(`docs/product.md:177-185`)。建議第 20 步一起改寫。

⚪ 可略
- UI-02「圖右邊 ≤ 卡片右邊 − 16」若選 B 滿版要跟著改。
- 第 15 步「或新 DetailGallery.vue」的「或」可刪。
- `sharp@0.35.6` 發布日期沒連網查。

需要決定:「通過」勾選框 ① 腳本先放好第 2～1000 列,打包略過沒有送出時間的列(建議)② 不先放,營運者對新列自己插入勾選框。

### 處理
- 圖片不會被打包產生:採納(實測查證 `nitropack` 只在 HTML 回應讀標頭),改到列表頁 `prerenderRoutes` 一起登記(plan 第 14 步、實作清單第 14 步)。
- 第幾張記法:採納,統一原因前綴(實作清單第 7 步、plan 第 10 步、UNIT-20／23、ERR-03)。
- 預先放的勾選框被算數:採納;使用者決定勾選框先放好 1000 列(2026-12-14),時間戳記空白的列略過(plan 第 9 步、UNIT-15),試做加確認新回覆位置(第 4 步)。
- 類型細項對照表:採納(實作清單第 6 步、UNIT-09)。
- E2E-01 具體文字:採納,改成「20 天前收錄」。
- 卡片排法規格:採納(實作清單第 15 步)。
- 🟡 三項:使用者決定全部照改(工程決定、ERR-01、第 19、20 步、UNIT-21)。
- ⚪ UI-02 與「或」:照改;`sharp@0.35.6` 發布日期主對話已用 `npm view` 查過(2026-11-28)。

## 2026-12-14 改動審查
審的版本:tree:0e20974e3fd59fb6d5defc15cc4d894992727793

### diff-blind-reviewer
結論:需求大多有做到。有一處跟需求寫法不一致:自助刊登的說明不再限制換行次數。另有一處需求以外的改動:整理貼文的「開頭一小段」從 100 字放寬到 200 字。

需要決定
- 第 3 條需求要求「說明超過 2 次換行」在打包時擋下,但程式改成自助刊登說明不限換行。實際跑過:說明裡換行 4 次照樣通過(`S-20261214-140116`)。`shared/rules/text.ts` 的 `checkSelfExcerpt` 不看換行,`shared/rules/pending.ts:144` 用它。產品規劃與技術設計寫 2026-12-14 定案 10～500 字、不限換行,單子第 3 條沒跟著改。① 保留,刪單子第 3 條「超過 2 次換行」 ② `checkSelfExcerpt` 加回換行檢查
- 整理貼文開頭一小段 100 → 200 字,單子沒提。`shared/constants/listing.ts` 的 `EXCERPT_LENGTH`;`docs/sheet.md` 第 1、2 段。① 保留,單子補一句 ② 改回 100
- 表單收填表人 Google 信箱(`tools/form/build-form-script.ts:77` `setCollectEmail(true)`),網站不顯示,單子沒提。① 保留 ② 拿掉

⚪ 可略:Threads、IG 都空白且說明寫電話,摘要只寫說明那個原因,原因用總表欄名「開頭一小段」不是表單的「簡短說明」。

高風險改動(對得上需求,請人工再看):圖片路由 `/images/self/[file]`;`/data/listings.json` 改呼叫新打包流程;服務帳號多要雲端硬碟唯讀;新套件 `sharp`;`ListingCard` 與詳情頁(自助說明與嵌入貼文可同時顯示);部署設定多表單網址變數。

已查證:九條需求、十四條驗收對過程式;實跑 `@ABC.Def` → `abc.def`、貼文非本人照常上架不嵌入、「上午 12:05:09」→ `000509`、三份既有測試通過。程式判斷不了:表單實際擋不擋得住(AC-1、AC-3)、分享預覽(AC-11,上線後測)。

### diff-convention-reviewer
結論:大致照專案慣例寫,沒有會出錯、踩坑或資安漏洞;有幾處不照慣例,都不會壞。

🟡 建議
- 表單說明、檢查規則、摘要原因把數字寫死,沒從上限常數組字:`shared/constants/form.ts:64`、`:65`、`:68`、`:72`、`:73`、`:81`;`shared/constants/sheet.ts:110`;`tools/form/build-form-script.ts:107` `requireSelectAtMost(3)`。改用 `SELF_EXCERPT_LENGTH`、`CATEGORIES_COUNT`、`IMAGE_LIMITS` 組字。
- `pass`／`fail` 兩檔各一份:`shared/rules/pending.ts:83-84`、`shared/rules/parse.ts:23-24`。`parse.ts` 匯出、`pending.ts` 引入。
- 縣市未提直接比字串 `'unknown'`:`shared/rules/pending.ts:134`。改 `UNKNOWN_COUNTY.code`。
- 看圖區按鈕停用樣式跟設計規範不同:`app/components/detail/DetailGallery.vue:126-128` `opacity: 0.35; cursor: default`;規範 `.btn[disabled]` 是 `opacity: .45`、`cursor: not-allowed`。
- `mapBoth` 現在處理三個分頁,名不符實:`server/services/sheet-source.ts:29`。改名 `mapSheets`(連同 `:54`、`:106` 與測試)。

⚪ 可略:減少動態效果判斷兩處各寫一行;圖片路由自己拼路徑沒用 `selfImagePath`;雲端硬碟檔案代碼格式兩份寬嚴不一(`pending.ts` `FILE_ID_PATTERN`、`self-images.ts:13` `SAFE_FILE_ID`);下載逾時借用 `SHEET_FETCH_TIMEOUT_MS`;沒附檔案大小時先下載完才檢查 10 MB;取權杖流程三份;`tools/form/` 沒 README;`DetailGallery.vue:116` 圓角寫死 12px;`tests/unit` 裡 `Listing` 型別測試資料沒補 `images: []`(型別檢查不含 tests/unit)。

建議補進專案知識:爆炸半徑:`shared/constants/form.ts` 題目文字同時是待審清單欄標題,改題目要重建表單;`Listing` 加欄位時 `tests/unit` 測試資料不在型別檢查範圍,要搜 `: Listing = {` 補上。

已查證:project.json、architecture、pitfalls、coding-rules、security、設計系統;資安:無 `v-html`、網址由程式重組、下載只連 googleapis 固定網址並有逾時與 10 MB 上限、轉圖有像素上限且不帶照片資訊、信箱不進資料檔、`sharp` 正牌且 lock 更新、`deploy.yml` 只多一個公開變數;沒碰到 plan 沒列的東西。

### arch-reviewer
結論:結構沒變亂。沒有引用方向錯誤、繞過服務層或互相引用;有兩處文件跟程式對不上。

🟡 建議
- `selfImagePath`、`isSelfImageFile`(`shared/rules/pending.ts:71-81`,三處在用)沒列在 `docs/tech-v1.md` 共用接口 pending.ts 段;補兩行。
- `docs/architecture.md`「新東西放哪」寫 `server/routes/` 只接設定、呼叫服務與規則、回傳;現在讀設定與整段打包流程在 `server/services/listings-build.ts`,路由只剩一行。routes 列改「只呼叫服務、回傳」,services 列加「打包時整份資料的流程(讀設定 → 讀試算表 → 規則 → 下載圖片 → 摘要)」。

⚪ 可略:`mapBoth` 匯出只給測試;`self-images.ts` 借用 `sheet-source.ts` 的 `parseServiceAccountKey` 方向沒問題;`shared/constants/sheet.ts` 引用 `form.ts` 同層無繞圈。

需要決定:`shared/constants/districts.ts` 384 行超過「單一檔案超過 300 行」警訊,但整份是資料:① 架構文件警訊加「純資料清單不算」(建議) ② 照縣市拆檔。

已查證:引用方向用 grep 檢查;`npm run lint` 因本機 Node 20 啟動失敗沒跑成(主對話用 Node 24 跑 lint 全過)。

### 處理
使用者決定全部照改(2026-12-14)。
- 盲審:單子第 3 條「超過 2 次換行」:採納,改單(刪掉並註明說明不限換行);200 字與收信箱單子規格段已寫(輸入、隱私),不另改;⚪ 摘要原因用總表欄名:不改。
- 慣例審:寫死的數字:採納,`shared/constants/form.ts` 改用 `CATEGORIES_COUNT`、`SELF_EXCERPT_LENGTH`、`IMAGE_LIMITS`(新增 `IMAGE_MAX_MB`)組字,`shared/constants/sheet.ts` 圖片超過大小、`tools/form/build-form-script.ts` 類別上限改從設定帶;產生的建表單腳本實測前後只差 `maxCategories` 一項、所有文字與數字相同,現有表單不用重建;`tests/unit/form-script.test.ts` UNIT-03 改成檢查設定值 3 與腳本用該設定。
- 慣例審:`pass`／`fail` 重複:採納,`shared/rules/parse.ts` 匯出、`pending.ts` 引入。
- 慣例審:`'unknown'`:採納,改 `UNKNOWN_COUNTY.code`。
- 慣例審:看圖區按鈕停用樣式:採納,`DetailGallery.vue` 改 `opacity: 0.45; cursor: not-allowed`。
- 慣例審:`mapBoth`:採納,改名 `mapSheets`(`server/services/sheet-source.ts`、`tests/unit/server/sheet-source.test.ts`)。
- 慣例審 ⚪ 九項:不改;建議補進專案知識的兩條留到 S8。
- 架構審:`selfImagePath`、`isSelfImageFile` 補進 `docs/tech-v1.md` 共用接口;`docs/architecture.md` routes／services 分工改寫;「單一檔案超過 300 行」加註純資料清單不算(使用者選 ①)。
- 改完:`npm run check` 全過(Node 24)、單元 208 過。

---
ticket: T-016
status: done
size: 大
mode: 陪跑
branch: feat/T-016-review-writeback
verified: tree:f661c086d4faf57966ec6e940f7bc9bd87e6671c
updated: 2026-12-15
---

# T-016 plan:審核狀態寫回、已處理分頁、拿掉每天自動更新

對應的單:T-016(單放在個人資料夾,跑 `python3 ~/code/ai-config/hooks/scripts/card_location.py` 找)。需求、驗收條件、規格檢查都在單上,這裡只寫工程的部分。實作清單:`.git/task/T-016/brief.md`。

## 契約(工程面)

- 完成條件:單上的驗收條件全部通過;`npm run check`、`npm run test:unit`、開發模式 e2e 全過;合併前打包版全套全過;用「揪學試算表的測試副本」在本機實跑寫回工具一次(勾通過 → 搬到已處理、狀態已上架)。
- 不做(工程面):
  - 打包本身維持只要唯讀範圍,打包過程不寫試算表;寫回由 `tools/ops/` 的新指令在正式站部署成功後執行(架構文件「網站不寫試算表;只有 `tools/` 會寫」)。
  - 不改「匯入 Muse CSV」工具;新指令要用的試算表 API 小工具(讀金鑰、呼叫 API)另寫一份在 `tools/ops/sheets-api.ts`,`import-muse.ts` 不改成用它(之後要統一另開單)。
  - 不改表單題目、不改圖片下載與轉檔、不改總表的讀法。
  - 不搬總表的列;寫回只動「待審清單」「已處理」兩個分頁。
- 分流:大(對到 `sizeRules`「改或刪試算表裡的正式資料」「新的資料結構」:寫回狀態欄、搬列到新分頁「已處理」)。
- 工程發現:服務帳號在試算表已經是「編輯者」(`docs/sheet.md` 第 4 段、技術設計 2026-12-12 決策),營運者不用再設;`docs/operations.md` 寫成「確認是編輯者」。
- 工程決定(陪跑,開工前一起給使用者確認):
  - 狀態值固定五種:`待審核`、`已上架`、`已退回`、`已下架`、`沒上架:<原因>`。單上需求 1 的「已通過等上架」不會出現:程式只在更新網站時寫狀態,那時勾了通過的列不是上架就是沒上架(要改單,見「工程待問」)。
  - 打包時把「每列該寫什麼」算成一份寫回清單(JSON),存在 GitHub Actions 的暫存資料夾(`$RUNNER_TEMP`),不進網站產物;正式站部署成功後的下一步讀這份清單寫試算表。清單只放分頁、列號、id、狀態、上架日期,不放信箱與內容。
  - 寫回時一律依 id(時間戳記換算的 `S-…`)重新找列,不用打包當下的列號(打包到寫回之間可能有新的表單回覆或營運者刪列)。
  - 搬列順序:先把整列加到「已處理」最下面,成功後才刪待審清單那列(不能先刪後寫)。刪列失敗時兩邊各有一份:下次打包時以「已處理」那份為準(待審清單那份標 id 重複),寫回時若兩份內容一樣就把待審清單那份刪掉(把上次沒做完的搬移做完);內容不一樣則不刪,狀態寫「沒上架:跟已處理第 N 列重複」,摘要提醒。
  - 「已處理」分頁不存在時,寫回指令依待審清單的標題列加「狀態」「上架日期」兩欄建立它;打包讀不到「已處理」時當成沒有已處理的列、摘要提醒一行(需求 7)。
  - 搬過去的列,「通過」欄補勾選框、「退回原因」欄補四選一下拉,營運者在「已處理」才能取消勾選或選退回原因(需求 6)。
  - 呼叫試算表 API 失敗:指令把沒處理到的列寫進執行摘要後以失敗結束(這一步顯示紅色、GitHub 寄失敗信),摘要第一行寫「網站已更新成功;試算表有 N 列沒寫回,下次更新會再試」。網站已經部署完,不受影響。找不到列、時間戳記看不懂、同一個時間戳記有多列,只列進摘要,正常結束(不然每次更新都會紅燈;plan 審查建議)。
  - 寫回清單檔寫不成時不讓打包失敗,摘要提醒「寫回清單沒寫成,這次不會寫回試算表」(需求 9;plan 審查建議)。
  - 搬列整列用純文字寫(RAW),刊登者的說明不會被當成算式;「通過」欄另外寫成勾選值(專案慣例 `tools/ops/import-muse.ts:85`;plan 審查必修)。
  - 「已處理」被改錯名時照樣自動建一個新的,營運說明寫怎麼合回去(使用者決定,2026-12-15)。
  - 附帶(單上沒要求):寫回指令的 `--dry-run`(只印要做的事、不寫),用在驗證時先看一次,降低對測試副本誤改的機會。

## 上游對照

- 技術設計「工作拆分」沒有這張單(T-016 是 T-007 之後才開的);照技術設計既有的模組與分層做,做完把寫回補進技術設計的模組表、資料流程圖與決策紀錄(作法第 14 步)。
- 架構(`docs/architecture.md`):
  - 寫回清單怎麼算 → 規則層 `shared/rules/review-writeback.ts`(純函式,不碰網路)。
  - 寫回清單寫成檔案 → 打包時資料層 `server/services/review-writeback-file.ts`。
  - 讀清單、寫試算表 → 本機工具層 `tools/ops/review-writeback.ts`(引用規則、常數、型別;不引用 `server/`)。
  - 新常數 → `shared/constants/sheet.ts`;新型別 → `shared/types/listing.ts`。
- 畫面:不適用(沒有網站畫面改動)。

## 工程待問

- 改單兩處已由使用者同意並改好(2026-12-15):需求 1 拿掉「已通過等上架」;需求 13 改成「確認是編輯者」。
- 問使用者:實跑驗證要一份「揪學試算表的測試副本」(檔案 → 建立副本,共用給服務帳號、權限編輯者),寫回工具在本機對副本跑,不動正式試算表。副本由使用者用專案帳號建立,建好給我副本網址。

## 作法

1. `shared/constants/sheet.ts`｜`SHEET_NAMES`、新常數 `REVIEW_STATUS`、`PROCESSED_EXTRA_HEADERS`｜`SHEET_NAMES` 加 `processed: '已處理'`;`REVIEW_STATUS = { waiting: '待審核', listed: '已上架', rejected: '已退回', unlisted: '已下架', skipped: (reason) => '沒上架:' + reason }`;`PROCESSED_EXTRA_HEADERS = { status: '狀態', listedOn: '上架日期' }`;`PENDING_STATUS_HEADER = '狀態'`｜沿用 `shared/constants/sheet.ts:12` 的 `SHEET_NAMES` 寫法｜UNIT-01～UNIT-08
2. `shared/types/listing.ts`｜`SheetRows`、`SheetResult`、`BuildSummary`、新型別 `ReviewWritebackPlan`｜`SheetRows` 加 `processed: SheetRecord[]`;`SheetResult` 成功時多 `warnings: string[]`;`BuildSummary` 加 `blockedRows: SkippedRow[]`(排除名單擋下的列,原因「帳號在排除名單」)與 `warnings: string[]`;`SheetRows` 再加 `reviewState: { pending: SheetRecord[]; processed: SheetRecord[] }`;`ReviewWritebackPlan = { builtOn: string; entries: ReviewWritebackEntry[]; unidentified: { sheet; row; reason }[] }`,`ReviewWritebackEntry = { sheet: 'pending' | 'processed'; id: string; row: number; action: 'status' | 'move' | 'dropLeftover'; status: string; listedOn: string | null }`｜沿用 `shared/types/listing.ts:68` 的 `SheetRecord`｜UNIT-01～UNIT-08
3. `server/services/sheet-source.ts`｜`readGoogle`、`mapSheets`、`readSample`｜先呼叫 `GET /v4/spreadsheets/{id}?fields=sheets.properties.title` 取分頁名稱,交給新的匯出純函式 `pickSheetRanges(titles: string[]): { ok: true; ranges: string[]; hasProcessed: boolean } | { ok: false; error: BuildError }`:總表、排除名單、待審清單缺任一個 → `SHEET_FORMAT`「找不到分頁「X」」;已處理不存在 → `hasProcessed: false`(之後 `processed: []`,`warnings` 加「找不到「已處理」分頁,這次當成沒有已處理的列」);存在的分頁才放進 `values:batchGet`。`mapSheets` 多一個參數 `processed: string[][] | null`(null = 分頁不存在),已處理用 `PENDING_COLUMNS` 對欄位(多的「狀態」「上架日期」不讀)。範例資料讀 `sample['已處理']`,沒有這個 key 時同 null｜沿用 `server/services/sheet-source.ts:93` 的 fetch 與逾時寫法｜UNIT-09、UNIT-10、ERR-01
4. `shared/rules/publish.ts`｜`buildListingsFile`、`accept`｜待審清單之前先處理已處理(順序:總表 → 已處理 → 待審清單),兩個分頁用同一段「勾通過、沒退回原因 → `parsePendingRow`」邏輯(抽成函式 `publishFormRows(records, sheetName)`);`accept` 在排除名單擋下時多推一筆到 `summary.blockedRows`;`imageRequests` 加 `sheet` 欄(圖片讀不到時摘要寫對分頁)｜沿用 `shared/rules/publish.ts:94` 的待審清單迴圈｜UNIT-11～UNIT-14
5. `shared/types/listing.ts`｜`ImageRequest`｜加 `sheet: string`;`server/services/self-images.ts` 摘要的分頁名稱改用 `request.sheet`｜沿用 `server/services/self-images.ts` 現有跳過清單寫法｜UNIT-14
6. `shared/rules/review-writeback.ts`(新)｜`computeReviewWriteback(input: { rows: SheetRows; listedIds: ReadonlySet<string>; skipped: SkippedRow[]; blockedRows: SkippedRow[]; today: string }): ReviewWritebackPlan`(目前狀態從 `rows.reviewState` 讀)｜規則見實作清單「寫回清單規則」:待審清單每列 → 退回原因有值 `move/已退回`;勾通過且上架 `move/已上架/listedOn=today`;勾通過沒上架 `status/沒上架:<跳過原因>`;沒勾 `status/待審核`;時間戳記解析不了的列不寫(摘要列出)。已處理每列 → 上架中:狀態不是已上架才寫 `status/已上架/listedOn=today`;沒上架且原本是已上架 → `status/已下架`;其他不寫。待審清單的列跟已處理同 id → 內容(待審清單的欄位)全部相同 `dropLeftover`,不同 `status/沒上架:跟已處理第 N 列重複`。狀態沒變的不產生項目【難】｜新寫,放規則層;id 換算沿用 `shared/rules/pending.ts:44` 的 `parseSubmittedAt`、`selfListingId`｜UNIT-01～UNIT-08
7. `shared/constants/sheet.ts`、`server/services/sheet-source.ts`、`shared/types/listing.ts`｜讀目前狀態｜`PENDING_COLUMNS` 不動;另定 `REVIEW_STATE_COLUMNS = [狀態(選填), 上架日期(選填)]`,`mapSheets` 用 `mapSheetTable` 再對一次待審清單、已處理,結果放 `SheetRows.reviewState = { pending, processed }`,給第 6 步比對「有沒有變」｜沿用 `shared/rules/sheet.ts:7` 的 `mapSheetTable`｜UNIT-06
8. `server/services/listings-build.ts`、`server/services/review-writeback-file.ts`(新)｜`build`、`writeReviewWriteback(plan, path)`｜`build` 算完資料檔後呼叫 `computeReviewWriteback`,`config.reviewWritebackPath` 有值才寫成 JSON(`writeFile`,UTF-8);寫檔用 try/catch 包住,失敗時 `summary.warnings` 加「寫回清單沒寫成,這次不會寫回試算表」、打包照常;摘要多印 `warnings`｜沿用 `server/services/build-summary.ts:4` 的寫檔寫法｜UNIT-15
9. `nuxt.config.ts`｜`runtimeConfig`｜加 `reviewWritebackPath: process.env.REVIEW_WRITEBACK_PATH ?? ''`(只在打包時用,不放 `public`)｜沿用 `nuxt.config.ts:29` 的 `buildSummaryPath`｜UNIT-15
10. `shared/rules/summary.ts`｜`formatSummary`｜`warnings` 有值時每則一行「- 提醒:<文字>」;排除名單擋下的列(`blockedRows`)不另外列表(維持只寫數字)｜沿用 `shared/rules/summary.ts:20`｜UNIT-16
11. `shared/rules/review-writeback.ts`｜`planSheetOps(input: { pendingTable: string[][]; processedTable: string[][] | null; plan: ReviewWritebackPlan }): SheetOps`｜依目前兩個分頁的內容(寫回當下重讀)算出:`statusCells`(待審清單/已處理要寫的狀態格,用 A1 位置)、`appends`(要加到已處理的整列,依已處理標題逐欄對值,已處理缺的標題補在最右邊)、`deleteRows`(待審清單要刪的列號,由大到小)、`notFound`(依 id 找不到或同 id 有多列的項目);待審清單沒有「狀態」欄時 `headerAdds` 補在最右邊;已處理不存在時 `createProcessed` 給標題列(待審清單標題 + 狀態 + 上架日期)【難】｜新寫,放規則層;欄位字母沿用 `shared/rules/sheet-merge.ts` 的 `columnLetter`｜UNIT-17～UNIT-21
12. `tools/ops/sheets-api.ts`(新)、`tools/ops/review-writeback.ts`(新)｜`readKey`、`createSheetsClient`;`main`｜`sheets-api.ts`:讀 `GOOGLE_SA_JSON`、要寫入範圍、`call(path, init)`、`readTab(name)`(錯誤訊息只帶 HTTP 狀態與 Google 的錯誤訊息,不帶金鑰)。`review-writeback.ts`:`--plan <檔案路徑>`(必填)、`--dry-run`(只印要做的事不寫);流程「讀清單 → 讀分頁名稱與兩個分頁 → `planSheetOps` → (已處理不存在就 `addSheet` 並寫標題列)→ 補標題 → `values:append` 已處理(`valueInputOption=RAW`)→ 從 append 回應的 `updates.updatedRange` 取實際列號 → `values:batchUpdate`(`USER_ENTERED`)只寫這些列「通過」欄的 `TRUE`/`FALSE` → `batchUpdate` 設勾選框與下拉驗證 → `values:batchUpdate`(RAW)寫狀態格 → `batchUpdate` 由大到小 `deleteDimension` 刪列」;任一步 API 失敗就停在那步,前面做完的不回頭;結果(做了幾列、沒處理到哪幾列的列號與原因)寫進 `$GITHUB_STEP_SUMMARY`;只有 API 失敗以結束碼 1 結束,找不到列與時間戳記看不懂只列摘要、結束碼 0｜呼叫 API 的寫法沿用 `tools/ops/import-muse.ts:103` 的 `call`、`:116` 的 `readTab`;刪列與分頁資訊沿用 `tools/ops/import-muse.ts:178` 的 `batchUpdate`｜ACT-01～ACT-06、ERR-02、ERR-03
13. `.github/workflows/deploy.yml`｜`on.schedule`、打包步驟、新步驟「寫回審核狀態」｜拿掉 `schedule` 整段;打包步驟 `env` 加 `REVIEW_WRITEBACK_PATH: ${{ runner.temp }}/review-writeback.json`;在「部署到 Cloudflare(正式站)」之後加一步:`if: github.ref_name == 'main'`,`run: npx tsx tools/ops/review-writeback.ts --plan "$RUNNER_TEMP/review-writeback.json"`,`env: SHEET_ID: ${{ secrets.SHEET_ID }}`、`GOOGLE_SA_JSON: ${{ secrets.GOOGLE_SA_READONLY_JSON }}`(前一步失敗時 GitHub 預設不會跑這步,等於「部署成功才寫回」)｜沿用 `.github/workflows/import-muse.yml` 的 `SHEET_ID`、`GOOGLE_SA_JSON` 帶法｜UNIT-22、UNIT-23
14. 文件｜下列各段｜逐份改(細節與新文字在實作清單第 14 步):`docs/operations.md` 第 1 段補「狀態欄由程式寫」、第 3 段改成在「已處理」操作(取消勾選或填退回原因)、第 4 段「讀不到試算表(HTTP 400)」改「找不到分頁「X」」、第 5 段「目前的設定」補送出後的新文字(營運者貼)、第 7 段改成「不要手動建『已處理』,第一次寫回會自動建」,另加四段「確認機器人帳號是編輯者」「狀態的意思」「搬錯的列搬回來」「『已處理』改錯名時怎麼合回去」;`docs/sheet.md` 第 1 段待審清單表格加「狀態」欄並新增「已處理」分頁說明、第 4 段「打包…不會改試算表」補「正式站部署後的寫回步驟會寫待審清單與已處理」、第 9 段第 4 點的 HTTP 400 同上;`docs/tech-v1.md` 第 7、65 行拿掉「每天一次」、模組表加寫回一列、資料流程補寫回,決策紀錄另加一條 2026-12-15(第 441 行舊決策不改);`docs/architecture.md`「新東西放哪」加「打包後寫回試算表 → `tools/ops/`」;`docs/product.md` 第 195 行換成新文字;`README.md` 第 36、38、40 行改成只在推程式、手動按更新網站時更新;`server/README.md`、`shared/README.md` 各補新檔一行;`tests/README.md` 補新測試檔一行｜沿用各文件現有段落格式｜DOC-01、DOC-02
15. 線上的自助刊登表單(不在 repo)｜送出後的確認訊息｜新文字寫進 `docs/operations.md` 第 5 段,由營運者在表單「設定 → 簡報 → 確認訊息」貼上(單上需求 12;plan 審查收斂範圍)｜沿用 T-016 開單時使用者定的文字｜UI-01
16. 範例資料與測試｜`server/sample/sheet.json`、`tests/unit/**`、`tests/e2e/self-post.spec.ts`｜範例資料加「已處理」分頁兩列:`S-` 時間戳記 A 勾通過(要上架)、B 取消勾選(不上架);e2e 加一條「已處理裡勾通過的那則有詳情頁、網址是 `/p/S-…`」;A 列是招生,`tests/e2e/list.spec.ts` 第 109 行標題改 `'20 → 40 → 51'`、第 115 行改 `toHaveCount(51)`(其他則數斷言已查過不受影響:首頁 4 則、列表 20/40)｜沿用 `server/sample/sheet.json` 的待審清單列寫法與 `{{today-N}}` 日期｜E2E-01

## 範圍對照

- 作法對應驗收條件:第 6、11、12 步 → AC-1～AC-4、AC-6、AC-8、AC-9;第 3、4 步 → AC-5、AC-7、AC-8;第 13 步 → AC-10、AC-11;第 14 步 → AC-12;第 15 步 → 需求 12。
- 會不會改到需求以外的行為:
  - 打包多一次「讀分頁名稱」的 API 呼叫:總表、排除名單、待審清單缺分頁時,錯誤訊息從「讀不到試算表(HTTP 400)」變成「找不到分頁「X」」,`docs/operations.md` 第 4 段要一起改。避不開:要先知道「已處理」在不在才能決定讀哪些分頁。
  - 圖片讀不到的摘要多帶正確分頁名稱(原本一律寫待審清單)。

## 影響範圍

- 工具查到的:專案 `impact.tool` 是 none,改用人工搜尋。
- 人工補的:
  - `SheetRows` 多 `processed`、`reviewState`:`server/services/sheet-source.ts`(`mapSheets`、`readSample`)、`shared/rules/publish.ts`、`tests/unit/rules/publish.test.ts`、`tests/unit/server/sheet-source.test.ts` 建 `SheetRows` 的地方都要補 `processed: []`、`reviewState: { pending: [], processed: [] }`。
  - `SheetResult` 多 `warnings`、`BuildSummary` 多 `blockedRows`、`warnings`:`server/services/listings-build.ts`、`shared/rules/summary.ts`、`tests/unit/rules/summary.test.ts`。
  - `ImageRequest` 多 `sheet`:`server/services/self-images.ts`、`shared/rules/publish.ts`(`attachImages`)、`tests/unit/server/self-images.test.ts`、`tests/unit/rules/publish.test.ts`。
  - 範例資料多一個分頁:e2e 會讀到多出的已處理列(`tests/e2e/listings.spec.ts`、`self-post.spec.ts`、`home.spec.ts`、`list.spec.ts` 有數則數的斷言要看過)。
  - 部署設定:`tests/unit/deploy-config.test.ts` 既有斷言不受影響,新增兩條。
  - 開發站與 e2e 開發模式不寫寫回清單(`REVIEW_WRITEBACK_PATH` 沒設)。

## 作法選擇

- 選了:打包時算好「寫回清單」,正式站部署成功後照清單寫回狀態、搬列(使用者決定,2026-12-15)。寫回的內容就是網站實際上架的內容。
- 沒選:部署成功後重新讀試算表、重算一次再寫回(營運者在更新那幾分鐘改了試算表,寫回的狀態會跟網站上實際的不一樣);打包當下直接寫回(部署失敗時列已被搬走、標成已上架,網站卻沒更新)。

## 階段紀錄

- S1 開工:從 `dev` 切到 `feat/T-016-review-writeback`;陪跑(使用者指定,單上大改動)。
- S2 釐清:大(改試算表正式資料、新資料結構);機器人帳號已是編輯者;作法使用者定案(部署成功後照打包時的寫回清單寫回)。
- S3 plan:分三層做(規則算清單、打包寫檔、工具寫試算表),部署設定加寫回步驟、拿掉每天更新;測試分單元、e2e、對測試副本實跑三類。plan 審查 🔴 4 項、🟡 5 項全採納,範圍收斂 2 項;單改兩處;使用者 2026-12-15 確認。
- S4 實作:sonnet 做第 3～5、7(讀目前狀態)、8～10、13、16 步;主對話做第 1、2、6、11、12、14 步。停下來問 1 次(範例資料 A 列說明含「材料」撞到 `list.spec.ts` LIST048,主對話改成「一班四人」)、自己決定 0 次、升級 0 次。快速檢查:`npm run check` 過、單元 245 條全過、開發模式 e2e 155 過 1 失敗(`detail.spec.ts` UI-08 讀 `.output` 打包產物,開發模式沒有,既有測試,合回前打包版全套會跑)。
- S5 驗證:完整驗證全部勾完;對真試算表的實測改用正本(使用者決定 2026-12-15;待審清單原本沒有真投稿,只用標「測試」的假列,測完已刪);ERR-02 改用唯讀通行證模擬沒權限(使用者決定機器人維持編輯者)。驗收把關派 acceptance-reviewer 一次,12 條全部 ✅。
- S6 審查:三份改動審查(盲審 🔴 1、架構審 🔴 1、🟡 若干)全採納,見 `T-016-review.md`。
- S7 送出:打包版全套 單元 249、e2e 181 全過(第一次用 Node 20 跑,e2e 伺服器起不來,改 Node 24 重跑);commit `4920aea`。
- S8 回饋:踩雷紀錄補待審清單空列、已處理欄位要跟表單一致、Node 版本跑 e2e(使用者同意 2026-12-15)。

## 修改檔案

正式改動:

- [修改] `shared/constants/sheet.ts` — 已處理分頁名、狀態值、已處理多的兩欄、讀目前狀態的欄位對照
- [修改] `shared/types/listing.ts` — `SheetRows.processed`/`reviewState`、`SheetResult.warnings`、`BuildSummary.blockedRows`/`warnings`、`ImageRequest.sheet`、寫回清單型別
- [修改] `server/services/sheet-source.ts` — 先讀分頁名稱、讀已處理、缺已處理時提醒、讀每列目前狀態
- [修改] `shared/constants/form.ts` — 退回原因四選一常數(現在沒有才加,寫回設下拉用)
- [修改] `shared/rules/publish.ts` — 已處理也上架、記排除名單擋下的列、圖片請求帶分頁
- [修改] `server/services/self-images.ts` — 跳過清單用請求帶的分頁名
- [新增] `shared/rules/review-writeback.ts` — 算寫回清單、算對試算表要做的操作
- [新增] `server/services/review-writeback-file.ts` — 寫回清單寫成檔案
- [修改] `server/services/listings-build.ts` — 打包時算寫回清單並寫檔、摘要印提醒
- [修改] `shared/rules/summary.ts` — 摘要印提醒
- [修改] `nuxt.config.ts` — `reviewWritebackPath` 設定
- [新增] `tools/ops/sheets-api.ts` — 讀金鑰、呼叫試算表 API
- [新增] `tools/ops/review-writeback.ts` — 寫回指令
- [修改] `shared/rules/sheet-merge.ts` — 加 `quoteSheet`、`parseUpdatedRows`(改動審查:放回試算表位置小工具)
- [修改] `.github/workflows/deploy.yml` — 拿掉每天更新、帶寫回清單路徑、正式站部署後寫回
- [修改] `server/sample/sheet.json` — 範例資料加已處理分頁
- [不進這張] `.claude/launch.json` — 本機設定(`localOnly`)

測試、文件、展示:

- [新增] `tests/unit/rules/review-writeback.test.ts` — UNIT-01～UNIT-08、UNIT-17～UNIT-21
- [修改] `tests/unit/rules/publish.test.ts` — UNIT-11～UNIT-14
- [修改] `tests/unit/rules/summary.test.ts` — UNIT-16
- [修改] `tests/unit/server/sheet-source.test.ts` — UNIT-09、UNIT-10、ERR-01
- [修改] `tests/unit/server/self-images.test.ts` — 跟著 `ImageRequest.sheet` 補欄位
- [新增] `tests/unit/server/review-writeback-file.test.ts` — UNIT-15
- [修改] `tests/unit/deploy-config.test.ts` — UNIT-22、UNIT-23
- [修改] `tests/e2e/self-post.spec.ts` — E2E-01
- [修改] `docs/operations.md`、`docs/sheet.md`、`docs/tech-v1.md`、`docs/architecture.md`、`docs/product.md`、`README.md`、`server/README.md`、`shared/README.md`、`tests/README.md` — 見作法第 14 步
- [修改] `tests/e2e/list.spec.ts` — 招生則數 50 → 51
- [修改] `tests/unit/rules/sheet-merge.test.ts` — `quoteSheet`、`parseUpdatedRows`
- [新增] `tools/ops/README.md` — 營運指令清單(改動審查)

## 測試項目

### 介面(UI)

- [x] **UI-01** 自助刊登表單送出後的話改成新文字(需求 12)— 手動 — ✅ 編輯頁「設定 → 簡報 → 確認訊息」重新整理後讀回逐字是「收到了。我們看過後才會上架,通常在每週更新時出現;沒有上架代表不符合刊登規範。」;確認過這份表單的作答代碼就是網站連的那份(佐證:截圖 sandbox/T-016/UI-01-確認訊息.jpg、頁面文字讀回;來源:線上表單,用開發帳號的編輯權限直接改)
  - 前置:營運者照 `docs/operations.md` 第 5 段貼完後
  - 預期:編輯頁「設定 → 簡報 → 確認訊息」是「收到了。我們看過後才會上架,通常在每週更新時出現;沒有上架代表不符合刊登規範。」
  - 判斷:讀確認訊息欄位的文字,跟上面逐字相同
  - 佐證:營運者給的截圖

### 狀態(STATE)

規則層的狀態轉換都寫成單元測試(自動),資料用 `tests/unit/rules/review-writeback.test.ts` 裡自己造的 `SheetRows`(今天固定 `2026-12-15`)。

- [x] **UNIT-01** 剛送出、沒勾通過 → 待審核、不搬(AC-1)— 自動 — ✅ 待審核一筆、目前已是待審核時不寫(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`AssertionError: expected [] to deeply equal [{ … 待審核 … }]`(暫時版本回空清單)
  - 前置:待審清單一列,時間戳記 `2026/12/15 下午 3:30:45`、通過空白、退回原因空白;目前狀態空白
  - 預期:一筆 `{ sheet: 'pending', id: 'S-20261215-153045', action: 'status', status: '待審核', listedOn: null }`
  - 判斷:`toEqual` 整筆
- [x] **UNIT-02** 勾通過且上架 → 搬到已處理、已上架、上架日期今天(AC-2)— 自動 — ✅ move/已上架/上架日期 2026-12-15(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`expected [] to deeply equal [{ action: move … }]`
  - 前置:同上但通過 `TRUE`、通過日期 `2026-12-15`;`listedIds` 含 `S-20261215-153045`
  - 預期:`{ action: 'move', status: '已上架', listedOn: '2026-12-15' }`
  - 判斷:`toEqual` 整筆
- [x] **UNIT-03** 填退回原因 → 搬到已處理、已退回(AC-3)— 自動 — ✅ move/已退回(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`expected [] to deeply equal [{ … 已退回 … }]`
  - 前置:退回原因「內容不符」,通過 `TRUE`(兩個都填時以退回為準)
  - 預期:`{ action: 'move', status: '已退回', listedOn: null }`
  - 判斷:`toEqual` 整筆
- [x] **UNIT-04** 勾通過但被跳過 → 留在待審清單、狀態寫原因(AC-4)— 自動 — ✅ 兩筆沒上架原因(格式、排除名單)(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`expected [] to deeply equal [ …沒上架… ]`
  - 前置:通過 `TRUE`;`skipped` 有一筆 `{ sheet: '待審清單', row: 2, reason: '開頭一小段不能有網址、電話、LINE、信箱或角括號' }`;另一列在 `blockedRows`
  - 預期:第一列 `status: '沒上架:開頭一小段不能有網址、電話、LINE、信箱或角括號'`;排除名單那列 `status: '沒上架:帳號在排除名單'`;兩筆都是 `action: 'status'`
  - 判斷:`toEqual` 兩筆
- [x] **UNIT-05** 已處理裡已上架、還在網站上 → 不產生項目(AC-5)— 自動 — ✅ 已處理不產生項目(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:一寫就過——斷言的是「沒有項目」,暫時版本本來就回空清單;同檔 UNIT-06 證明已處理有變時會產生項目
  - 前置:已處理一列,目前狀態「已上架」、上架日期 `2026-12-08`;`listedIds` 含它
  - 預期:寫回清單沒有這列
  - 判斷:`entries.filter(e => e.sheet === 'processed')` 長度 0
- [x] **UNIT-06** 已處理裡取消勾選 → 已下架(AC-6)— 自動 — ✅ 取消勾選、填退回原因都變已下架,已是已下架不寫(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`expected [] to deeply equal [{ … 已下架 … }]`
  - 前置:已處理一列,目前狀態「已上架」、通過空白;`listedIds` 不含它
  - 預期:`{ sheet: 'processed', action: 'status', status: '已下架' }`
  - 判斷:`toEqual`;同一列目前狀態已經是「已下架」時不產生項目;另一組「通過 `TRUE`、退回原因『內容不符』、目前狀態已上架」同樣得到 `已下架`(需求 6 填退回原因那條路)
- [x] **UNIT-07** 同一筆在兩個分頁、內容一樣 → 刪待審清單那份;內容不一樣 → 狀態寫重複(AC-8)— 自動 — ✅ 內容一樣 dropLeftover、不一樣「沒上架:跟已處理第 3 列重複」(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`expected [] to deeply equal [ dropLeftover … ]`
  - 前置:待審清單與已處理各一列同時間戳記;第一組其他欄全同,第二組「簡短說明」不同
  - 預期:第一組 `action: 'dropLeftover'`;第二組 `action: 'status', status: '沒上架:跟已處理第 2 列重複'`
  - 判斷:`toEqual`
- [x] **UNIT-08** 時間戳記解析不了、空列不寫(規格:錯誤)— 自動 — ✅ 時間戳記「昨天」進 unidentified、空列略過(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`expected [] to deeply equal [{ … 時間戳記看不懂 … }]`
  - 前置:一列時間戳記 `昨天`;一列全空(只有預先放的勾選框 `FALSE`)
  - 預期:都不在寫回清單;時間戳記壞的那列出現在回傳的 `unidentified`(列號 + 原因「時間戳記看不懂,無法寫回」)
  - 判斷:`toEqual`

### 行為(ACT)

- [x] **UNIT-09** 打包讀到已處理分頁(AC-5)— 自動 — ✅ rows.processed 一列、沒有提醒(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`AssertionError: Target cannot be null or undefined.`
  - 前置:`mapSheets(main, blocklist, pending, processed)`,processed 有標題列 + 1 列
  - 預期:`rows.processed` 長度 1,`warnings` 空
  - 判斷:`toEqual`
- [x] **UNIT-10** 已處理分頁不存在 → 照常、提醒一行(AC-7)— 自動 — ✅ processed 空陣列、提醒一行(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`expected undefined to deeply equal []`
  - 前置:`mapSheets(..., null)`
  - 預期:`ok: true`、`rows.processed` 是 `[]`、`warnings` 是 `['找不到「已處理」分頁,這次當成沒有已處理的列']`
  - 判斷:`toEqual`
- [x] **UNIT-11** 已處理裡勾通過的列照常上架、id 不變(AC-5)— 自動 — ✅ 資料檔有 S-20261208-100000、source self(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`expected undefined to be defined`
  - 前置:已處理一列時間戳記 `2026/12/08 上午 10:00:00`、通過 `TRUE`
  - 預期:資料檔有 `id: 'S-20261208-100000'`、`source: 'self'`
  - 判斷:`find` 到那則
- [x] **UNIT-12** 同 id 在兩個分頁只上架一次、以已處理為準(AC-8)— 自動 — ✅ 只上架一次、待審清單那份跳過原因「跟已處理第 2 列重複」;另加改動審查那組(已處理取消勾選、副本勾通過 → 不上架)(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:實作時 `expected [] to deeply equally contain { … }`;改動審查後兩條都先失敗(原因是舊的「id 重複」、副本照常上架)
  - 前置:已處理與待審清單各一列同時間戳記,都勾通過
  - 預期:資料檔只有一則該 id;`skipped` 有一筆 `sheet: '待審清單'`、原因 `id 重複(同第 2 列)`
  - 判斷:`filter(i => i.id === …).length === 1`、`toContainEqual`
- [x] **UNIT-13** 排除名單擋下的列記進 `blockedRows`(AC-4)— 自動 — ✅ blocked 1、blockedRows 一筆「帳號在排除名單」(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`expected undefined to deeply equal [ … ]`
  - 前置:待審清單一列 Threads 帳號 `bad.acc`,排除名單有 `bad.acc`
  - 預期:`summary.blocked === 1`,`summary.blockedRows` 一筆 `reason: '帳號在排除名單'`
  - 判斷:`toEqual`
- [x] **UNIT-14** 已處理那則的圖片請求帶 `sheet: '已處理'` — 自動 — ✅ imageRequests[0].sheet 是已處理(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`expected undefined to be '已處理'`
  - 前置:已處理一列圖片格有一個合格雲端硬碟網址
  - 預期:`imageRequests[0].sheet === '已處理'`
  - 判斷:`toBe`
- [x] **UNIT-15** 有設定路徑才寫寫回清單檔(AC-10 的前提)— 自動 — ✅ 有路徑寫成 JSON、空字串不建檔(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`Cannot find module '../../../server/services/review-writeback-file'`
  - 前置:暫存資料夾路徑;`writeReviewWriteback(plan, path)` 與 `writeReviewWriteback(plan, '')`
  - 預期:有路徑時檔案內容 `JSON.parse` 後等於 `plan`;空字串時不建檔
  - 判斷:`toEqual`、`existsSync` 為 false
- [x] **UNIT-16** 摘要印提醒(AC-7、AC-8)— 自動 — ✅ 摘要有「- 提醒:找不到「已處理」分頁…」(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`expected '## 刊登資料…' to contain '- 提醒:…'`
  - 前置:`formatSummary` 的 `warnings: ['找不到「已處理」分頁,這次當成沒有已處理的列']`
  - 預期:輸出含一行 `- 提醒:找不到「已處理」分頁,這次當成沒有已處理的列`
  - 判斷:`toContain`
- [x] **UNIT-17** 依 id 找列,不用打包時的列號(規格:錯誤)— 自動 — ✅ 寫到第 3 列、刪第 3 列(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`TypeError: planSheetOps is not a function`
  - 前置:寫回清單一筆 `id: 'S-20261215-153045'`、`row: 2`;目前待審清單那則在第 3 列(上面多插了一列)
  - 預期:`statusCells` 寫到第 3 列;`deleteRows` 是 `[3]`
  - 判斷:`toEqual`
- [x] **UNIT-18** 搬列依標題逐欄對值;已處理缺的標題補在最右邊 — 自動 — ✅ 補「簡短說明」到最右、整列依已處理欄序、補標題格 H1(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`TypeError: planSheetOps is not a function`;改動審查後新欄位 headerCells 先失敗再通過
  - 前置:待審清單標題 `[時間戳記, 你要刊登什麼, 簡短說明, 通過, 通過日期, 退回原因, 狀態]`;已處理標題少「簡短說明」、多「狀態」「上架日期」
  - 預期:`headerAdds.processed` 是 `['簡短說明']`;`appends[0]` 依已處理(補過的)標題順序排好,「狀態」=已上架、「上架日期」=`2026-12-15`
  - 判斷:`toEqual`
- [x] **UNIT-19** 待審清單沒有「狀態」欄時補在最右邊 — 自動 — ✅ 補「狀態」、狀態格 G2、標題格 G1(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`TypeError: planSheetOps is not a function`
  - 前置:待審清單標題沒有「狀態」
  - 預期:`headerAdds.pending` 是 `['狀態']`,`statusCells` 的欄位字母是補上去那欄
  - 判斷:`toEqual`
- [x] **UNIT-20** 已處理不存在時給建立用的標題列 — 自動 — ✅ createProcessed 是待審清單標題 + 狀態、上架日期(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`TypeError: planSheetOps is not a function`
  - 前置:`processedTable: null`
  - 預期:`createProcessed` 是待審清單標題(去掉「狀態」)+ `['狀態', '上架日期']`
  - 判斷:`toEqual`
- [x] **UNIT-21** 同 id 多列或找不到 → 進 `notFound`,不動 — 自動 — ✅ 兩筆 notFound(同時間戳記 2 列、找不到),不動(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`TypeError: planSheetOps is not a function`
  - 前置:寫回清單兩筆:一筆目前待審清單有兩列同時間戳記,一筆已被刪掉
  - 預期:`notFound` 兩筆(原因「同一個時間戳記有 2 列」「找不到這列」);`statusCells`、`appends`、`deleteRows` 都不含它們
  - 判斷:`toEqual`
- [x] **ACT-01** 對測試副本實跑:勾通過 → 搬走、已上架(AC-2)— 手動 — ✅ 勾通過的測試列搬到已處理第 2 列,狀態「已上架」、上架日期 2026-12-15;待審清單沒有那列;資料檔有 S-20261215-090001;已處理通過欄是 BOOLEAN 勾選框、退回原因是下拉(佐證:2026-12-15 打包輸出、寫回輸出「搬到已處理 2 列…建立了「已處理」分頁」、讀回兩個分頁與 dataValidation;來源:真試算表(改用正本,使用者決定 2026-12-15;待審清單原本沒有真投稿,只用標「測試」的假列))
  - 前置:測試副本(見工程待問)待審清單加一列合格的測試刊登、勾通過、通過日期今天;本機 `npm run generate` 時設 `NUXT_SHEET_ID=<副本代碼>`、`REVIEW_WRITEBACK_PATH=sandbox/T-016/writeback.json`
  - 步驟:1. 打包 2. `npx tsx tools/ops/review-writeback.ts --plan sandbox/T-016/writeback.json`(`SHEET_ID`、`GOOGLE_SA_JSON` 指向副本與本機金鑰)
  - 預期:1. `.output/public/data/listings.json` 有那則 2. 副本「已處理」最後一列是那則,狀態「已上架」、上架日期今天;待審清單沒有那列;「通過」格是勾選框
  - 判斷:用 Google Sheets 連接器讀兩個分頁比對;勾選框用 `spreadsheets.get` 讀那格的 `dataValidation.condition.type === 'BOOLEAN'`
  - 佐證:指令輸出、試算表讀取結果
- [x] **ACT-02** 對測試副本實跑:退回 → 搬走、已退回(AC-3)— 手動 — ✅ 退回列搬到已處理,狀態「已退回」;資料檔找不到 S-20261215-090002(佐證:同 ACT-01 那次寫回與讀回;來源:真試算表(改用正本,使用者決定 2026-12-15;待審清單原本沒有真投稿,只用標「測試」的假列))
  - 前置:同上,另一列填退回原因「內容不符」
  - 預期:已處理多一列狀態「已退回」;資料檔沒有那則
  - 判斷:讀分頁比對;`listings.json` 找不到該 id
- [x] **ACT-03** 對測試副本實跑:勾通過但說明有電話 → 留下、狀態寫原因(AC-4)— 手動 — ✅ 說明含電話的列留在待審清單,狀態逐字是「沒上架:開頭一小段不能有網址、電話、LINE、信箱或角括號」(佐證:同 ACT-01 那次讀回;來源:真試算表(改用正本,使用者決定 2026-12-15;待審清單原本沒有真投稿,只用標「測試」的假列))
  - 前置:一列說明含 `0912345678`、勾通過
  - 預期:那列還在待審清單,狀態「沒上架:開頭一小段不能有網址、電話、LINE、信箱或角括號」
  - 判斷:讀那列「狀態」格逐字比對
- [x] **ACT-04** 對測試副本實跑:已上架再更新一次 → 照常、網址不變(AC-5)— 手動 — ✅ 再打包一次,資料檔照樣有那則、.output/public/p/S-20261215-090001.html 存在;寫回輸出「沒有要寫的列」(佐證:第二次打包與寫回輸出;來源:真試算表(改用正本,使用者決定 2026-12-15;待審清單原本沒有真投稿,只用標「測試」的假列))
  - 前置:ACT-01 搬過去的那則
  - 步驟:再打包一次、再跑寫回
  - 預期:資料檔照樣有那則、`/p/<同一個 id>` 有產生;寫回指令輸出「沒有要寫的列」
  - 判斷:`.output/public/p/<id>.html` 存在;指令輸出逐字比對
- [x] **ACT-05** 對測試副本實跑:已處理取消勾選 → 網站沒有、已下架(AC-6)— 手動 — ✅ 已處理取消勾選後資料檔 0 則;已處理那列狀態「已下架」(佐證:第三次打包、寫回「寫狀態 1 格」、讀回;來源:真試算表(改用正本,使用者決定 2026-12-15;待審清單原本沒有真投稿,只用標「測試」的假列))
  - 前置:ACT-01 那則在已處理取消勾選「通過」
  - 預期:資料檔沒有那則;已處理那列狀態「已下架」
  - 判斷:同上
- [x] **ACT-06** 對測試副本實跑:已處理分頁改名 → 照常更新、提醒(AC-7)— 手動 — ✅ 已處理改名「已處理X」後打包成功、摘要有「- 提醒:找不到「已處理」分頁,這次當成沒有已處理的列」;寫回輸出「建立了「已處理」分頁」並搬入新通過列;測完已刪自動建的分頁、改回原名(佐證:第四次打包與寫回輸出、讀回分頁名稱;來源:真試算表(改用正本,使用者決定 2026-12-15;待審清單原本沒有真投稿,只用標「測試」的假列))
  - 前置:副本「已處理」改名「已處理X」
  - 預期:打包成功、摘要有「- 提醒:找不到「已處理」分頁,這次當成沒有已處理的列」;寫回時建一個新的「已處理」(結束後把副本改回來)
  - 判斷:讀打包輸出;讀副本分頁名稱
- [x] **ACT-07** 同一列複製到兩個分頁 → 網站一則、摘要提醒(AC-8)— 手動 — ✅ 複製到待審清單的列:資料檔那個 id 只有 1 則;摘要跳過清單是「跟已處理第 2 列重複」(項目原寫 `id 重複`,是審查改成只認已處理之前的寫法,實際行為照單);寫回後待審清單那列狀態「沒上架:跟已處理第 2 列重複」(佐證:第五次打包摘要、資料檔計數、讀回;來源:真試算表(改用正本,使用者決定 2026-12-15;待審清單原本沒有真投稿,只用標「測試」的假列))
  - 前置:把已處理裡一列整列複製貼到待審清單最下面,改一個字的說明
  - 預期:資料檔那個 id 只有一則;摘要跳過清單有 `id 重複`;寫回後待審清單那列狀態「沒上架:跟已處理第 N 列重複」
  - 判斷:讀資料檔、摘要、副本

### 異常與邊界(ERR)

- [x] **ERR-01** 必要分頁缺 → 打包失敗、說缺哪個(規格:錯誤)— 自動 — ✅ 缺待審清單 → SHEET_FORMAT「找不到分頁「待審清單」」(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`TypeError: pickSheetRanges is not a function`
  - 前置:`pickSheetRanges(['總表', '排除名單'])`
  - 預期:`{ ok: false, error: { code: 'SHEET_FORMAT', message: '找不到分頁「待審清單」' } }`
  - 判斷:`toEqual`
- [x] **ERR-02** 寫回失敗(機器人只有檢視權限)→ 網站照常、摘要列出沒處理到的列(AC-9)— 手動 — ✅ 寫回輸出第一行「網站已更新成功;試算表有 1 列沒寫回,下次更新會再試」,表格列出 待審清單 第 3 列「停在「加到已處理」:HTTP 403」,結束碼 1;跑前跑後讀兩個分頁 diff 完全相同;打包產物有 S-20261215-090006(佐證:指令輸出、diff;來源:真試算表正本。沒改共用權限,改用同一支程式只換成唯讀通行證跑,Google 回的是同一種 403 拒絕寫入,使用者決定機器人維持編輯者 2026-12-15)
  - 前置:測試副本把服務帳號改成「檢視者」;待審清單一列勾通過
  - 步驟:打包、跑寫回
  - 預期:打包產物有那則;寫回指令結束碼 1,輸出第一行「網站已更新成功;試算表有 1 列沒寫回,下次更新會再試」並列出列號;副本沒有被改
  - 判斷:`echo $?` 是 1;讀副本比對前後相同
  - 佐證:指令輸出(結束後把權限改回編輯者)
- [x] **ERR-03** 搬列做到一半(加到已處理成功、刪列失敗)→ 下次補完(規格:錯誤「不能先刪後寫」)— 自動 — ✅ dropLeftover 只刪不加(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`TypeError: planSheetOps is not a function`
  - 前置:`planSheetOps` 的輸入:已處理已經有那列(內容一樣),寫回清單同 id 是 `dropLeftover`
  - 預期:`deleteRows` 含待審清單那列、`appends` 是空的
  - 判斷:`toEqual`
- [x] **ERR-04** `--dry-run` 不寫任何一格 — 手動 — ✅ `--dry-run` 輸出「會搬到已處理 2 列、寫狀態 1 格…會建立「已處理」分頁…待審清單要刪的列:3、2」,結束碼 0;跑前跑後讀兩個分頁 diff 完全相同(佐證:指令輸出、diff 無差異;來源:真試算表(改用正本,使用者決定 2026-12-15;待審清單原本沒有真投稿,只用標「測試」的假列))
  - 前置:測試副本、ACT-01 的資料
  - 步驟:加 `--dry-run` 跑
  - 預期:輸出列出要搬的列與要寫的狀態;副本沒有改
  - 判斷:讀副本前後比對

### 部署設定(自動)

- [x] **UNIT-22** 沒有每天自動更新、手動按照常可以(AC-11)— 自動 — ✅ 沒有 schedule、cron,有 workflow_dispatch(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`expected 'name: 更新網站…' not to contain 'schedule:'`
  - 前置:讀 `.github/workflows/deploy.yml`
  - 預期:不含 `schedule:`、不含 `cron:`;含 `workflow_dispatch:`
  - 判斷:`not.toContain`、`toContain`
- [x] **UNIT-23** 寫回只在正式站、部署之後(AC-10)— 自動 — ✅ 寫回步驟在正式站部署之後、只在 main(佐證:2026-12-15 `npx vitest run`(這張單相關 8 個測試檔)全過;來源:假資料)。先失敗:`expected 'name: 更新網站…' to contain 'review-writeback.ts'`
  - 前置:讀 `.github/workflows/deploy.yml`
  - 預期:含 `review-writeback.ts`;那一步的 `if:` 是 `github.ref_name == 'main'`;它在「部署到 Cloudflare(正式站)」那步之後
  - 判斷:找兩個步驟在檔案中的位置,寫回那步的位置大於部署那步;那步前三行內含 `if: github.ref_name == 'main'`

### 網站(E2E)

- [x] **E2E-01** 範例資料的已處理裡勾通過那則有詳情頁、取消勾選那則沒有(AC-5、AC-6)— 自動 — ✅ A 有詳情頁與「自助刊登」標記、B 是已下架頁(佐證:`npm run test:e2e:dev -- tests/e2e/self-post.spec.ts tests/e2e/list.spec.ts` 48 過 1 略過,含 list「20 → 40 → 51」;來源:範例資料)。先失敗:範例資料暫時拿掉「已處理」分頁重跑 → `expect(locator).toContainText … element(s) not found`,跑完還原
  - 前置:範例資料「已處理」兩列(A 勾通過、B 不勾)
  - 步驟:開 `/p/<A 的 id>`、`/p/<B 的 id>`
  - 預期:A 顯示詳情、有「自助刊登」標記;B 是已下架頁
  - 判斷:A 的標題文字含 A 的說明開頭;B 頁面含已下架頁的固定文字

### 文件(DOC)

- [x] **DOC-01** `docs/operations.md` 有四段(AC-12)— 手動 — ✅ 四段都在:第 3 段「下架已上架的自助刊登」、第 8 段「機器人帳號要是編輯者」、第 9 段「狀態的意思」、第 10 段「搬錯的列搬回來」(另有第 11 段改錯名)(佐證:`grep -n` 輸出)
  - 預期:有「確認機器人帳號是編輯者」「狀態的意思」「下架已上架的自助刊登」「搬錯的列搬回來」四個標題
  - 判斷:`grep` 四個標題各一筆
- [x] **DOC-02** 搜尋全專案沒有每天自動更新的說法(需求 11)— 手動 — ✅ README 與 docs 只剩技術設計兩條決策紀錄(第 472 行 2026-12-11 舊決策,照 plan 審查不改;第 486 行 T-016 新決策寫「拿掉」)(佐證:`grep -rn` 輸出)
  - 預期:`grep -rn "00:10\|每天一次\|每天固定\|每天的自動更新\|每天自動更新" README.md docs` 沒有結果(決策紀錄寫「拿掉」的那行除外)
  - 判斷:指令輸出

### 防呆對照

- 輸入(狀態欄由程式寫):營運者不填;寫回時只寫「狀態」「上架日期」兩欄與搬列 → UNIT-01～UNIT-07
- 資料量(不設上限):一次寫回用批次 API(一次 `values:append`、一次 `values:batchUpdate`、一次刪列)→ ACT-01
- 狀態與流程(待審核 → 已上架/沒上架/已退回/已下架;搬錯能搬回):UNIT-01～UNIT-07;搬回來的做法寫進營運說明 → DOC-01
- 錯誤(已處理不存在、寫回失敗、不能先刪後寫):UNIT-10、ACT-06、ERR-02、ERR-03
- 權限(機器人要能編輯;只改待審清單和已處理):寫回只碰這兩個分頁 → UNIT-17～UNIT-21;權限不足 → ERR-02
- 顯示(上架日期台北日期 `YYYY-MM-DD`):沿用 `toTaipeiDate` → UNIT-02
- 安全(不新增金鑰;寫回內容不含新資料):寫回清單只放分頁、列號、id、狀態、日期 → UNIT-15;用既有 `GOOGLE_SA_READONLY_JSON` → UNIT-23

## 測試結果

結果直接勾在上面的「測試項目」,全部已勾;驗證版本:tree:f661c086d4fa。

## 驗收把關

第 1 次把關(2026-12-15,大改動,派 acceptance-reviewer;依據:過程中出現過 🔴、審查後改過單和 plan)。把關版本 tree:f661c086d4fa。

結論:12 條驗收條件全部達成。有兩處佐證跟驗收條件寫的情況不完全一樣(AC-1、AC-9),但都足以證明那一條。

| 驗收條件 | 結果 | 對應測試 | 說明 |
|---|---|---|---|
| AC-1 | ✅ 達成 | UNIT-01 | 只有規則層單元測試證明產生「待審核」;寫狀態格這條路在 ACT-03 實跑證明過 |
| AC-2 | ✅ 達成 | UNIT-02、ACT-01 | 真試算表實跑:搬到已處理、已上架、上架日期當天、資料檔有 |
| AC-3 | ✅ 達成 | UNIT-03、ACT-02 | |
| AC-4 | ✅ 達成 | UNIT-04、UNIT-13、ACT-03 | 狀態文字逐字比對 |
| AC-5 | ✅ 達成 | UNIT-05、UNIT-09、UNIT-11、ACT-04、E2E-01 | 第二次打包後同網址頁面檔還在 |
| AC-6 | ✅ 達成 | UNIT-06、ACT-05、E2E-01 | |
| AC-7 | ✅ 達成 | UNIT-10、UNIT-16、ACT-06 | 打包紀錄有提醒那行 |
| AC-8 | ✅ 達成 | UNIT-07、UNIT-12、UNIT-16、ACT-07 | 提醒在摘要的「跳過」清單,寫「跟已處理第 2 列重複」 |
| AC-9 | ✅ 達成 | ERR-02 | 改用唯讀通行證得到同一種 403(使用者決定);跑前跑後相同 |
| AC-10 | ✅ 達成 | UNIT-15、UNIT-23 | 寫回只在 main、正式站部署之後 |
| AC-11 | ✅ 達成 | UNIT-22 | schedule 已拿掉,workflow_dispatch 還在 |
| AC-12 | ✅ 達成 | DOC-01 | operations 第 3、8、9、10 段 |

- 多做的:沒有(大改動,不逐段對)
- 超出範圍:沒有(腳本結果)
- 寫死、影響範圍少列:大改動不在這裡查
- 兩段判定不一樣:不適用

## 審查結果

- plan 審查:🔴 4、🟡 5,全部採納(使用者決定,2026-12-15),完整回報見 `plan/T-016-review.md`。
- 改動審查(需求盲審、慣例審、架構審):🔴 2、🟡 8,全部採納;兩題維持現狀(使用者決定,2026-12-15)。處理見 `plan/T-016-review.md`。

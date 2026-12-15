# T-016 審查紀錄

## 2026-12-15 plan 審查
審的版本:plan(當時還沒有程式)

### plan-reviewer
結論:修正後可做。分層、寫回時機、「先加到已處理再刪」的順序都站得住;但搬列用的寫法會把刊登者寫的字當公式執行、範例資料會弄壞一條既有 e2e、有一條測試和幾段文件寫得不夠具體,實作者沒辦法照著直接做。

超出範圍
- 作法第 15 步:單上需求 12 寫的是「表單在線上,由營運者貼上」,plan 卻改成由實作者用 Chrome 去改線上表單。收斂做法:第 15 步改成把新文字寫進 `docs/operations.md` 第 5 段「目前的設定」,由營運者貼上;UI-01 的前置改成「營運者貼完後」,佐證改成營運者給的截圖。
- 作法第 12 步的 `--dry-run`、第 14 步新增的 `tools/README.md`:單上沒有要求,改動不大。不做的話,ERR-04 跟這個新檔一起拿掉;要留的話,在 plan 寫明是附帶的。

🔴 必修
- [現在] 搬列用 `USER_ENTERED` 寫入整列,刊登者的「簡短說明」以 `=`、`+` 開頭會被當公式執行;專案慣例一律 RAW(`tools/ops/import-muse.ts:85`)。建議:流程 6 改 RAW,另外用 `values:batchUpdate`(`USER_ENTERED`)只寫「通過」欄的 `TRUE`/`FALSE`。
- [現在] 範例資料 A 列是招生,招生入口從 50 則變 51 則,`tests/e2e/list.spec.ts:109-115`「20 → 40 → 50」會失敗。建議:第 16 步寫明改成 `'20 → 40 → 51'`、`toHaveCount(51)`。
- [現在] ERR-01「用假 fetch」做不到(`readGoogle` 沒匯出、取 token 會連 Google)。建議:第 3 步加匯出的純函式 `pickSheetRanges(titles)`,ERR-01 改測它。
- [現在] 第 14 步幾份文件沒寫要改成什麼(`docs/sheet.md` 第 1、4、9 段、`docs/operations.md` 第 4 段的 HTTP 400、三份 README、搬回來的實際步驟)。建議:每份各補一句「哪一段 → 改成什麼」,沒要改的 README 從修改檔案拿掉。

🟡 建議
- [現在] 搬過去的列號用「最後一列 + 第幾筆」算,中間有空列會對不上。建議:用 append 回應的 `updates.updatedRange` 取實際列號。
- [現在] 寫寫回清單檔失敗會讓整次打包失敗,跟需求 9 相反。建議:try/catch,失敗時摘要提醒。
- [送出前] 需求 6「在已處理填退回原因 → 已下架」沒有測試。建議:UNIT-06 加一組。
- [送出前] 時間戳記壞掉或重複的列,每次更新都讓寫回步驟紅燈。建議:只有 API 失敗才結束碼 1,notFound/unidentified 只列摘要。
- [送出前] 營運者手動建「已處理」漏標題,打包會整次失敗。建議:營運說明寫「不要手動建,第一次寫回會自動建」。

⚪ 可略:行號引用小誤差(`import-muse.ts:88` 應為 `:103`/`:116`,`listing.ts:61` 應為 `:68`);影響範圍漏寫 `SheetRows.reviewState`;重複訊息「id 重複(同第 2 列)」沒說是哪個分頁;DOC-02 搜尋字抓不到 README 第 40 行;技術設計第 441 行是舊決策,建議另加新決策不改舊的;plan 第 2 步型別少 `unidentified`。

需要使用者決定
- 改單兩處:需求 1 拿掉「已通過等上架」、需求 13 改成「確認是編輯者」。
- 「已處理」改錯名時:照 plan 自動建新的、營運說明補怎麼合回去(建議);或不自動建。

### 處理
- 範圍:第 15 步改回由營運者貼(採納);`--dry-run` 保留並標附帶、`tools/README.md` 拿掉(採納)。
- 🔴 RAW 寫入:採納,改在實作清單第 12 步流程 6、6b。
- 🔴 list.spec 50 → 51:採納,寫進第 16 步。
- 🔴 ERR-01 改測 `pickSheetRanges`:採納,第 3 步。
- 🔴 文件逐段寫清楚:採納,實作清單第 14 步。
- 🟡 五項:全部採納(updatedRange、寫檔 try/catch、UNIT-06 加退回原因、只有 API 失敗才紅燈、不要手動建已處理)。
- ⚪:行號、`reviewState`、`unidentified`、DOC-02 搜尋字、技術設計另加新決策已改;重複訊息不帶分頁名不改(改了會動既有跳過原因文字與測試)。
- 使用者決定(2026-12-15):單改兩處;已處理改錯名時自動建。

## 2026-12-15 改動審查
審的版本:tree:7a6225ccb4407c8f00fec8bd85e6304700054217

### diff-blind-reviewer
結論:需求大致都有做到,但有一種情況不符:同一筆在兩個分頁都有,而且兩邊「通過」勾得不一樣。

🔴 必修
- [現在] 不符第 8 條:已處理那列取消勾選(狀態仍是已上架)、同一筆在待審清單的副本勾了通過 → 網站從待審清單那份上架、摘要沒有重複提醒、待審清單那列被寫成「沒上架:跟已處理第 2 列重複」但其實在網站上(tsx 實跑 `mapSheets`、`buildListingsFile`、`computeReviewWriteback` 驗證)。證據:`shared/rules/publish.ts:137-139`、`shared/rules/review-writeback.ts:98-106`。建議:`publishFormRows` 先收已處理所有有時間戳記的 id,待審清單遇到同 id 直接記跳過(原因「跟已處理第 N 列重複」),不上架。

需要決定
- 兩分頁內容完全一樣時刪待審清單那份(第 8 條沒要求刪):① 保留(建議,補救搬到一半要靠它) ② 拿掉。
- 寫回第一步(讀分頁)就失敗時,摘要只寫「寫回沒有開始」不列列號:① 保留(建議) ② 改成列出清單所有列。

⚪ 可略:`--dry-run` 需求沒提;「id 重複(同第 2 列)」沒寫分頁;寫回失敗時整份清單都列成沒處理到(含已寫成功的)。

高風險改動:`tools/ops/sheets-api.ts` 用寫入權限並會刪整列;寫入用的金鑰名稱叫 `GOOGLE_SA_READONLY_JSON`;打包改成先讀分頁名稱、缺分頁訊息不同。

### diff-convention-reviewer
結論:大方向照專案慣例。分層、錯誤格式、寫試算表用純文字、摘要格式都對得上。沒踩到已知的坑,沒有資安漏洞。

🟡 建議
- 分頁代碼 → 中文名對照表寫了兩份(`shared/rules/review-writeback.ts:164`、`tools/ops/review-writeback.ts:19`)。建議匯出 `REVIEW_SHEET_TITLE` 共用。
- `UNAPPROVED_VALUE` 沒人用,`tools/ops/review-writeback.ts:177` 寫死 `'TRUE'`/`'FALSE'`。建議改用兩個常數。
- `parseUpdatedRows`(工具檔、沒測試)與 `quoteSheet`(放在寫回規則檔)搬到 `shared/rules/sheet-merge.ts` 的 `columnLetter` 旁,`sheet-merge.test.ts` 補 `parseUpdatedRows` 單格與範圍兩種。
- 寫回指令讀清單檔沒檢查格式就用(`tools/ops/review-writeback.ts:79`)。建議先確認 `entries`、`unidentified` 是陣列,不是就丟「寫回清單格式不對」。
- `tests/README.md` 沒補兩個新測試檔;`tools/` 沒有 README。建議補,並新增 `tools/ops/README.md`。

⚪ 可略:`sheets-api.ts:42` 逾時 30000 沒取名;`PENDING_STATUS_HEADER` 與 `PROCESSED_EXTRA_HEADERS.status` 同字;「找不到這列」等原因沒放常數;`reasonFor` 的 `blockedRows.includes` 多餘;寫回清單檔沒先寫暫存再改名。

建議補進專案知識:待審清單與已處理欄位結構要一致,改表單題目時已處理舊列那欄會空白。

### arch-reviewer
結論:結構沒變亂,三層分工照架構文件,引用方向全部合規。有一處偏離技術設計:「共用接口」段沒有更新。

🔴 必修
- `docs/tech-v1.md`「共用接口」段(137-139、167 行)還是舊形狀。建議第 171 行後補「// T-016」段:`SheetResult.warnings`、`ImageRequest.sheet`、`SheetRows.processed`/`reviewState`、`BuildSummary.blockedRows`/`warnings`、`ReviewWritebackPlan`/`ReviewWritebackEntry`、`computeReviewWriteback`、`planSheetOps`、`writeReviewWriteback` 簽名;137-139 行 `SheetResult` 一起改。

🟡 建議
- `sheets-api.ts` 為了 `quoteSheet` 引用寫回專用規則檔。建議搬到 `shared/rules/sheet-merge.ts`。
- 指令自己重算欄位位置、補標題格、「通過」「退回原因」欄號與 TRUE/FALSE(`tools/ops/review-writeback.ts:113-115,139-147,168-177`),`planSheetOps` 已算過。建議 `SheetOps` 多回傳 `headerCells`、`processedCols`、兩個欄號,`appendApproved` 直接回 TRUE/FALSE。
- 寫回指令 288 行接近 300 行警訊,`main()` 一路做到底。建議每一步拆小函式。

⚪ 可略:常數檔裡組訊息的小函式沿用既有寫法;寫回型別放 `listing.ts`。

### 處理
- 盲審 🔴 兩分頁同 id、勾選不同:採納。`shared/rules/publish.ts` 先收已處理所有 id,待審清單同 id 一律跳過(原因「跟已處理第 N 列重複」);`tests/unit/rules/publish.test.ts` UNIT-12 預期改成新原因,另加一條「已處理取消勾選、待審清單副本勾通過」。先失敗:兩條都失敗(跳過原因是舊的「id 重複」、副本照常上架)。
- 盲審兩題:維持(使用者決定,2026-12-15)。內容相同時刪待審清單那份;寫回第一步就失敗時只寫「寫回沒有開始」。
- 架構審 🔴 共用接口段:採納,`docs/tech-v1.md` 改 `SheetResult`、`ImageRequest`,補「T-016」段。
- 架構審 🟡 `quoteSheet` 放錯層、指令重算欄位、`main()` 太長:採納。`quoteSheet`、`parseUpdatedRows` 搬到 `shared/rules/sheet-merge.ts`(補測試);`SheetOps` 多回傳 `headerCells`、`processedCols`、`approvedCol`、`rejectCol`,`appendApproved` 直接是 TRUE/FALSE;指令拆成 `createProcessedSheet`、`writeHeaders`、`appendRows`、`setApprovedAndValidation`、`writeStatus`、`deletePendingRows`。
- 慣例審 🟡:對照表共用 `REVIEW_SHEET_TITLE`、改用 `APPROVED_VALUE`/`UNAPPROVED_VALUE`、讀清單先檢查格式(`isReviewWritebackPlan`,補測試)、補 `tests/README.md`、新增 `tools/ops/README.md`:全部採納。
- 慣例審 ⚪:「找不到這列」「同一個時間戳記有 N 列」改成常數、拿掉 `reasonFor` 多餘判斷(採納);逾時沒取名、狀態標題同字、寫檔沒用暫存檔(不改)。
- 慣例審「補進專案知識」:S8 寫回時一起問。
- 使用者決定(2026-12-15):全部照建議。

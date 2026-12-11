# T-002 審查紀錄

## 2026-12-11 plan 審查
審的版本:plan(當時還沒有程式)

### plan-reviewer
結論:修正後可做。範圍和分層都對,實作清單也夠細;要修的是幾條測試寫得不夠精確或彼此矛盾,另外有一個小地方 plan 和實作清單講法對不上。

🔴 必修
- ERR-02 有三筆資料(`加賴 abc123`、`a@b.co`、`<script>`)不到 10 字,會先被字數規則擋下;預期寫中文原因,`checkExcerpt` 回的是代號。建議補到 10 字以上,預期改成代號。
- ERR-07、ERR-08 沒列測試檔;ERR-07 的呼叫少了 `sheetId`、`credentialsJson`。建議加 `tests/unit/server/sheet-source.test.ts`,補齊參數。
- UNIT-11、UNIT-18、ERR-03 的資料指到實作清單,但實作清單沒寫。建議直接寫出。
- plan 第 4 步寫 `SheetTable`,實作清單是 `SheetRecord`、`SheetResult`;`parseMainRow` 參數前後不一。建議統一。

🟡 建議
- 打包失敗時執行摘要沒寫原因(技術設計要求顯示)。建議丟錯前寫一行摘要,MAN-02 加一條。
- 排除名單只比對 Threads、IG 欄;Threads 欄填別的帳號時,貼文網址的帳號不會被比對。建議三個帳號都比對,UNIT-15 補一列。
- AC-9 實際打包失敗只測了讀不到,沒測缺欄位。建議 MAN-01 加改掉「類型」標題再打包一步。
- 範本 CSV 用固定日期,過 30 天預期會變。建議 MAN-01 前先把日期改成當天往前推。

⚪ 可略:UNIT-01 可併進既有 `listing.test.ts`;試算表地區設成美國時日期格式會被判錯,`docs/sheet.md` 提醒設成台灣;`google-auth-library` 在預先產生時能不能跑,第一次 generate 就知道。

需要你決定
- 到期日:① 照單,30 天前的不顯示,技術設計改(建議) ② 照技術設計,改單 AC-3。
- 正式站與測試站共用同一組 `SHEET_ID` 祕密:① 這張不處理,正式上線前另開單拆開(建議) ② 這張就拆兩組。

### 處理
使用者決定:內容不到期(單 AC-3、AC-4 改寫)、正式站與測試站先共用試算表、審查意見全部照改(2026-12-12)。
- 🔴 ERR-02 字數與回傳代號:採納,改在 plan ERR-02(資料補到 10 字以上,預期改代號)。
- 🔴 ERR-07、ERR-08 沒列測試檔、參數不齊:採納,改在 plan「修改檔案」加 `tests/unit/server/sheet-source.test.ts`,ERR-07、ERR-08 補參數。
- 🔴 UNIT-11、UNIT-18、ERR-03 資料指到實作清單:採納,改在 plan 這三條直接寫出資料與預期代號。
- 🔴 型別名稱與 `parseMainRow` 參數不一:採納,改在 plan 第 4、7 步與實作清單第 7 步。
- 🟡 失敗時摘要寫原因:採納,改在 plan 第 8、11 步(`formatBuildError`)、UNIT-18、MAN-02。
- 🟡 排除名單比對貼文網址帳號:採納,改在 plan 第 7 步、UNIT-15、實作清單第 7 步。
- 🟡 AC-9 用真試算表測缺欄位:採納,改在 MAN-01 第 4 步。
- 🟡 範本日期固定:採納,改在 MAN-01 前置與實作清單第 14 步。
- ⚪ UNIT-01 併進 `listing.test.ts`:採納,改在「修改檔案」。
- ⚪ 試算表地區設台灣:採納,寫進 plan 備註與實作清單第 14 步。
- ⚪ `google-auth-library` 能不能在預先產生時跑:第一次 generate 時確認,不改 plan。
- 需要你決定兩項:使用者選內容不到期(不採用照單 30 天)、祕密先共用。

## 2026-12-12 改動審查
審的版本:tree:c7e6c0f6137183270e456ccc0cfb399594299fc6

### diff-blind-reviewer
結論:有一條需求沒做到(試做 1 的計時沒寫回技術設計),另有一處需求以外的改動。其餘需求和驗收條件都對得上程式。
- 🔴 需求 8、AC-12:試做 1 量到的時間沒寫進技術設計(`docs/tech-v1.md` 試做 1 仍是「待試」)。要人實際操作。
- 🟡 `.obsidian/` 出現在改動裡,跟需求無關,別加進 commit。
- ⚪ 產品規劃與技術設計拿掉 30 天到期的文字,與決定一致;費用、行政區、機構三欄多檢查,技術設計錯誤表有寫。
- 需要決定:同一 id 第一列是已下架或不合格、第二列上架時放第二列、摘要不列重複(`shared/rules/publish.ts:50-72`)。① 保留(建議) ② 只要有重複 id 都列進摘要。
- 高風險(對得上需求,請人工看):deploy 把兩個祕密傳給打包;新增 `google-auth-library`;正式站與測試站共用 SHEET_ID。

### diff-convention-reviewer
結論:大致照專案慣例寫,幾處不照慣例但不會讓功能出錯;沒有踩到已知的坑,沒找到資安漏洞。
- 🟡 `server/services/build-summary.ts:6` 直接讀 `process.env.GITHUB_STEP_SUMMARY`,違反「環境變數只在 nuxt.config 讀」。建議改由 `runtimeConfig` 傳入。
- 🟡 `shared/rules/parse.ts:39` 類別上限 3 寫死。建議加 `CATEGORIES_COUNT`。
- 🟡 `SKIP_REASONS` 文字把字數、上限、狀態清單又寫一份。建議用常數組字串。
- 🟡 `sheet-source.ts:16` 逾時沒放共用常數。建議移到 `shared/constants/sheet.ts` 叫 `SHEET_FETCH_TIMEOUT_MS`。
- 🟡 `sheet-source.ts:80` 回應用 `as` 直接轉型、沒註明。建議補註解或驗證每格是字串。
- 🟡 `findForbiddenContent` 回布林,建議改名 `hasForbiddenContent`。
- ⚪ 試算表代碼沒 `encodeURIComponent`;`server/` 用相對路徑引用 `shared/` 是為了單元測試,不用改。
- 需要決定:本機 `npm run test:e2e` 沒帶範例資料設定會打包失敗。① 在 `playwright.config.ts` 的 `webServer` 加 `env: { NUXT_LISTINGS_SOURCE: 'sample' }`(建議) ② 維持只靠 README。

### arch-reviewer
結論:結構沒有變亂,引用方向對,接口與技術設計對得上;只有一處讀環境變數違反架構文件寫法。
- 🟡 同慣例審第一條(`build-summary.ts:6` 讀環境變數)。
- ⚪ 技術設計接口段可補 `writeBuildSummary`;`.obsidian/` 不該帶進來。
- 需要決定:常數與型別層內部互相引用(`shared/types/listing.ts:1` 引用常數的型別、`SheetColumn` 定義在常數檔)。① 架構文件補「同層可以互相引用,只能引用型別」(建議) ② 把 `SheetColumn` 搬到 `shared/types/`,型別檔自己定義。
- 建議更新架構文件「新東西放哪」:打包時碰外部的事放 `server/services/`;打包產生的資料檔放 `server/routes/`。

### 處理
使用者決定:全部照建議(2026-12-12)。
- 🔴 試做 1 沒寫回技術設計:不是漏做,要使用者建好服務帳號並合進 dev 後量(MAN-05),送出前列為測不到。
- 🟡 `.obsidian/`:不進 commit。
- 🟡 環境變數只在 nuxt.config 讀:採納,`nuxt.config.ts` 加 `runtimeConfig.buildSummaryPath`,`writeBuildSummary(text, summaryPath)`,路由傳入。
- 🟡 類別上限寫死:採納,加 `CATEGORIES_COUNT`,`parse.ts` 改用。
- 🟡 `SKIP_REASONS` 重寫上限:採納,狀態、類別數、行政區、開頭一小段、換行、費用改用常數組字串。
- 🟡 逾時常數:採納,`SHEET_FETCH_TIMEOUT_MS` 移到 `shared/constants/sheet.ts`。
- 🟡 `as` 轉型:採納,補註解說明 `FORMATTED_VALUE` 回文字。
- 🟡 布林函式名稱:採納,改名 `hasForbiddenContent`。
- ⚪ 試算表代碼編碼:採納,加 `encodeURIComponent`。
- 決定 重複 id:保留(第一列不是合格上架列時,放第二列)。
- 決定 e2e 設定:採納,`playwright.config.ts` 的 `webServer.env` 帶 `NUXT_LISTINGS_SOURCE: 'sample'`(使用者同意多改這個檔)。
- 決定 架構文件:採納,分層表「常數與型別」補同層引用,「新東西放哪」加 `server/services/`、`server/routes/` 兩列;技術設計接口段補 `writeBuildSummary`。

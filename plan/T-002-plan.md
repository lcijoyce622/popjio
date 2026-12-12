---
ticket: T-002
status: shipped
size: 大
mode: 陪跑
branch: feat/T-002-sheet-source
verified: tree:e2150d9b5becd114338d471acc77dd7ae59a2ccf
updated: 2026-12-12
---

# T-002 plan:試算表與資料讀取

對應的單:T-002(單放在 `~/code/my-tickets/popjio/tickets/T-002.md`;位置用 `python3 ~/code/ai-config/hooks/scripts/card_location.py` 查)。需求、驗收條件、規格檢查都在單上,這裡只寫工程的部分。實作清單:`.git/task/T-002/brief.md`。

## 契約(工程面)

- 完成條件:單上 AC-1～AC-12 全部通過;另加:型別檢查、lint、排版檢查、單元測試、e2e 在本機與 CI 都過;`npm audit --audit-level=high` 沒有高風險;打包產物 `.output/public` 裡找不到服務帳號金鑰的任何片段。
- 不做(工程面):不做任何畫面(T-003、T-004);不讀待審清單、不處理自助刊登的列(T-007);不寫試算表(T-009);部署 workflow 只加讀試算表的環境變數,不改觸發、不改部署步驟;不動 `design/`;`docs/product.md` 只改「到期」相關的段落與決策紀錄;縣市不加「北中南東離島」分組(T-003 做篩選時再加)。
- 分流:大(碰到資料結構、新流程(打包時讀資料)、套件、安全(服務帳號金鑰)、共用層 `shared/rules/`)
- 要使用者自己做的(開帳號、放金鑰不能代做):建唯讀服務帳號、匯入範本建測試試算表並只分享給服務帳號、把金鑰和試算表代碼放進 GitHub 祕密、把金鑰檔放在本機 repo 外的路徑給本機驗證用。步驟寫在 `docs/sheet.md`。

## 上游對照

- 技術設計「工作拆分」T-002 列逐項:
  - 試算表範本 → 第 14 步
  - 服務帳號 → 第 14 步(建立步驟)、第 12 步(workflow 帶金鑰)
  - 試算表讀取 → 第 9 步
  - 列解析與可上架判斷 → 第 3～7 步
  - `listings.json` → 第 10、11 步
  - 執行摘要 → 第 8、10 步
  - 試做 1 → 第 16 步
- 要先試做:試做 1(Actions 用唯讀服務帳號讀得到試算表、打包加部署 5 分鐘內、手機按得到「更新網站」)。要等使用者建好服務帳號和 GitHub 祕密才能做;做法見第 16 步,結果寫回技術設計。
- 架構(`docs/architecture.md`):規則與檢查放 `shared/rules/`、常數放 `shared/constants/`、型別放 `shared/types/`(這三處不碰網路、不讀設定);讀試算表、寫執行摘要放 `server/services/`;資料檔路由放 `server/routes/data/`;範例資料放 `server/sample/`。`server/` 只引用 `shared/`。
- 畫面:不適用。

## 作法

1. `package.json`、`package-lock.json`｜dependencies｜加 `google-auth-library`(`^11.4.0`),放 `dependencies`｜新寫｜ERR-09
2. `shared/constants/listing.ts`｜新增常數｜`LISTING_SUBTYPES`、`CATEGORIES`、`COUNTIES`、`UNKNOWN_COUNTY`、`EXCERPT_LENGTH`(10～100)、`EXCERPT_MAX_LINE_BREAKS`(2)、`FEE_MAX_LENGTH`(30)、`DISTRICT_MAX_LENGTH`(10)、`ACCOUNT_PATTERN`、`THREADS_HOSTS`、`TIMEZONE`(`Asia/Taipei`);既有 `LISTING_TYPES` 不改｜沿用 `shared/constants/listing.ts:1`(`LISTING_TYPES` 的 `as const` 寫法)｜UNIT-01
3. `shared/constants/sheet.ts`｜新檔｜`SHEET_NAMES`(總表、排除名單)、`MAIN_COLUMNS`(中文標題 → 欄位、哪些必要)、`BLOCKLIST_COLUMNS`、`LISTING_STATUS`(待審、上架、退回、已下架、失效)、`SKIP_REASONS`(跳過原因的文字)｜新寫,放 `shared/constants/`｜UNIT-02
4. `shared/types/listing.ts`｜新檔｜`Source`、`Listing`、`ListingsFile`、`SkippedRow`、`RowResult`、`BuildError`、`SheetRecord`、`SheetRows`、`SheetResult`、`BuildSummary`,欄位照技術設計「共用接口」,但 `Listing` 拿掉 `expiresAt`(內容不到期)、`ListingsFile.updatedOn` 改 `string | null`｜沿用 `docs/tech-v1.md`「共用接口」｜UNIT-03
5. `shared/rules/date.ts`、`account.ts`、`text.ts`、`permalink.ts`｜純函式｜`toTaipeiDate(now)`、`addDays(date, days)`、`parseSheetDate(raw)`、`normalizeAccount(raw)`、`findForbiddenContent(text)`、`checkExcerpt(text)`、`parsePermalink(raw)`｜新寫,放 `shared/rules/`｜UNIT-04～UNIT-08、ERR-01～ERR-04
6. `shared/rules/sheet.ts`｜`mapSheetTable(values, columns, sheetName)`｜第一列當標題,依標題名稱對應欄位;多的欄位丟掉;缺必要欄位回 `{ ok: false, error: { code: 'SHEET_FORMAT' } }`;全空的列略過不算;列號 = 試算表上的列號(標題是第 1 列)｜新寫,放 `shared/rules/`｜UNIT-09、UNIT-10、ERR-05
7. 【難】`shared/rules/parse.ts`、`shared/rules/publish.ts`｜`parseMainRow(record, sheet, today)`、`buildListingsFile({ rows, now })`｜逐列:狀態 → 只有「上架」往下檢查 → 欄位檢查(收錄日不能晚於台北今天)→ `id` 重複留第一筆 → 排除名單(比對 Threads 帳號、IG 帳號、貼文網址的帳號三個);內容不到期;回 `{ file, summary }`。`updatedOn` = 放進資料檔的列中收錄日最大值;沒有任何一則時為 `null`｜新寫,放 `shared/rules/`｜UNIT-11～UNIT-17、UNIT-19、ERR-06
8. `shared/rules/summary.ts`｜`formatSummary(summary)`、`formatBuildError(error)`｜把 `BuildSummary` 轉成執行摘要的 markdown 文字(標題「刊登資料」、讀到幾列、上架幾則、未上架／排除名單各幾則、跳過的列表格;打包失敗時寫失敗原因)｜新寫,放 `shared/rules/`｜UNIT-18
9. `server/services/sheet-source.ts`｜`readSheet(config)`｜`config.source` 為 `sample` 時讀 `server/sample/sheet.json` 並把收錄日的 `{{today-N}}` 換成台北日期;為 `google` 時用 `google-auth-library` 的 `JWT`(唯讀範圍)換通行證,打試算表 API `values:batchGet` 一次讀兩個分頁,逾時 20 秒;再交給 `mapSheetTable`。失敗回 `SHEET_UNREACHABLE`,訊息不含金鑰內容｜新寫,放 `server/services/`｜ERR-07、ERR-08、ERR-09、MAN-01
10. `server/services/build-summary.ts`｜`writeBuildSummary(text)`｜印到打包輸出;有 `GITHUB_STEP_SUMMARY` 環境變數時追加寫進那個檔｜新寫,放 `server/services/`｜MAN-02
11. `server/routes/data/listings.json.ts`｜資料檔路由｜讀設定 → `readSheet` → 失敗就先 `writeBuildSummary(formatBuildError(error))` 再 `throw createError({ statusCode: 500, statusMessage: error.code, message: error.message })` → `buildListingsFile` → `writeBuildSummary` → 回傳 `ListingsFile`｜新寫,放 `server/routes/data/`｜E2E-01、E2E-02、ERR-10、MAN-02
12. `nuxt.config.ts`、`.github/workflows/deploy.yml`、`.github/workflows/ci.yml`｜設定｜`runtimeConfig` 加 `listingsSource: 'google'`、`sheetId: ''`、`googleSaReadonlyJson: ''`(空字串,執行時由 `NUXT_LISTINGS_SOURCE`、`NUXT_SHEET_ID`、`NUXT_GOOGLE_SA_READONLY_JSON` 覆蓋,金鑰不寫進設定檔);`nitro.prerender.routes` 加 `/data/listings.json`。deploy 的 `npm run generate` 步驟加 `env: NUXT_SHEET_ID: ${{ secrets.SHEET_ID }}`、`NUXT_GOOGLE_SA_READONLY_JSON: ${{ secrets.GOOGLE_SA_READONLY_JSON }}`;ci 的 job 加 `env: NUXT_LISTINGS_SOURCE: sample`｜沿用 `nuxt.config.ts:13`(`nitro.prerender`)｜E2E-01、ERR-10、ERR-11
13. `server/sample/sheet.json`｜範例資料｜兩個分頁的原始儲存格:總表涵蓋四種類型各一則上架、一則收錄 90 天前的上架、一則已下架、一則帳號在排除名單、一則格式錯、內部欄位有值;排除名單一個帳號｜新寫,放 `server/sample/`｜E2E-01、E2E-02
14. `docs/sheet.md`、`docs/sheet-template/總表.csv`、`docs/sheet-template/排除名單.csv`｜試算表範本與建立步驟｜欄位說明(標題、必要與否、怎麼填、範例);建服務帳號、只給檢視權限、分享試算表、放 GitHub 祕密、本機驗證怎麼帶金鑰｜新寫,放 `docs/`｜MAN-03、MAN-04
15. `README.md`、`server/README.md`、`shared/README.md`、`tests/README.md`、`docs/tech-v1.md`、`docs/architecture.md`｜文件｜README 加「本機開發用範例資料」一段;資料夾 README 列新檔;技術設計「共用接口」改成實際名稱,拿掉到期的規則、狀態、出錯情況與 `expiresAt`,「效能」段改成在架數量會累積、超過 5,000 則另開單拆檔,決策紀錄加五筆(試算表標題與內容用中文、讀法用 `google-auth-library`、範例資料要明確指定、內容不到期、正式站與測試站先共用試算表);產品規劃把「到期自動收起(全部 30 天)」、表單確認事項「知道 30 天後會自動下架」、待審清單「到期日」、定案紀錄「全部內容 30 天到期」改成不到期,並加一筆決策紀錄;架構文件「新東西放哪」加範例資料一列｜沿用各檔既有段落｜—
16. 試做 1｜量時間｜合進 dev 之後由使用者在手機 GitHub App 按一次「更新網站」(選 dev)、推一次 dev,用 `gh run list --workflow deploy.yml` 讀兩次的開始與結束時間;結果寫進 `docs/tech-v1.md`「要先試做」表與決策紀錄｜沿用 `.github/workflows/deploy.yml`｜MAN-05

## 範圍對照

- 需求 1(範本)→ 第 3、14 步;需求 2(唯讀服務帳號、不發佈)→ 第 9、12、14 步;需求 3(逐列檢查)→ 第 5～7 步;需求 4(上架、不在排除名單、不到期)→ 第 7 步;需求 5(資料檔、本週更新日)→ 第 4、7、11 步;需求 6(執行摘要)→ 第 8、10 步;需求 7(讀不到就失敗)→ 第 9、11、12 步;需求 8(試做 1)→ 第 16 步。
- 會不會改到需求以外的行為:會改到 CI 與自動上線。合進 dev 後,每次上線都要讀得到試算表,GitHub 祕密沒設好就會打包失敗、測試站停在舊版;這是需求 7 要的行為,避不開,所以合回 dev 前要先設好祕密。

## 影響範圍

- 工具查到的:專案沒有設定影響範圍工具(`impact.tool: none`)。
- 人工補的:`shared/constants/listing.ts` 目前被 `app/components/layout/AppHeader.vue`(頁首入口)與 `tests/unit/listing.test.ts` 引用,只加新常數、不改 `LISTING_TYPES`,兩處不受影響;`nuxt.config.ts` 加預先產生的路由,首頁的預先產生與 CSP 雜湊腳本(`scripts/csp-hash.mjs` 只掃 `.html`)不受影響;`playwright.config.ts` 的 `webServer` 會跑 `npm run generate`,本機跑 e2e 要帶 `NUXT_LISTINGS_SOURCE=sample`,寫進 README 與 `tests/README.md`。

## 作法選擇

- 讀試算表:選 Google 官方登入小套件 `google-auth-library`(約 0.8 MB)換通行證,資料用試算表 API 直接抓。沒選:Google 完整套件 `googleapis`(約 250 MB,每次裝套件和上線都變慢);不加套件自己簽通行證(登入簽章要自己寫,寫錯讀不到或有安全風險)。(使用者決定)
- 沒有試算表時:只有設定 `NUXT_LISTINGS_SOURCE=sample` 才讀範例資料,沒設定又讀不到就打包失敗。沒選:讀不到就自動改用範例資料(試算表壞掉時網站會靜靜換成範例內容上線)。(使用者決定)
- 試算表的標題與內容用中文(「類型」欄填「我想學」、「狀態」欄填「已下架」),打包時轉成程式代碼:照單上 AC-2、AC-9 的寫法,營運者在手機上填中文。只有一種做法:單的驗收條件已經用中文欄名與狀態。
- 整理的貼文 `id` 由貼文網址最後一段算出,總表不另設 `id` 欄:照技術設計「不變的規則」。只有一種做法。
- 內容不自動到期:使用者決定(2026-12-11),舊內容靠失效檢查和下架收起,「已找到人」回報記成許願卡 W-008。不採用:30 天到期(原單 AC-3)。
- 正式站與測試站先共用同一組 `SHEET_ID` 祕密,正式上線前另開單拆開(使用者決定)。
- 只檢查狀態為「上架」的列;其他狀態的列不檢查、不列進跳過清單,只計數:舊的已下架列格式有問題不該擋住或洗版執行摘要。只有一種做法。

## 階段紀錄

- S1 開工:從 `dev` 切出 `feat/T-002-sheet-source`;陪跑(大改動預設)。`.obsidian/` 不處理、不進這張(使用者回覆「先做 T-002」,採建議做法)。
- S2 釐清:大改動;作法定案(`google-auth-library`、範例資料要明確指定),使用者回「都照建議」。
- S3 plan:作法 16 步;測試分單元、e2e、異常、手動四類。plan 審查修正後可做;使用者決定內容不到期、祕密先共用、審查意見全部照改(2026-12-12),單 T-002 已改需求 4、AC-3、AC-4、不做。
- S4 實作:主對話寫第 2、3、4、7 步(常數、型別、逐列判斷);`sonnet` 寫其餘步驟。停下來問 0 次、自己決定 1 次(`text.ts` 多寫的費用、行政區檢查函式,主對話改成共用 `parse.ts` 的寫法後刪掉)、升級 0 次。UNIT-01、UNIT-02 一寫就過:常數在測試前已由主對話寫好,不是測試放寬。
- S5 快速檢查:型別、lint 過;排版只有 `.obsidian/`(不進版控的筆記軟體設定)不過;單元 37 條、e2e 14 條過;`npm audit --audit-level=high` 結束碼 0。
- S6 審查:三份改動審查沒有會出錯的問題;🟡 全部照改、四個決定照建議(使用者決定)。
- S8 回饋:踩雷紀錄寫回兩條(Nuxt 會把 JSON 環境變數轉成物件、commit 前檢查要用 Node 24),使用者同意(2026-12-12)。
- S5 完整驗證(tree:e2150d9b5bec):自動項目全部通過;驗證時發現 Nuxt 會把 JSON 內容的環境變數轉成物件,金鑰會被判成壞 JSON,已修並加 ERR-12。等使用者建服務帳號與測試試算表:ERR-09 第 1 步、MAN-01～MAN-05;ERR-11 要開 PR 才跑。

## 修改檔案

正式改動:

- [修改] `package.json`、`package-lock.json` — 加 `google-auth-library`
- [修改] `shared/constants/listing.ts` — 細項、類別、縣市、上限、帳號格式、時區
- [新增] `shared/constants/sheet.ts` — 分頁名稱、欄位對照、狀態、跳過原因
- [新增] `shared/types/listing.ts` — 資料型別
- [新增] `shared/rules/date.ts`、`shared/rules/account.ts`、`shared/rules/text.ts`、`shared/rules/permalink.ts`、`shared/rules/sheet.ts`、`shared/rules/parse.ts`、`shared/rules/publish.ts`、`shared/rules/summary.ts` — 規則
- [不進這張] `.obsidian/app.json`、`.obsidian/appearance.json`、`.obsidian/core-plugins.json`、`.obsidian/workspace.json` — 筆記軟體的本機設定,開工時就在,使用者決定不處理
- [新增] `server/services/sheet-source.ts`、`server/services/build-summary.ts` — 讀試算表、寫執行摘要
- [新增] `server/routes/data/listings.json.ts` — 資料檔
- [新增] `server/sample/sheet.json` — 範例資料
- [修改] `nuxt.config.ts` — 設定與預先產生路由
- [修改] `.github/workflows/deploy.yml`、`.github/workflows/ci.yml` — 環境變數
- [修改] `playwright.config.ts` — e2e 打包一律用範例資料(改動審查後使用者同意加)

測試、文件、展示:

- [新增] `tests/unit/rules/date.test.ts`、`tests/unit/rules/account.test.ts`、`tests/unit/rules/text.test.ts`、`tests/unit/rules/permalink.test.ts`、`tests/unit/rules/sheet.test.ts`、`tests/unit/rules/parse.test.ts`、`tests/unit/rules/publish.test.ts`、`tests/unit/rules/summary.test.ts`、`tests/unit/server/sheet-source.test.ts`
- [修改] `tests/unit/listing.test.ts` — 加常數表測試(UNIT-01、UNIT-02)
- [新增] `tests/e2e/listings.spec.ts`
- [新增] `docs/sheet.md`、`docs/sheet-template/總表.csv`、`docs/sheet-template/排除名單.csv`
- [新增] `server/README.md`
- [修改] `README.md`、`shared/README.md`、`tests/README.md`、`docs/tech-v1.md`、`docs/architecture.md`、`docs/product.md`
- [新增] `plan/T-002-plan.md`、`plan/T-002-review.md`

## 測試項目

時間一律用注入的 `now`,不讀系統時間。單元測試的資料直接寫在測試檔裡;「固定今天」指 `now = 2026-12-11T04:00:00Z`(台北 2026-12-11 12:00)。

### 單元(UNIT,自動)

- [x] **UNIT-01** 常數表內容(規格:輸入) — ✅ 類別 7 個、縣市 22 個、各類型細項相符(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:換回改動前的常數檔 → `TypeError: Cannot read properties of undefined (reading 'min')`
  - 前置:讀 `shared/constants/listing.ts`
  - 預期:`CATEGORIES` 為 7 個,文字依序 美甲、美睫、按摩美體、美容護膚、霧眉紋繡、熱蠟除毛、彩妝新秘;`COUNTIES` 為 22 個且文字不重複;`LISTING_SUBTYPES.model` 為空陣列,`course` 為 class、trial,`seeking` 為 teacher、apprentice,`space` 為 desk、hourly、share、whole、wanted
  - 判斷:`toEqual` 比對代碼與文字陣列
- [x] **UNIT-02** 總表欄位對照(AC-9) — ✅ 必要 8 個、選填 5 個標題相符,沒有內部欄位(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:拿掉 `shared/constants/sheet.ts` → `Cannot find module '../../shared/constants/sheet'`
  - 前置:讀 `MAIN_COLUMNS`
  - 預期:必要的標題為 貼文網址、收錄日、類型、細項、類別、縣市、開頭一小段、狀態;選填為 行政區、Threads 帳號、IG 帳號、費用、機構;沒有 備註、退回原因、按讚數、留言數
  - 判斷:`toEqual` 比對兩組標題陣列
- [x] **UNIT-03** 型別檢查涵蓋新檔(工程) — ✅ `npm run typecheck` 結束碼 0(佐證:指令輸出;來源:本機)
  - 前置:`npm run typecheck`
  - 預期:結束碼 0
  - 判斷:結束碼等於 0
- [x] **UNIT-04** 台北日期(AC-4) — ✅ 16:05Z → 2026-12-12、15:59Z → 2026-12-11(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:`Cannot find module '../../../shared/rules/date'`
  - 資料:`toTaipeiDate(new Date('2026-12-11T16:05:00Z'))`;`toTaipeiDate(new Date('2026-12-11T15:59:00Z'))`
  - 預期:`'2026-12-12'`;`'2026-12-11'`
  - 判斷:字串相等
- [x] **UNIT-05** 加天數跨月跨年(規格:輸入) — ✅ 2027-01-09、2027-03-01(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:同 UNIT-04
  - 資料:`addDays('2026-12-11', 29)`;`addDays('2027-02-27', 2)`
  - 預期:`'2027-01-09'`;`'2027-03-01'`
  - 判斷:字串相等
- [x] **UNIT-06** 試算表日期格式(規格:輸入) — ✅ 七種寫法結果相符(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:同 UNIT-04
  - 資料:`'2026-12-11'`、`'2026/12/11'`、`'2026/1/5'`、`' 2026-12-11 '`、`'2026-02-30'`、`'12/11'`、`''`
  - 預期:`'2026-12-11'`、`'2026-12-11'`、`'2026-01-05'`、`'2026-12-11'`、`null`、`null`、`null`
  - 判斷:逐一相等
- [x] **UNIT-07** 帳號正規化(規格:帳號前後空白、`@`、大寫) — ✅ `nail.studio_01`,五種錯誤格式回 null(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:`Cannot find module '../../../shared/rules/account'`
  - 資料:`' @Nail.Studio_01 '`、`'abc!!'`、`'.abc'`、`'abc.'`、31 個 `a`、`''`
  - 預期:`'nail.studio_01'`、`null`、`null`、`null`、`null`、`null`
  - 判斷:逐一相等
- [x] **UNIT-08** 貼文網址(AC-6) — ✅ 兩筆 Threads 回乾淨網址,三筆回 null(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:`Cannot find module '../../../shared/rules/permalink'`
  - 資料:`'https://www.threads.com/@nail.lab/post/DAbc_12-x'`、`'https://www.threads.net/@nail.lab/post/DAbc?xmt=AQ'`、`'https://www.instagram.com/p/DAbc'`、`'http://www.threads.com/@nail.lab/post/DAbc'`、`'https://www.threads.com/@abc!!/post/DAbc'`
  - 預期:前兩筆回 `{ account: 'nail.lab', code: 'DAbc_12-x', url: 'https://www.threads.com/@nail.lab/post/DAbc_12-x' }`、`{ account: 'nail.lab', code: 'DAbc', url: 'https://www.threads.com/@nail.lab/post/DAbc' }`;後三筆回 `null`
  - 判斷:`toEqual`
- [x] **UNIT-09** 依標題取值、插一欄結果不變(AC-8) — ✅ A、B 版 rows 相同,沒有「按讚數」(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:`Cannot find module '../../../shared/rules/sheet'`
  - 資料:同一組三列資料,A 版標題順序照範本;B 版在「類型」前插一欄「按讚數」並把「縣市」移到最後
  - 預期:`mapSheetTable` 回傳的 `rows` 兩版相同,每列的物件沒有「按讚數」這個鍵
  - 判斷:`toEqual(A.rows, B.rows)`,且 `Object.keys` 不含 `按讚數`
- [x] **UNIT-10** 全空列略過、列號對試算表(AC-6) — ✅ 列號 [2, 4](佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:同 UNIT-09
  - 資料:標題列 + 第 2 列有值 + 第 3 列全空 + 第 4 列有值
  - 預期:`rows` 長度 2,列號為 2 與 4
  - 判斷:`map(r => r.row)` 等於 `[2, 4]`
- [x] **UNIT-11** 上架的列放進資料檔(AC-1) — ✅ 14 個欄位逐一相符(parse 與 publish 兩處都測)(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:`Cannot find module '../../../shared/rules/parse'`、`…/publish`
  - 資料:一列狀態「上架」、收錄日今天、類型「我想學」、細項「課程」、類別「美甲、美睫」、縣市「台北市」、Threads 帳號空白、貼文網址 `https://www.threads.com/@nail.lab/post/DAbc`、開頭一小段 `新手美甲小班,零基礎可報名`
  - 預期:`items` 長度 1,內容 `{ id: 'DAbc', source: 'curated', type: 'course', subtype: 'class', categories: ['nail', 'lash'], county: 'taipei', district: null, excerpt: '新手美甲小班,零基礎可報名', permalink: 'https://www.threads.com/@nail.lab/post/DAbc', threads: 'nail.lab', ig: null, fee: null, isOrg: false, listedAt: '2026-12-11' }`
  - 判斷:`toEqual`
- [x] **UNIT-12** 已下架與其他狀態不放、不列進跳過(AC-2) — ✅ items 0、skipped 0、notActive 4(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:`Cannot find module '../../../shared/rules/publish'`
  - 資料:UNIT-11 那列改成「已下架」;再各一列「待審」「退回」「失效」
  - 預期:`items` 長度 0;`skipped` 長度 0;`summary.notActive` 為 4
  - 判斷:數值相等
- [x] **UNIT-13** 舊內容不到期、未來日期跳過(AC-3) — ✅ 90 天前那則在,明天那則跳過「收錄日在未來」(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:同 UNIT-12
  - 資料:固定今天;兩列上架,收錄日 `2026-09-12`(90 天前)、`2026-12-12`(明天)
  - 預期:`items` 只有 `2026-09-12` 那列;明天那列跳過,原因 `收錄日在未來`
  - 判斷:`id` 陣列相等、`reason` 相等
- [x] **UNIT-14** 台北半夜的今天(AC-4) — ✅ 台北 00:05 收錄日填今天 → 放進;23:55 → 跳過(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:同 UNIT-12
  - 資料:一列上架,收錄日 `2026-12-12`;`now = 2026-12-11T16:05:00Z`(台北 12-12 00:05,UTC 還是 12-11)
  - 預期:`items` 長度 1;同一列用 `now = 2026-12-11T15:55:00Z`(台北 12-11 23:55)時 `items` 長度 0、跳過原因 `收錄日在未來`
  - 判斷:數值相等
- [x] **UNIT-15** 排除名單(AC-5) — ✅ 只剩第 5 列,blocked 3(含貼文網址帳號那列)(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:同 UNIT-12
  - 資料:四列都上架:第 2 列貼文網址帳號 `bad.acct`、Threads 帳號欄空白;第 3 列 IG 帳號 `bad.acct`(貼文帳號 `x.acct`);第 4 列貼文網址帳號 `bad.acct`、Threads 帳號欄填 `other.acct`;第 5 列帳號都是 `ok.acct`;排除名單一列 帳號 ` @Bad.Acct `
  - 預期:`items` 只有第 5 列;`summary.blocked` 為 3
  - 判斷:`id` 陣列相等
- [x] **UNIT-16** 內部欄位不外流(AC-7) — ✅ 資料檔不含內部備註、88、內部欄位名,每則剛好 14 個欄位(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:同 UNIT-12
  - 資料:一列上架,備註 `內部備註`、按讚數 `88`、留言數 `12`、退回原因 `x`
  - 預期:`JSON.stringify(file)` 不含 `內部備註`、`88`、`note`、`likes`、`comments`、`reason`;每則的鍵剛好是 `Listing` 的 14 個欄位
  - 判斷:`not.toContain`;`Object.keys(item).sort()` 等於 14 個欄位名排序後
- [x] **UNIT-17** `id` 重複留第一筆(AC-10) — ✅ 留第 2 列,跳過第 5 列「id 重複(同第 2 列)」(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:同 UNIT-12
  - 資料:第 2 列與第 5 列貼文網址相同(都上架、都合格)
  - 預期:`items` 只有第 2 列;`skipped` 有一筆 `{ sheet: '總表', row: 5, id: 'DAbc', reason: 'id 重複(同第 2 列)' }`
  - 判斷:`toEqual`
- [x] **UNIT-18** 執行摘要文字(AC-6、需求 6) — ✅ 讀到 10 列、上架 7 則、兩列跳過表格、沒有跳過、打包失敗三種文字都相符(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:`Cannot find module '../../../shared/rules/summary'`
  - 資料:`summary = { read: 10, listed: 7, notActive: 1, blocked: 0, skipped: [{ sheet: '總表', row: 7, id: null, reason: 'Threads 帳號格式不對' }, { sheet: '總表', row: 9, id: 'DAbc', reason: 'id 重複(同第 2 列)' }] }`;另一組 `skipped: []`;失敗 `formatBuildError({ code: 'SHEET_FORMAT', message: '總表缺必要欄位:類型' })`
  - 預期:文字含 `讀到 10 列`、`上架 7 則`、`跳過 2 列`、表格列 `| 總表 | 7 | — | Threads 帳號格式不對 |`、`| 總表 | 9 | DAbc | id 重複(同第 2 列) |`;沒有跳過時含 `沒有跳過的列`;失敗時含 `打包失敗:SHEET_FORMAT 總表缺必要欄位:類型`
  - 判斷:`toContain`
- [x] **UNIT-19** 本週更新日(需求 5) — ✅ updatedOn 2026-12-09,沒有內容時 null(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:同 UNIT-12
  - 資料:放進資料檔的三則收錄日 `2026-12-01`、`2026-12-09`、`2026-12-05`;另一則已下架的收錄日 `2026-12-10`
  - 預期:`updatedOn` 為 `'2026-12-09'`;沒有任何一則時為 `null`
  - 判斷:字串相等

### 異常與邊界(ERR)

- [x] **ERR-01** 帳號格式錯、網址別的網站、說明含網址三列被跳過(AC-6,自動) — ✅ 三列跳過,原因與列號相符,合格那列照放(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:同 UNIT-12
  - 資料:三列上架,分別是 Threads 帳號 `abc!!`、貼文網址 `https://www.instagram.com/p/DAbc`、開頭一小段 `美甲體驗課詳情看 https://x.co/a`;另一列合格
  - 預期:`items` 長度 1;`skipped` 三筆,原因依序 `Threads 帳號格式不對`、`貼文網址不是 Threads 貼文`、`開頭一小段不能有網址、電話、LINE、信箱或角括號`,列號對試算表
  - 判斷:`toEqual`
  - 佐證:單元測試輸出
- [x] **ERR-02** 開頭一小段的各種違規寫法(規格:安全,自動) — ✅ 九筆 excerptForbidden、兩筆 excerptLength、一筆 excerptLineBreaks、含數字那筆 null(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:`Cannot find module '../../../shared/rules/text'`
  - 資料:呼叫 `checkExcerpt`:`詳情請看 www.abc.com 喔`、`詳情請看 abc.com.tw 喔`、`報名請打 0912-345-678`、`報名請打 0912345678`、`報名請打 02-2345-6789`、`加賴 abc123 報名請洽`、`LINE ID: abc 報名請洽`、`報名請寄信 a@b.co 謝謝`、`<script>alert</script>`、`九個字的說明啊啊啊`(9 字)、`美` 重複 101 次、`第一行\n第二行\n第三行\n第四行說明`(換行 3 次)、`新手美甲小班,一班 4 人,週六 10:00 上課`
  - 預期:前九筆回 `'excerptForbidden'`;9 字與 101 字回 `'excerptLength'`;換行 3 次回 `'excerptLineBreaks'`;最後一筆(含數字但不是電話)回 `null`
  - 判斷:逐一相等
- [x] **ERR-03** 欄位值不在清單(規格:輸入,自動) — ✅ 十種錯誤各回對應原因(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:同 UNIT-11
  - 資料:以 UNIT-11 的列為底,每列只改一處:類型 `我想教`;徵模特且細項填 `課程`;我想學且細項 `時租`;類別空白;類別 `美甲、美睫、美容護膚、熱蠟除毛`;類別 `美髮`;縣市 `台北`;機構 `可能`;收錄日 `2026-02-30`。另一列狀態 `上線` 用 `buildListingsFile` 測(`parseMainRow` 不檢查狀態)
  - 預期:原因依序為 `SKIP_REASONS` 的 `type`、`subtypeForModel`、`subtype`、`categoriesCount`、`categoriesCount`、`category`、`county`、`isOrg`、`listedAt`、`status`
  - 判斷:`reason` 逐一相等
- [x] **ERR-04** 台／臺 與分隔符號(規格:輸入,自動) — ✅ 台中市／臺中市都是 taichung,三種分隔都是 [nail, lash](佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:同 UNIT-11
  - 資料:縣市 `台中市`、`臺中市`;類別 `美甲,美睫`、`美甲、美睫`、`美甲 , 美睫`
  - 預期:縣市都是 `taichung`;類別都是 `['nail', 'lash']`
  - 判斷:`toEqual`
- [x] **ERR-05** 缺必要欄位(AC-9,自動) — ✅ `總表缺必要欄位:類型`、`排除名單缺必要欄位:帳號`(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:同 UNIT-09
  - 資料:總表標題拿掉「類型」;另一組排除名單標題拿掉「帳號」
  - 預期:`{ ok: false, error: { code: 'SHEET_FORMAT', message: '總表缺必要欄位:類型' } }`;排除名單 `'排除名單缺必要欄位:帳號'`
  - 判斷:`toEqual`
- [x] **ERR-06** 合格的列不被別列影響(AC-6,自動) — ✅ 合格列混在壞列中結果不變(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:同 UNIT-12
  - 資料:ERR-01 同一組
  - 預期:合格那列的內容跟單獨放時相同
  - 判斷:`toEqual`
- [x] **ERR-07** 範例資料的日期換算(工程,自動) — ✅ `{{today-3}}` → 2026-12-08,沒有殘留(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:`Cannot find module '../../../server/services/sheet-source'`
  - 前置:測試檔 `tests/unit/server/sheet-source.test.ts`
  - 資料:`readSheet({ source: 'sample', sheetId: '', credentialsJson: '', now })`,固定今天
  - 預期:收錄日 `{{today-3}}` 變 `2026-12-08`;沒有任何儲存格留著 `{{`
  - 判斷:字串相等;`JSON.stringify` 不含 `{{`
- [x] **ERR-08** 讀不到試算表(需求 7,自動) — ✅ 兩種訊息相符(佐證:`npx vitest run --reporter=verbose` 通過;來源:單元測試假資料);先失敗:同 ERR-07
  - 前置:測試檔 `tests/unit/server/sheet-source.test.ts`
  - 資料:`readSheet({ source: 'google', sheetId: '', credentialsJson: '', now })`;`readSheet({ source: 'google', sheetId: 'x', credentialsJson: 'not json', now })`
  - 預期:`{ ok: false, error: { code: 'SHEET_UNREACHABLE' } }`,訊息分別為 `沒有設定試算表代碼或服務帳號金鑰`、`服務帳號金鑰不是有效的 JSON`
  - 判斷:`toEqual`
- [x] **ERR-09** 金鑰不外流(規格:安全,手動) — ✅ 真金鑰成功打包後 `grep -rlE "private_key|BEGIN PRIVATE KEY|client_email" .output/public` 結束碼 1;假金鑰失敗時輸出也沒有金鑰片段(佐證:指令輸出;來源:真試算表、本機假金鑰)
  - 部分已驗(2026-12-12):用本機產生的假金鑰(格式正確、Google 不認得)打包 → 結束碼 1、輸出 `讀不到試算表(Error)`,輸出裡 `BEGIN PRIVATE KEY`、`private_key`、假帳號信箱都是 0 筆;範例資料打包後 `.output/public` 找不到 `private_key`／`client_email`。第 1 步要等真金鑰成功打包一次才能勾。
  - 前置:用真的金鑰跑一次打包(MAN-01)
  - 步驟:1. `grep -rl "private_key\|BEGIN PRIVATE KEY\|client_email" .output/public` 2. 錯誤訊息測試:金鑰換成格式對但無效的假金鑰再打包一次,看打包輸出
  - 預期:1. 沒有任何檔案 2. 打包輸出有 `SHEET_UNREACHABLE`,不含 `private_key` 的內容
  - 判斷:grep 結束碼 1;輸出 `grep -c "BEGIN PRIVATE KEY"` 為 0
  - 佐證:指令輸出
- [x] **ERR-10** 打包失敗、不產生資料檔(AC-9、需求 7,自動指令) — ✅ 不設環境變數 `npm run generate` 結束碼 1,輸出 `打包失敗:SHEET_UNREACHABLE 沒有設定試算表代碼或服務帳號金鑰`、`/data/listings.json (500 SHEET_UNREACHABLE)`,沒有產生資料檔;`deploy.yml` 打包在部署之前(佐證:指令輸出;來源:本機)
  - 前置:不設 `NUXT_LISTINGS_SOURCE`、不設 `NUXT_SHEET_ID`
  - 步驟:1. `npm run generate` 2. `echo $?`
  - 預期:結束碼不是 0;輸出含 `SHEET_UNREACHABLE`;部署 workflow 的打包步驟在部署步驟之前,打包失敗就不會部署(看 `deploy.yml` 步驟順序)
  - 判斷:結束碼不等於 0
  - 佐證:指令輸出
- [x] **ERR-11** CI 用範例資料(工程,自動) — ✅ PR #6 的 CI(含 `npm run generate` 與 e2e)在 555901c 成功(佐證:`gh run list` conclusion success;來源:GitHub Actions、範例資料)
  - 前置:PR 的 CI
  - 預期:`ci.yml` 的 `npm run generate` 與 e2e 都過
  - 判斷:PR 檢查狀態為成功
  - 佐證:PR 檢查頁

- [x] **ERR-12** 金鑰被 Nuxt 轉成物件時照樣讀得到(需求 2,自動;驗證時發現:Nuxt 會把內容是 JSON 的 `NUXT_` 環境變數轉成物件) — ✅ 文字、物件都取得兩個欄位,缺欄位、壞 JSON、null 回 null;假金鑰打包時錯誤從「不是有效的 JSON」變成實際連到 Google 被拒(佐證:單元測試、打包輸出;來源:單元測試假資料、本機假金鑰);先失敗:`TypeError: parseServiceAccountKey is not a function`
  - 前置:測試檔 `tests/unit/server/sheet-source.test.ts`
  - 資料:`parseServiceAccountKey` 傳 JSON 文字、物件(多一個 `type`)、只有 `client_email` 的物件、`'not json'`、`null`
  - 預期:前兩筆回 `{ client_email, private_key }`,後三筆回 `null`
  - 判斷:`toEqual`／`toBeNull`

### e2e(E2E,自動)

- [x] **E2E-01** 打包後的資料檔(AC-1、AC-2、AC-5、需求 5) — ✅ 200,id 為 SAMPLE01～04、SAMPLE08,updatedOn、builtAt 格式正確(佐證:`npm run test:e2e` 14 條通過;來源:範例資料打包);先失敗:從預先產生路由拿掉資料檔 → `Expected: 200 Received: 404`
  - 前置:`NUXT_LISTINGS_SOURCE=sample npm run generate` 後用 wrangler 起站
  - 步驟:1. 打 `GET /data/listings.json`
  - 預期:200;`items` 的 `id` 排序後為 `SAMPLE01`、`SAMPLE02`、`SAMPLE03`、`SAMPLE04`、`SAMPLE08`(SAMPLE08 是 90 天前收錄);`updatedOn` 是 `YYYY-MM-DD`;`builtAt` 是 ISO 時間
  - 判斷:`id` 排序後 `toEqual`
- [x] **E2E-02** 資料檔沒有內部欄位(AC-7) — ✅ 原文沒有範例備註與內部欄位名(佐證:同 E2E-01;來源:範例資料打包);弄壞驗證:路由回傳時故意加上 likes 與備註 → 這條失敗(1 failed),還原後通過
  - 步驟:1. 打 `GET /data/listings.json` 取原文
  - 預期:原文不含範例資料備註欄的文字 `範例備註-不應出現`、不含 `likes`、`note`
  - 判斷:`not.toContain`

### 手動(MAN,要使用者先建好服務帳號與測試試算表)

- [x] **MAN-01** 本機讀真試算表(AC-1、AC-2、AC-5、AC-6、AC-7、AC-10) — ✅ 測試試算表(範本資料)打包:讀到 11 列、上架 5 則(SAMPLE01～04、SAMPLE08),未上架 1、排除名單 1,跳過第 8、10、11、12 列(貼文網址、Threads 帳號、開頭一小段含網址、id 重複);資料檔沒有備註與 likes;「類型」改成「類型x」後結束碼 1、`打包失敗:SHEET_FORMAT 總表缺必要欄位:類型`,改回後恢復(佐證:打包輸出;來源:真試算表)。另用使用者的 649 則真資料跑一次:上架 317、跳過 328(類型不在清單 193、類別不在清單 68、類別超過 3 個 42、細項不對 17、說明含網址等 8)、未上架 4
  - 前置:測試試算表匯入 `docs/sheet-template/` 的兩個 CSV(範本內含各種情況的範例列);匯入前把各列收錄日改成執行當天往前推的日期(天數照實作清單第 13 步的 `today-N`);金鑰檔放在 repo 外,路徑由使用者提供
  - 步驟:1. `NUXT_SHEET_ID=<代碼> NUXT_GOOGLE_SA_READONLY_JSON="$(cat <金鑰路徑>)" npm run generate` 2. 讀 `.output/public/data/listings.json` 3. 看打包輸出的「刊登資料」摘要 4. 請使用者把測試試算表總表的「類型」標題改成「類型x」,重跑第 1 步,看結束碼與輸出;再請使用者改回
  - 預期:上架那列在、已下架那列不在、排除名單帳號的列不在;壞列與重複列在摘要裡有分頁、列號、原因;資料檔沒有備註、按讚數;第 4 步結束碼不是 0、輸出含 `SHEET_FORMAT` 與 `總表缺必要欄位:類型`(AC-9)
  - 判斷:對照範本 CSV 每列的預期(實作清單列出)逐一比
  - 佐證:資料檔內容、摘要輸出
- [ ] **MAN-02** Actions 執行摘要(需求 6)
  - 前置:合進 dev 後的第一次自動上線
  - 預期:Actions 那次執行的摘要頁有「刊登資料」段,數字跟資料檔一致;打包失敗時(MAN-01 第 4 步的本機輸出)摘要文字含 `打包失敗:` 與原因
  - 佐證:執行摘要截圖
- [x] **MAN-03** 沒權限的人打不開試算表(AC-11) — ✅ 用沒登入 Google 的內建瀏覽器開試算表網址 → 轉到 Google 登入頁,看不到內容(佐證:頁面文字「登入 繼續使用 Google 試算表」;來源:真試算表)
  - 步驟:1. 用沒登入的瀏覽器開測試試算表網址
  - 預期:顯示要登入或要求存取權限,看不到內容
  - 佐證:截圖
- [x] **MAN-04** 試算表沒有發佈到網路(需求 2) — ✅ 開 `/pub?output=csv` → 轉到 Google 登入頁,不是 CSV 內容(佐證:頁面文字;來源:真試算表)
  - 步驟:1. 開 `https://docs.google.com/spreadsheets/d/<代碼>/pub?output=csv`
  - 預期:不是 CSV 內容(顯示找不到或要登入)
  - 佐證:截圖
- [x] **MAN-05** 試做 1 量時間、寫回技術設計(AC-12) — ✅ 手動「更新網站」38 秒(2026-12-12 10:54:55→10:55:33)、推程式 46 秒(2026-12-11 19:01:27→19:02:13),兩次都成功並讀真試算表;已寫回技術設計(佐證:`gh run list` 輸出;來源:GitHub Actions 部署紀錄)
  - 前置:合進 dev
  - 步驟:1. 使用者在手機 GitHub App 按「更新網站」選 dev 2. 推一次 dev 3. `gh run list --workflow deploy.yml --branch dev --limit 2 --json createdAt,updatedAt,event,conclusion`
  - 預期:兩次都成功、各自 5 分鐘內;結果寫進技術設計「要先試做」表與決策紀錄
  - 判斷:`updatedAt - createdAt` 小於 300 秒
  - 佐證:指令輸出、技術設計的改動

### 防呆對照

- 輸入(欄位格式、帳號空白 `@` 大寫)→ UNIT-06、UNIT-07、UNIT-08、ERR-03、ERR-04
- 資料量(400～900 則、壓縮後約 100 KB)→ 不另測:資料檔是一份 JSON,900 則量級只影響檔案大小;T-003 做畫面時量首屏
- 狀態與流程(五種狀態)→ UNIT-12、ERR-03
- 錯誤(`BuildError`、跳過清單)→ ERR-05、ERR-08、ERR-10、UNIT-18
- 權限(打包帳號只有檢視)→ 第 9 步只申請 `spreadsheets.readonly` 範圍;MAN-01 用只有檢視權限的帳號跑
- 安全(試算表不公開、內部欄位不外流、金鑰只放 GitHub 祕密)→ MAN-03、MAN-04、UNIT-16、E2E-02、ERR-09

## 測試結果

結果直接勾在上方測試項目。驗證版本:tree:e2150d9b5becd114338d471acc77dd7ae59a2ccf。

## 驗收把關

`acceptance-reviewer` 產出,原樣貼上。把關版本:tree:e2150d9b5becd114338d471acc77dd7ae59a2ccf;第 1 次把關。大改動,派 agent 的依據:過程中有 🔴(plan 審查、需求盲審)、審查後改過單與 plan、實作有自己決定的事。

| 驗收條件 | 第一段(只看單和改動) | 結果 | 對應測試 | 改在哪 | 說明 |
|---|---|---|---|---|---|
| AC-1 | 不適用 | ✅ 達成 | UNIT-11、E2E-01、MAN-01 | `shared/rules/parse.ts`、`shared/rules/publish.ts`、`server/routes/data/listings.json.ts` | 用單元測試、範例資料打包、真試算表打包三種方式驗過。真正從 GitHub 自動上線那一次(MAN-02)還沒跑,打包指令跟本機用的是同一支 |
| AC-2 | 不適用 | ✅ 達成 | UNIT-12、E2E-01、MAN-01 | `shared/rules/publish.ts` | 已下架、待審、退回、失效四種狀態都不會出現,也不會列進跳過清單 |
| AC-3 | 不適用 | ✅ 達成 | UNIT-13 | `shared/rules/publish.ts` | 90 天前那則還在;範例資料 SAMPLE08 在 E2E-01 也確認 |
| AC-4 | 不適用 | ✅ 達成 | UNIT-04、UNIT-14 | `shared/rules/date.ts`、`shared/rules/publish.ts` | 台北 00:05 收錄日填今天會放進去;23:55 填隔天被跳過 |
| AC-5 | 不適用 | ✅ 達成 | UNIT-15、E2E-01、MAN-01 | `shared/rules/publish.ts` | 比對 Threads、IG、貼文網址帳號;空白、`@`、大小寫都比得到 |
| AC-6 | 不適用 | ✅ 達成 | ERR-01、ERR-06、UNIT-08、UNIT-10、UNIT-18、MAN-01 | `shared/rules/publish.ts`、`shared/rules/summary.ts` | 三種情況被跳過,清單有分頁、列號、原因;合格列不受影響 |
| AC-7 | 不適用 | ✅ 達成 | UNIT-16、E2E-02、MAN-01 | `shared/rules/publish.ts` | 每則剛好 14 個公開欄位,沒有備註、按讚數 |
| AC-8 | 不適用 | ✅ 達成 | UNIT-09 | `shared/rules/sheet.ts` | 插一欄、搬欄後結果相同 |
| AC-9 | 不適用 | ✅ 達成 | UNIT-02、ERR-05、ERR-10、MAN-01 | `shared/rules/sheet.ts`、`server/routes/data/listings.json.ts`、`.github/workflows/deploy.yml` | 缺「類型」打包結束碼 1;預先產生失敗即整個打包失敗,`deploy.yml` 打包在部署之前 |
| AC-10 | 不適用 | ✅ 達成 | UNIT-17、MAN-01 | `shared/rules/publish.ts` | 保留第一列,摘要列出重複 |
| AC-11 | 不適用 | ✅ 達成 | MAN-03(MAN-04 輔助) | 試算表設定 | 佐證是頁面文字,沒有截圖檔;只驗了沒登入的人 |
| AC-12 | 不適用 | ⚠️ 待確認 | MAN-05 | `docs/tech-v1.md:255` | 要等合進 dev、設好 GitHub 祕密後量時間 |

- 多做的:大改動不在這裡查
- 超出範圍:沒有(`.obsidian/` 已標不進這張)
- 影響範圍少列:大改動不在這裡查
- 其他沒勾:ERR-11(開 PR 後)、MAN-02(合進 dev 後)

## 審查結果

- plan 審查:修正後可做;🔴 四項全部照改並經小核對確認。
- 改動審查:沒有會出錯的問題;🔴 只有試做 1 要等使用者建好服務帳號(MAN-05);🟡 寫法六項全部照改(使用者決定)。架構審有派。
- 完整紀錄:plan/T-002-review.md

## 備註

- 縣市解析把「台」換成「臺」;試算表地區要設成台灣,日期才會是 `YYYY/MM/DD` 格式(寫進 `docs/sheet.md`)。
- 合回 dev 前,使用者要先設好 GitHub 祕密 `SHEET_ID`、`GOOGLE_SA_READONLY_JSON`,否則 dev 的自動上線會失敗。

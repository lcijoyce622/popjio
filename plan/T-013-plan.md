---
ticket: T-013
status: shipped
size: 小
mode: 放手
branch: feat/T-013-dev-wait
verified: tree:cc95b521a2b0bc1350c4b82159bc4e2ab2f657ef
updated: 2026-12-14
---

# T-013 plan:開發時少等一點

對應的單:T-013(單放在個人資料夾,跑 `python3 ~/code/ai-config/hooks/scripts/card_location.py` 找)。

## 契約(工程面)

- 完成條件:單上的驗收條件全部通過,加上 `npm run check`、`npm run test:unit`、`npm run test:e2e`(打包版全套)全過。
- 不做(工程面):不改 `prerender-once.ts` 本身;不改 CI 設定;不改任何畫面程式;測試的預期值不改(只改寫死打包站網址的那一條,改成跟著目前網站);不把 `@nuxt/test-utils` 加進來(只用到它「等接上互動」的一小段,自己寫一個函式就夠)。
- 分流:小(四種算大的情況都沒碰到:外人送資料進來、改試算表正式資料、隱私安全設定、新資料結構)。
- 工程決定:
  - 開發模式的 e2e 用 `E2E_DEV=1` 切換同一份 `playwright.config.ts`,開在 port 3101、範例資料;用 `nuxt dev --envName e2e` 讓它有自己的暫存資料夾 `.nuxt-e2e/` 並關掉開發工具面板,平常開著的開發站(3001)不用關。
  - 只在打包版跑的測試用 `buildOnly()` 在開發模式略過(報告顯示 skipped),不用另一份設定或標籤過濾,報告才看得到「略過」。
  - 開發站記住時間 30 秒,常數放 `shared/constants/sheet.ts`(跟讀試算表逾時放一起)。

## 作法

1. `playwright.config.ts`｜`webServer`、`use.baseURL`｜`E2E_DEV=1` 時改起 `nuxt dev --port 3101 --envName e2e --no-tui`,帶 `NUXT_IGNORE_LOCK=1`,`baseURL` 跟著換｜沿用原本 `webServer.env` 的 `NUXT_LISTINGS_SOURCE=sample`｜ACT-01、ACT-02
2. `nuxt.config.ts`｜`$env.e2e`｜`buildDir: '.nuxt-e2e'`、`devtools.enabled: false`｜—｜ACT-01
3. `.gitignore`｜—｜加 `.nuxt-e2e/`｜沿用 `.nuxt/` 那行｜—
4. `package.json`｜`scripts`｜加 `test:e2e:dev`: `E2E_DEV=1 playwright test`｜沿用 `test:e2e`｜ACT-01、ACT-02
5. `tests/e2e/helpers/test.ts`(新)｜`test`、`buildOnly`、`STORAGE_BLOCKED_IN_DEV`｜`test` 擴充 `page`:`goto`、`reload` 拿到 HTML 後等 `window.useNuxtApp().isHydrating === false`;`buildOnly(reason)` 在 `E2E_DEV=1` 時 `test.skip`｜—｜ACT-01、ACT-03
6. `tests/e2e/*.spec.ts`｜`import`｜`test`、`expect` 改從 `./helpers/test` 引入｜—｜ACT-01、ACT-03
7. `tests/e2e/headers.spec.ts`、`font.spec.ts`｜整個檔｜`buildOnly()`(CSP 標頭、數打包產物裡的字型切片)｜—｜ACT-01、ACT-03
8. `tests/e2e/detail.spec.ts`｜UI-03、UI-09、STATE-02、ERR-04 自助刊登那條、ERR-05、REG-03｜`buildOnly()`(自助刊登靠靜態站 404 頁在瀏覽器補畫面、讀打包產物、CSP);ERR-03 用 `buildOnly(STORAGE_BLOCKED_IN_DEV)`｜—｜ACT-01、ACT-03
9. `tests/e2e/favorites.spec.ts`｜REG-03;ERR-01、ERR-07｜REG-03 `buildOnly()`(讀打包產物);ERR-01、ERR-07 `buildOnly(STORAGE_BLOCKED_IN_DEV)`｜—｜ACT-01、ACT-03
10. `tests/e2e/not-found.spec.ts`｜UI-06｜`buildOnly()`(靜態站回 404 狀態碼)｜—｜ACT-01、ACT-03
11. `tests/e2e/share.spec.ts`｜ACT-02｜預期網址由寫死 `http://localhost:8787/p/SAMPLE01` 改成 `new URL('/p/SAMPLE01', page.url()).href`｜沿用同檔 ACT-01 用 `page.url()` 的比法｜ACT-01、ACT-03
12. `server/services/dev-cache.ts`(新)｜`createShortCache(ttlMs, now)`、`devCache`｜同一個 key 在 `ttlMs` 內重用(含讀取中的那次),失敗就刪掉不記住;`devCache` 在 `import.meta.dev` 時用 `DEV_SHEET_CACHE_MS`,其他是 0(每次都跑)｜沿用 `server/services/prerender-once.ts:2` 的 `createOnce` 寫法｜UNIT-01、ACT-04～07
13. `shared/constants/sheet.ts`｜`DEV_SHEET_CACHE_MS`｜`30000`｜沿用同檔 `SHEET_FETCH_TIMEOUT_MS`｜UNIT-01、ACT-05
14. `server/routes/data/listings.json.ts`｜預設匯出、`loadListings`｜讀資料抽成 `loadListings()`,外面包 `prerenderOnce('listings', () => devCache('listings', loadListings))`;開發站真的去讀時印 `[listings] 讀試算表`｜沿用原本的 `prerenderOnce`｜ACT-04～07
15. 文件:`README.md`、`tests/README.md`、`server/README.md`、`docs/pitfalls.md`｜—｜寫新指令、`helpers/test.ts`、`dev-cache.ts`、三條踩雷｜—｜—
16. `.claude/project.json`｜`commands.testDev`｜填 `npm run test:e2e:dev`｜—｜ACT-02

## 作法選擇

- 選了:同一份 Playwright 設定用環境變數切開發模式;上線版限定的測試在開發模式 `test.skip`。
- 沒選:另寫一份開發模式專用設定檔 —— 兩份設定的共同部分(範例資料、瀏覽器)要改兩邊,容易漏;用標籤過濾(`grepInvert`)—— 被過濾的測試不會出現在報告裡,看不出哪些沒跑。
- 開發站記住:選了新增 `dev-cache.ts` 疊在 `prerenderOnce` 裡面;沒選把 `createOnce` 改成兼管兩種(打包是「永遠記住、失敗也記」,開發是「30 秒、失敗不記」,規則相反,放一起會變成一堆條件判斷)。

## 階段紀錄

- S1 開工:從 `dev` 切到 `feat/T-013-dev-wait`;檔位放手(小改動預設)。
- S2 釐清:契約如上;大小小(四種算大的情況都沒碰到);沒有待問。
- S3 plan:先實測開發模式跑全部 e2e(51 條失敗),依失敗原因定作法:等接上互動、上線版限定的略過、開發工具面板關掉、寫死網址改掉;測試分 UNIT／開發模式 e2e／打包全套／開發站實測。
- S4 實作:主對話自己做(探索和實作交錯,每改一步都要重跑 e2e 看結果,派出去反而要來回);停下來問 0 次、自己決定 0 次、升級 0 次。改 `.claude/project.json` 被權限擋下,使用者同意後由主對話代改。

## 修改檔案

- [修改] `playwright.config.ts` — 開發模式切換
- [修改] `nuxt.config.ts` — `$env.e2e`
- [修改] `.gitignore` — `.nuxt-e2e/`
- [修改] `package.json` — `test:e2e:dev`
- [新增] `tests/e2e/helpers/test.ts` — 共用 `test`、`buildOnly`
- [修改] `tests/e2e/detail.spec.ts` — 引入來源、`buildOnly`
- [修改] `tests/e2e/favorites.spec.ts` — 引入來源、`buildOnly`
- [修改] `tests/e2e/font.spec.ts` — 引入來源、整檔 `buildOnly`
- [修改] `tests/e2e/headers.spec.ts` — 引入來源、整檔 `buildOnly`
- [修改] `tests/e2e/home.spec.ts` — 引入來源、UI-12 補斜線 `buildOnly`
- [修改] `tests/e2e/list.spec.ts` — 引入來源
- [修改] `tests/e2e/listings.spec.ts` — 引入來源
- [修改] `tests/e2e/not-found.spec.ts` — 引入來源、`buildOnly`
- [修改] `tests/e2e/share.spec.ts` — 引入來源、寫死網址
- [修改] `tests/e2e/shell.spec.ts` — 引入來源
- [新增] `server/services/dev-cache.ts` — 開發站短暫記住
- [新增] `tests/unit/server/dev-cache.test.ts` — UNIT-01
- [修改] `shared/constants/sheet.ts` — `DEV_SHEET_CACHE_MS`
- [修改] `server/routes/data/listings.json.ts` — 包 `devCache`
- [修改] `README.md` — 文件
- [修改] `tests/README.md` — 文件
- [修改] `server/README.md` — 文件
- [修改] `docs/pitfalls.md` — 文件
- [修改] `.claude/project.json` — `testDev`(使用者同意,由主對話代改)
- [修改] `plan/T-013-plan.md` — 本檔
- [不進這張] `.claude/launch.json` — 本機設定(`localOnly`)

## 測試項目

- [x] **UNIT-01** `createShortCache` 規則(AC-4、AC-5、AC-6、AC-7) — ✅ 6 passed(`npx vitest run tests/unit/server/dev-cache.test.ts`)。先失敗:`Test Files 1 failed`(`server/services/dev-cache` 還不存在)。佐證:vitest 實跑輸出
  - 前置:假時鐘,`ttlMs = 30000`
  - 步驟:`tests/unit/server/dev-cache.test.ts` 六條:29.999 秒內重用、同時三次共用一次、滿 30 秒重讀、失敗下一次馬上重讀、不同 key 各自記、`ttlMs = 0` 每次都跑
  - 預期:呼叫次數依序 1、1、2、2、2、3
  - 判斷:`npx vitest run tests/unit/server/dev-cache.test.ts` 六條全過;實作前先跑到失敗
  - 佐證:測試輸出
- [x] **ACT-01** 開發模式跑全部 e2e 不用打包(AC-1) — ✅ `121 passed、15 skipped`,共 50 秒,沒有打包。先失敗:加 `helpers/test.ts` 前開發模式跑是 `51 failed、85 passed`。佐證:Playwright 實跑輸出與 time 計時
  - 前置:沒有開在 3101 的站;平常的開發站(3001)開著也可以
  - 步驟:1. `npm run test:e2e:dev`
  - 預期:啟動指令是 `nuxt dev`,沒有 `nuxt generate`;上線版限定的 15 條是 skipped,其他全過
  - 判斷:結果 `0 failed`,skipped 的都是標了 `buildOnly` 的
  - 佐證:測試輸出與耗時
- [x] **ACT-02** 只跑指定的測試檔(AC-2) — ✅ 輸出只有 `tests/e2e/share.spec.ts`,`9 passed`。佐證:Playwright 實跑輸出
  - 步驟:1. `npm run test:e2e:dev tests/e2e/share.spec.ts`
  - 預期:只出現 `share.spec.ts` 的測試
  - 判斷:輸出的每一條都是 `share.spec.ts`
  - 佐證:測試輸出
- [x] **ACT-03** 合併前全套(打包版)全過(AC-3、AC-8) — ✅ `npm run check` 全過;單元 `153 passed`;打包版 e2e `136 passed`,沒有 skipped(Node 24)。佐證:check、vitest、Playwright 實跑輸出
  - 前置:沒有開在 8787 的站
  - 步驟:1. `npm run check` 2. `npm run test:unit && npm run test:e2e`
  - 預期:檢查全過;單元測試全過;e2e 沒有 skipped、沒有 failed
  - 判斷:e2e 通過數 = 全部測試數(136)
  - 佐證:測試輸出
- [x] **ACT-04** 開發站接真試算表連開 20 頁以上只讀一次(AC-4) — ✅ 首頁、四個入口、收藏頁、18 則詳情頁共 24 頁,全部 200、沒有「資料暫時讀不到」;這段時間讀試算表 1 次,紀錄沒有 HTTP 429。佐證:curl 逐頁狀態碼與開發站紀錄行數(port 3102,真試算表)
  - 前置:用 `.env` 的真試算表設定起一個開發站(port 3102,`--envName e2e`)
  - 步驟:1. 30 秒內依序打開首頁、四個入口、收藏頁和 15 則以上的詳情頁,共 21 頁以上
  - 預期:每頁 HTTP 200、沒有「資料暫時讀不到」;開發站紀錄 `[listings] 讀試算表` 只出現 1 次
  - 判斷:數紀錄裡那行出現的次數 = 1
  - 佐證:每頁狀態碼與紀錄行數
- [x] **ACT-05** 超過 30 秒重新整理會重讀(AC-5) — ✅ 等 31 秒前讀 1 次,過期後第一次要資料變 2 次。沒有實際改試算表(會動正式資料)。佐證:開發站紀錄行數(port 3102,真試算表)
  - 前置:接 ACT-04
  - 步驟:1. 等超過 30 秒 2. 重新整理一頁
  - 預期:紀錄多一行 `[listings] 讀試算表`(重讀了,試算表改過的值會出現)
  - 判斷:紀錄行數從 1 變 2
  - 佐證:紀錄行數;實際改試算表一格要改正式資料,不由開發做(見測試結果)
- [x] **ACT-06** 讀失敗不記住(AC-6) — ✅ 兩次都顯示讀不到;10 秒內讀了 8 次(都是 `讀不到試算表(HTTP 404)`)。佐證:curl 與開發站紀錄(port 3103,錯的試算表代碼)
  - 前置:開發站用錯的試算表代碼(`NUXT_SHEET_ID=not-a-real-sheet`)
  - 步驟:1. 10 秒內打開首頁兩次
  - 預期:兩次都顯示讀不到資料;紀錄 `[listings] 讀試算表` 每開一次頁就增加(沒有被記住)
  - 判斷:行數 ≥ 2(每開一次頁,伺服器端和瀏覽器端各會要一次資料,讀失敗還會重試,所以不是剛好 2)
  - 佐證:紀錄行數
- [x] **ACT-07** 打包照樣只讀一次、產物跟改之前一樣(AC-7) — ✅ 摘要印 1 次;檔案清單除每次打包都換的 `_nuxt/builds/meta/<編號>.json` 外相同;`listings.json` 都是 57 則,去掉日期欄位後相同(範例資料日期照「今天」推算,舊版是前一天打包)。佐證:npm run generate 輸出、檔案清單 diff、資料檔比對腳本
  - 前置:改之前的打包結果清單已存一份(範例資料)
  - 步驟:1. `npm run generate`(範例資料)2. 比對檔案清單、`data/listings.json`(去掉打包時間)3. 數打包輸出裡執行摘要印了幾次
  - 預期:檔案清單只差在打包雜湊檔名;`listings.json` 除 `builtAt` 外相同;摘要只印 1 次
  - 判斷:如上
  - 佐證:比對結果

## 測試結果

結果直接勾在上方測試項目。驗證版本:(見開頭 `verified`)。AC-5「營運者實際改試算表一格」沒有做(會動正式資料),用「過 30 秒會重讀」證明。

## 驗收把關

派 `acceptance-reviewer`(小改動)。把關版本:tree:cc8a7ae67c81fca9ea5aef30548bc0cfa3811863;第 1 次把關。

| 驗收條件 | 第一段(只看單和改動) | 結果 | 對應測試 | 改在哪 | 說明 |
|---|---|---|---|---|---|
| AC-1 | 有做到;但需求 1 的 `testDev` 沒填,UI-12 補斜線測試沒標略過 | ⚠️ 待確認 | ACT-01 | `package.json:19`、`playwright.config.ts:4-19`、`tests/e2e/helpers/test.ts:37-39` | (1) `.claude/project.json` 沒有 `testDev`;(2) `home.spec.ts:154` 的 UI-12 沒加 `buildOnly()`,開發模式顯示通過不是略過 |
| AC-2 | 有做到 | ⚠️ 待確認 | ACT-02 | `package.json:19` | 指令可以用,但 `testDev` 還沒填 |
| AC-3 | 看不出來(要實際跑) | ✅ 達成 | ACT-03 | `playwright.config.ts:12-13` | 打包版 136 條通過、沒有略過;單元 153 條重跑通過 |
| AC-4 | 有做到 | ✅ 達成 | UNIT-01、ACT-04 | `server/services/dev-cache.ts:4-21`、`server/routes/data/listings.json.ts:9-14` | 24 頁全部 200、讀 1 次 |
| AC-5 | 有做到 | ⚠️ 待確認 | UNIT-01、ACT-05 | `server/services/dev-cache.ts:10` | 只證明過 31 秒會重讀,沒有證明「改某一格後看到新值」 |
| AC-6 | 有做到 | ✅ 達成 | UNIT-01、ACT-06 | `server/services/dev-cache.ts:13-15` | 錯的試算表代碼,10 秒內讀 8 次 |
| AC-7 | 有做到 | ✅ 達成 | UNIT-01、ACT-07 | `server/services/dev-cache.ts:21`、`server/routes/data/listings.json.ts:10` | 摘要印 1 次;產物相同 |
| AC-8 | 看不出來(要實際跑) | ✅ 達成 | ACT-03 | — | lint、排版重跑通過(Node 24) |

- 多做的:開發模式 e2e 的配套(等畫面接上互動、獨立暫存資料夾與關開發工具面板、允許跟開發站同時跑、分享測試寫死網址);略過範圍比需求 2 多兩類(靜態站 404／自助刊登靠 404 頁補畫面、儲存停用時開發版除錯工具出錯);踩雷紀錄多兩條
- 超出範圍:沒有
- 影響範圍少列:`/data/listings.json` 被 `useListings`、`useListing`、`useFavoriteListings` 用到(只影響開發站);所有 e2e 改經 `helpers/test.ts`,CI 的打包版 e2e 每次開頁也多等接上互動
- 寫死:沒有
- 兩段判定不一樣:沒有

把關後處理:`testDev` 已由主對話代改(使用者同意);UI-12 已加 `buildOnly()`,開發模式重跑 `home.spec.ts` 為 11 passed、1 skipped(UI-12)。AC-5 使用者決定接受現有佐證(單元測試加「過 30 秒會重讀」實測,2026-12-14)。

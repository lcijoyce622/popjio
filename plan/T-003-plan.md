---
ticket: T-003
status: done
size: 大
mode: 陪跑
branch: feat/T-003-home-list
verified: tree:8dcdba8fbdf3d854c9201dd7fb610ca3af269ad0
updated: 2026-12-13
---

# T-003 plan:首頁與列表

對應的單:T-003(單放在 `~/code/my-tickets/popjio/tickets/T-003.md`;位置用 `python3 ~/code/ai-config/hooks/scripts/card_location.py` 查)。需求、驗收條件、規格檢查都在單上,這裡只寫工程的部分。實作清單:`.git/task/T-003/brief.md`。

## 契約(工程面)

- 完成條件:單上的驗收條件全部通過,加上 `npm run check`、單元測試、e2e 全過;打包後首頁與四個入口的 HTML 有卡片內容。
- 不做(工程面):不做詳情頁(T-004,卡片先連到 `/p/<id>`);不做收藏按鈕的功能(T-005,卡片不放愛心);不做分享按鈕(T-005);不做說明頁內容(T-006,頁尾與選單只連過去);不改打包讀試算表的程式與資料檔格式;不做電腦版左篩選右多欄;縣市分組只加在常數表,不改試算表的縣市寫法。
- 分流:大(新頁面、新流程、共用元件與規則、改到頁首)。

## 上游對照

- 技術設計「工作拆分」T-003:文字樣式(rem、手機 767px 以下 20px 以上的大字縮一級)、入口、依類別逛、本週新收錄、篩選放網址、只看本週新增、卡片、沒結果。
- 技術設計其他約束:篩選只有 `shared/rules/filter.ts` 一份;網址參數只接受常數表的值、關鍵字最多 30 字;資料檔讀取狀態 `loading → ready | empty | error`;頁面放 `app/pages/index.vue`、`app/pages/[type]/index.vue`。
- 工作拆分對到作法:文字樣式 → 第 3 步;入口、依類別逛、本週新收錄 → 第 9 步;篩選放網址、只看本週新增 → 第 4、8、10 步;卡片 → 第 6 步;沒結果 → 第 10 步。
- 要先試做:這張單沒有。
- 畫面:`design/mockups/v1-visual.html` 首頁、列表(手機);`v1-desktop.html` 首頁、列表(平板、電腦);設計規範 `design/design-system.html`。

## 工程待問

- 頁首選單(單的需求 9)設計圖沒畫:實作第 11 步做兩版截圖給使用者選(停下等選擇)。

## 作法

1. `shared/constants/listing.ts`｜`LISTING_TYPES`、`CATEGORIES`、新增 `COUNTY_REGIONS`、`LIST_BATCH_SIZE`、`KEYWORD_MAX_LENGTH`、`NEW_WITHIN_DAYS`｜類型與類別各加 `colors: [淺, 深]`、類別加 `icon` 鍵;縣市分北中南東離島五組;每批 20、關鍵字 30 字、新 = 7 天｜沿用同檔 `LISTING_TYPES`、`COUNTIES`;顏色取 `design/design-system.html:312-313`｜UNIT-01
2. `shared/rules/date.ts`｜新增 `daysBetween`、`formatBuiltAt`、`formatUpdatedOn`｜兩個 `YYYY-MM-DD` 相差天數;`builtAt`(ISO)轉台北時間 `MM/DD HH:mm`;`2026-12-07` 轉 `12/7(一)`｜沿用同檔 `toTaipeiDate`、`addDays`｜UNIT-02、UNIT-03、UNIT-13
3. `app/assets/css/base.css`｜文字樣式｜`.t-hero` 2.25rem、`.t-page` 1.5rem、`.t-dialog` 1.125rem、`.t-btn` 1rem、`.t-body` .875rem、`.t-tiny` .75rem;767px 以下 `.t-hero` 1.875rem、`.t-page` 1.25rem;加設計規範的 `.btn`、`.btn.primary`、`.linkbtn`、`.chip`、`.badge`、`.input`、`.notice` 共用樣式｜沿用 `design/design-system.html:44-57,68,115-123`(字級表 `:215-222`)｜UI-10
4. `shared/rules/filter.ts`(新增)｜`parseListQuery`、`toListQuery`、`sharedQuery`、`filterListings`、`sortListings`、`latestListings`、`isNew`｜網址參數 → 篩選條件(只收常數表的值、關鍵字去空白後截 30 字);條件 → 網址參數;換入口時只留類別、縣市、關鍵字、只看本週新增;依類型、細項、類別(任一符合)、縣市、關鍵字(比開頭一小段、類型名稱、細項名稱、縣市名稱、行政區)、只看本週新增篩選;依收錄日新到舊排,同一天照資料檔順序｜新寫,放 `shared/rules/`;型別放 `shared/types/listing.ts` 的 `ListFilters`｜UNIT-04～UNIT-12
5. `shared/rules/listings-view.ts`(新增)、`app/composables/useListings.ts`、`useToday.ts`、`useListFilters.ts`(新增)｜`pickListings`、`toListingsStatus`、`useListings`、`useToday`、`useListFilters`｜每頁只帶自己需要的資料:`useListings(範圍)` 用 `useAsyncData('listings:' + 範圍)` 讀 `/data/listings.json` 後在打包時挑出——`meta` 只留 `updatedOn`、`builtAt`,`latest` 留最新三則,四種類型各留自己的刊登;已下載過的範圍用 `getCachedData` 直接用;狀態 `loading | ready | empty | error`;`useToday` 先回打包當天,畫面掛上後換成瀏覽器的台北今天;`useListFilters` 正在接手打包出來的畫面時回空條件,其他時候讀網址｜新寫,純函式放 `shared/rules/`,其餘放 `app/composables/`｜STATE-01～STATE-03、UI-11、UNIT-15
6. `shared/rules/listing-card.ts`(新增)、`app/components/listing/ListingCard.vue`、`CategoryBlob.vue`(新增)｜`describeListing`、卡片、類別小圖示｜`describeListing(listing, today)` 回卡片要顯示的文字:徽章(「新」→ 細項名稱,沒有細項用類型名稱 →「補習班／學校」→ 類別)、地區(縣市未提顯示「地區未提」)、「N 天前收錄」(0 天「今天收錄」)、自助刊登;卡片只負責排版,開頭一小段三行截斷,整張卡片連到 `/p/<id>`,不放愛心｜樣式沿用 `design/design-system.html:55-62`(`.badge`、`.blob`、`.post`);圖示路徑 `:287-294`｜UI-04、UI-05、UI-06、UNIT-14
7. `server/sample/sheet.json`、`tests/e2e/listings.spec.ts`｜範例資料｜加 `LIST001`～`LIST052` 共 52 列(組成見實作清單);`listings.spec.ts` 改成「這 5 則在、被排除的 3 則不在」｜沿用同檔欄位與 `{{today-N}}` 寫法｜ACT-05
8. `app/components/listing/ListingFilters.vue`(新增)｜篩選列｜關鍵字輸入(`maxlength` 30,元件自己記住打的字、用 `v-model`,外面傳進來的關鍵字跟「自己的字去掉前後空白」不同時才回填)、細項一排(只有找空間)、類別一排可複選(`aria-pressed`)、縣市下拉(五組 `optgroup`,第一項「全部縣市」)、「只看本週新增」切換、結果數、「清除篩選」;只送事件 `update:filters`,不自己改網址｜樣式沿用 `design/design-system.html:53-54,65-67,121-123`(`.chip`、`.catrow`)｜ACT-01～ACT-04、ACT-06、ACT-12
9. `app/pages/index.vue`｜首頁｜標語 + 本週更新日(`formatUpdatedOn(updatedOn)`,「本週更新於 12/7(一)」)+ 四顆入口泡泡(我想學最大)+ 依類別逛(七顆類別,連到 `/course?cat=<代碼>`)+ 本週新收錄三則(`useListings('latest')`)+「看全部」連到 `/course?new=1` + 一句免責連到 `/disclaimer`｜【難】版面照 `design/mockups/v1-visual.html` 首頁(手機)、`v1-desktop.html` 首頁(平板、電腦);泡泡樣式 `design/design-system.html:74-79,129-138`、`design/mockups/v1-visual.html:130-138,247-253,300`｜UI-01、UI-02、UI-03
10. `app/pages/[type]/index.vue`(新增)｜列表頁｜驗證 `type` 在 `LISTING_TYPES`,不在就丟 404;資料用 `useListings(type)`、條件用 `useListFilters`;篩選改了用 `router.replace` 寫回網址;先顯示 20 則,底部放觀察元素,進畫面就多 20 則,加完若觀察元素還在畫面上就再加;已顯示筆數存在 `useState('list-count:' + 網址)`,返回時還原;四種狀態:載入中(logo 動畫)、沒結果(「這個條件目前沒有刊登」+ 清除篩選)、出錯(掉眼淚 logo +「資料暫時讀不到」+「重新整理」)、有結果｜【難】沿用第 4、5、6、8 步;樣式照 `v1-visual.html` 列表｜ACT-01～ACT-12、ERR-01～ERR-06
11. `app/components/layout/AppHeader.vue`｜入口連結、頁首選單｜入口連結在列表頁時用 `useListFilters` 的條件帶上 `sharedQuery`;目前入口加 `aria-current="page"`;新增選單按鈕,打開後有「收錄與下架」「免責聲明」(按 Esc 或點外面關閉)｜【難】選單位置先做兩版截圖給使用者選,選定才寫;沿用同檔 `ENTRY_ICON_PATHS`｜ACT-03、ACT-11、UI-07
12. `app/components/layout/AppFooter.vue`｜網站最後更新｜加一行「網站最後更新:MM/DD HH:mm」(`useListings('meta')` 的 `builtAt` 經 `formatBuiltAt`);讀不到時不顯示這行;頁尾連結字級固定 `0.8125rem`(維持現在的 13px,不被全站 `.linkbtn` 改到)｜沿用同檔、第 2、5 步｜UI-08、ERR-03
13. `app/components/common/PopjioLoading.vue`、`PopjioSad.vue`(新增)｜載入中與出錯 logo｜SVG 與動畫照設計規範;載入中的 svg 加 `loading` class,並在小球 `.pb` 前面插 6 顆 `circle.pt` 當尾巴;系統開「減少動態」時不動｜【難】`design/design-system.html:88-110`(樣式)、`:316-345`(SVG 與載入中動畫,6 顆尾巴在 `:339-340`;影格由那段程式算出,把算出的 CSS 搬進元件)｜STATE-01、ERR-03
14. `nuxt.config.ts`｜`nitro.prerender`｜`routes` 加 `/course`、`/model`、`/seeking`、`/space`;加 `autoSubfolderIndex: false`(打包成 `course.html`,網址不會被補上結尾斜線)｜沿用同檔 `:22`｜UI-09、UI-12
15. `docs/tech-v1.md`、`docs/architecture.md`、`app/README.md`、`shared/README.md`、`tests/README.md`｜文件｜技術設計共用接口段補 `filter.ts` 的函式與 `ListFilters`;資料夾 README 補新檔｜—｜—

## 範圍對照

- AC-1 → 第 9 步;AC-2、AC-3、AC-12 → 第 4、10 步;AC-4 → 第 4、11 步;AC-5、AC-6、AC-7 → 第 4、8、10 步;AC-9、AC-10 → 第 10 步;AC-11 → 第 4、6 步;AC-13 → 第 5、10、12、13 步;AC-14 → 第 9、10、14 步;AC-15 → 第 3、6、8、9、10 步;AC-16 → 第 2、12 步(上線後 MAN-02 實測);需求 9(頁首選單)→ 第 11 步。
- 會不會改到需求以外的行為:會改到頁首(入口連結帶條件、多一顆選單按鈕;「我的收藏」按鈕照設計規範多了按鈕厚度的陰影、滑過會浮起)和頁尾(多一行更新時間;連結字級維持 13px),所有頁面都看得到,MAN-01 附頁首頁尾改前改後截圖;範例資料變多,影響 `listings.spec.ts` 的預期,改成只檢查關鍵的幾則。

## 影響範圍

- 工具查到的:專案沒有影響範圍工具(`impact.tool: none`),用搜尋補:`LISTING_TYPES` 被 `AppHeader.vue`、`shared/rules/parse.ts`、`tests/unit/listing.test.ts` 引用;`CATEGORIES`、`COUNTIES` 被 `shared/rules/parse.ts`、`shared/rules/muse-fields.ts`、`tests/unit/listing.test.ts` 引用——第 1 步只加欄位、不改既有欄位,這些照舊。
- 人工補的:`server/sample/sheet.json` 被 `tests/unit/server/sheet-source.test.ts`(找 SAMPLE02)和 `tests/e2e/listings.spec.ts` 用;頁首頁尾被 `tests/e2e/shell.spec.ts` 檢查連結與三種寬度。

## 作法選擇

- 選了:每頁只帶自己需要的資料。首頁帶最新三則和更新時間,四個入口頁各帶自己類型的刊登,頁尾只帶更新時間;打包時從 `/data/listings.json` 挑出來放進那一頁。第一次換到另一個入口要下載那個入口的資料,下載過就不再等。
- 沒選:每頁帶整份資料(之後詳情頁幾百頁每頁都帶 400 多則,打包變大、每頁都下載整份);列表頁只先放前 20 則再讀整份資料檔(資料到之前篩選、搜尋、載入更多都不能用,網路慢時點了像沒反應,程式要處理兩種情況)。

## 修改檔案

正式改動:

- [修改] `shared/constants/listing.ts` — 顏色、圖示鍵、縣市分組、每批筆數、關鍵字上限、新的天數
- [修改] `shared/types/listing.ts` — `ListFilters`
- [修改] `shared/rules/date.ts` — `daysBetween`、`formatBuiltAt`、`formatUpdatedOn`
- [新增] `shared/rules/listings-view.ts` — 每頁挑資料、資料狀態
- [新增] `shared/rules/listing-card.ts` — 卡片要顯示的文字
- [新增] `shared/rules/filter.ts` — 篩選、排序、網址參數
- [新增] `app/composables/useListings.ts`、`app/composables/useToday.ts`、`app/composables/useListFilters.ts`
- [新增] `app/components/listing/ListingCard.vue`、`app/components/listing/CategoryBlob.vue`、`app/components/listing/ListingFilters.vue`
- [新增] `app/components/common/PopjioLoading.vue`、`app/components/common/PopjioSad.vue`
- [修改] `app/pages/index.vue` — 首頁
- [新增] `app/pages/[type]/index.vue` — 列表頁
- [修改] `app/components/layout/AppHeader.vue` — 入口帶條件、頁首選單
- [修改] `app/components/layout/AppFooter.vue` — 網站最後更新
- [修改] `app/assets/css/base.css` — 文字樣式與共用元件樣式
- [修改] `nuxt.config.ts` — 預先產生四個入口頁
- [修改] `server/sample/sheet.json` — 加 52 列範例
- [新增] `app/components/common/ListingsState.vue` — 讀取中、讀不到資料兩個畫面(改動審查後加)
- [新增] `app/components/home/EntryGrid.vue`、`app/components/home/LatestList.vue` — 首頁拆出的區塊(改動審查後加)
- [新增] `app/components/layout/HeaderMenu.vue` — 頁首「更多」選單(改動審查後加)
- [新增] `app/composables/useInfiniteList.ts` — 滑到底載入下一批(改動審查後加)
- [新增] `shared/rules/labels.ts` — 代碼查顯示名稱、合法入口判斷(改動審查後加)
- [修改] `shared/rules/parse.ts` — 讀試算表「類型」改用 `sheetLabel` 對照(入口改名,使用者要求)
- [修改] `docs/product.md`、`docs/sheet.md` — 入口名稱(使用者要求)
- [新增] `app/components/listing/ConditionBar.vue`、`app/composables/useScrolledPast.ts`、`app/components/common/EntryIcon.vue` — 條件列、偵測捲出篩選區、共用入口圖示(UI/UX 審視後,使用者選)
- [新增] `app/utils/entry-icon-paths.ts` — 入口圖示線條路徑(給 `EntryIcon` 用)
- [修改] `design/design-system.html` — 已選標籤樣式改成 K(使用者選)
- [不進這張] `app/composables/useHeroFx.ts` — 互動試用版,使用者決定都不要,待刪
- [不進這張] `.obsidian/app.json`、`.obsidian/appearance.json`、`.obsidian/core-plugins.json`、`.obsidian/workspace.json` — 本機筆記軟體設定
- [不進這張] `zz-shot.mjs` — 暫時的截圖腳本

測試、文件:

- [新增] `tests/unit/rules/labels.test.ts`(改動審查後加)
- [新增] `tests/unit/rules/filter.test.ts`、`tests/unit/rules/listings-view.test.ts`、`tests/unit/rules/listing-card.test.ts`
- [修改] `tests/unit/rules/date.test.ts`、`tests/unit/listing.test.ts`
- [新增] `tests/e2e/home.spec.ts`、`tests/e2e/list.spec.ts`
- [修改] `tests/e2e/listings.spec.ts`、`tests/e2e/shell.spec.ts`、`tests/e2e/headers.spec.ts`(CSP 檢查加 `/course`)
- [修改] `docs/tech-v1.md`、`docs/architecture.md`、`app/README.md`、`shared/README.md`、`tests/README.md`
- [修改] `plan/T-002-plan.md` — 狀態改 `done`(T-002 已合併)

## 測試項目

範例資料的組成(第 7 步加的 52 列)寫在實作清單「測試資料」;下面「範例資料」都指打包時 `NUXT_LISTINGS_SOURCE=sample` 的結果。e2e 跑打包版(`playwright.config.ts`),手機寬 375×812、平板 768×1024、電腦 1280×800。

### 介面(UI)

- [x] **UI-01** 手機首頁四個入口與區塊(AC-1)— 自動 — ✅ 手機首頁四個入口(泡泡各有圖示)、依類別逛、本週新收錄 4 張都在(佐證:`npx playwright test` 51 passed、`npx vitest run` 106 passed(tree:83bcbeec…,範例資料);先失敗:舊版(改動前程式)跑同一條測試失敗:`toHaveAttribute` 找不到入口)
  - 前置:範例資料,寬 375
  - 預期:四顆入口連到 `/course`、`/model`、`/seeking`、`/space`;「找老師」泡泡寬度大於其他三顆、每顆泡泡有 1 個圖示、找學生泡泡看得到「老師看這裡」;有「本週更新於…・每週一更新」一行、本週新收錄 4 張卡片、免責連結
  - 判斷:量 `getBoundingClientRect().width`,找老師 > 其他三顆各自;卡片數 `toHaveCount(4)`;免責連結 `href` 等於 `/disclaimer`
  - 佐證:測試輸出、截圖
- [x] **UI-02** 本週新收錄是四種各最新一則(AC-1,第二輪改)— 自動 — ✅ 依序 LIST001、LIST050、SAMPLE03、SAMPLE04(找老師、徵模特、找學生、找空間各最新一則),電腦四張同一排(佐證:`npx playwright test` 51 passed、`npx vitest run` 106 passed(tree:83bcbeec…,範例資料);先失敗:改規則前 `toEqual` 順序不符)
  - 前置:範例資料
  - 預期:四張卡片依序連到 `/p/LIST001`、`/p/LIST050`、`/p/SAMPLE03`、`/p/SAMPLE04`;寬 1280 四張 `top` 相同
  - 判斷:四個 `href` 照順序全等
  - 佐證:測試輸出
- [x] **UI-03** 依類別逛連到篩好的列表(AC-1)— 自動 — ✅ 點美睫到 `/course?cat=lash`(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:找不到依類別逛)
  - 前置:範例資料
  - 步驟:點「美睫」
  - 預期:網址變成 `/course?cat=lash`,美睫的類別按鈕 `aria-pressed="true"`
  - 判斷:`expect(page).toHaveURL` 全等;屬性全等
  - 佐證:測試輸出
- [x] **UI-04** 卡片欄位(AC-11)— 自動 — ✅ LIST001、LIST010、LIST004、LIST020 欄位照預期(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:`toHaveCount` 卡片 0 張)
  - 前置:範例資料,開 `/course`
  - 預期:`LIST001` 卡片有「新」「課程」「美甲」、「臺北市」、「今天收錄」;`LIST010` 有「補習班／學校」;`LIST004` 顯示「地區未提」;`LIST020`(收錄 19 天前)沒有「新」、顯示「19 天前收錄」
  - 判斷:各卡片 `toContainText` 逐項;`LIST020` 的「新」徽章 `toHaveCount(0)`
  - 佐證:測試輸出
- [x] **UI-05** 開頭一小段最多三行(規格:顯示)— 自動 — ✅ LIST049 寬 375 不超過三行且有截斷;補「等篩選套上」消除偶發量測(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:`toHaveCount` 卡片 0 張)
  - 前置:範例資料,寬 375,`LIST049`(說明 100 字)
  - 預期:段落高度不超過三行
  - 判斷:段落 `clientHeight` ≤ `3 × lineHeight + 1`,且 `scrollHeight > clientHeight`
  - 佐證:測試輸出
- [x] **UI-06** 文字只當純文字(規格:安全)— 自動 — ✅ LIST048 顯示字面 `&amp;`(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:`toBeVisible` 找不到卡片)
  - 前置:範例資料 `LIST048` 的開頭一小段含字面上的 `&amp;`(打包規則擋角括號,所以用這個測)
  - 預期:卡片顯示 `&amp;` 這五個字,不是 `&`
  - 判斷:`.snip` 的 `textContent` 含 `&amp;`
  - 佐證:測試輸出
- [x] **UI-07** 頁首選單到得了免責與收錄說明(需求 9)— 自動 — ✅ 375、1280 選單連到 /about、/disclaimer;使用者選「⋯ 在收藏右邊」(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:找不到「更多」按鈕)
  - 前置:任一頁,寬 375 與 1280
  - 步驟:1. 點選單按鈕 2. 看選單 3. 按 Esc
  - 預期:選單有「收錄與下架」`/about`、「免責聲明」`/disclaimer`;Esc 後選單關閉、焦點回到選單按鈕
  - 判斷:`href` 全等;關閉後選單 `toBeHidden`;`document.activeElement` 是選單按鈕
  - 佐證:測試輸出
- [x] **UI-08** 頁尾網站最後更新(AC-16)— 自動 — ✅ 頁尾等於 builtAt 的台北時間(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:`toHaveText` 沒有網站最後更新)
  - 前置:範例資料;讀 `/data/listings.json` 的 `builtAt`
  - 預期:頁尾文字「網站最後更新:MM/DD HH:mm」,等於 `builtAt` 換成台北時間
  - 判斷:測試裡用 `Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Taipei'})` 算出字串,文字全等
  - 佐證:測試輸出
- [x] **UI-09** 關掉 JavaScript 也看得到卡片(AC-14)— 自動 — ✅ 關 JavaScript 首頁 4 張、/course 20 張卡片(佐證:`npx playwright test` 51 passed、`npx vitest run` 106 passed(tree:83bcbeec…,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:`toHaveCount` 卡片 0 張)
  - 前置:`browser.newContext({ javaScriptEnabled: false })`
  - 步驟:開 `/` 和 `/course`
  - 預期:首頁 HTML 有 4 張卡片;`/course` 有 20 張卡片,第一張含 `LIST001` 的開頭一小段
  - 判斷:`toHaveCount`;`toContainText`
  - 佐證:測試輸出
- [x] **UI-10** 字級與三種寬度排法(AC-15)— 自動 + 手動 — ✅ 字級與 375 一欄、768 兩欄、1280 三欄全等;篩選列平板、電腦搜尋與縣市同一排、手機各一排(驗收把關後補,先失敗:舊打包版 768、1280 `Expected: 138 Received: 240`);標題在篩選列下面、「共 N 則」與標題同一行(第 2 次把關後補,先失敗:舊打包版 768、1280 `Expected: > 138 Received: 84`);縣市下拉 `appearance: none`、右內距 ≥ 40、svg 箭頭;手動:三種寬度跟設計圖並排,排法一致(首頁電腦本週新收錄 4 張一排、設計圖 3 張,為使用者決定)(佐證:`.git/task/T-003/shots/compare-home-*.png`、`compare-course-*.png`,tree:83bcbeec… 版重拍;`npx playwright test` 51 passed、`npx vitest run` 106 passed(tree:83bcbeec…,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:字級與欄數不符)
  - 前置:範例資料
  - 預期:首頁大標電腦 36px、手機 30px;列表頁標題電腦 24px、手機 20px;卡片手機 375 一欄、平板 768 兩欄、電腦 1280 三欄;篩選列平板、電腦搜尋框與縣市同一排,手機縣市在搜尋框下一排(驗收把關後補);縣市下拉 `appearance: none`、右內距至少 40px、背景圖是 svg 箭頭(commit 後補)
  - 判斷:`getComputedStyle().fontSize` 全等;同一列卡片的 `top` 相同的張數 = 欄數;搜尋框與縣市的 `top` 平板、電腦相等,手機縣市較大;標題 `top` 大於搜尋框;「共 N 則」與標題底邊差小於 8px
  - 佐證:測試輸出;三種寬度跟設計圖並排截圖(手動)

- [x] **UI-11** 每頁只帶自己需要的資料(作法選擇)— 自動 — ✅ /model 與首頁各自只帶自己的資料(佐證:`npx playwright test` 51 passed、`npx vitest run` 106 passed(tree:83bcbeec…,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:沒有 `/model/_payload.json`)
  - 前置:範例資料,打包版
  - 步驟:讀 `/model/_payload.json`、`/_payload.json`(首頁)
  - 預期:`/model` 的資料只有徵模特 3 則(SAMPLE02、SAMPLE08、LIST050);首頁的只有 LIST001、LIST050、SAMPLE03、SAMPLE04 四則
  - 判斷:回應文字含這幾個 id,首頁不含 `LIST003`、`SAMPLE01`、`SAMPLE02`
  - 佐證:測試輸出
- [x] **UI-12** 網址不會被補上結尾斜線(AC-3)— 自動 — ✅ /course 直接 200,不轉址(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:/course 不存在)
  - 步驟:`request.get('/course', { maxRedirects: 0 })`
  - 預期:直接回 200
  - 判斷:`status()` 等於 200
  - 佐證:測試輸出
- [x] **UI-13** 卡片與篩選標籤滑過效果(AC-18,使用者要求)— 自動 — ✅ 滑過卡片上浮 2px、底色白;滑過美甲標籤底色白(佐證:`npx playwright test` 47 passed(打包版,範例資料);先失敗:加滑過樣式前的打包版 `Expected: -2 Received: 0`)
  - 前置:寬 1280 開 `/course`
  - 步驟:滑過第一張卡片;滑過類別「美甲」
  - 預期:卡片 `transform` 的垂直位移 -2、背景 `rgb(255, 255, 255)`;標籤背景 `rgb(255, 255, 255)`
  - 判斷:`expect.poll` 全等
- [x] **UI-14** 入口名稱統一成找什麼(AC-17,使用者要求)— 自動 — ✅ 頁首、首頁泡泡、列表標題是找老師、徵模特、找學生、找空間;範例資料「類型」填我想學的刊登出現在 /course(佐證:`npx playwright test` 47 passed、`npx vitest run` 102 passed(UNIT-01 驗 `sheetLabel`,parse 測試照舊用「我想學」通過);先失敗:改動前程式跑新名稱的 `shell.spec.ts` UI-02 `element(s) not found`)
  - 前置:範例資料
  - 預期:顯示名稱 `['找老師','徵模特','找學生','找空間']`;`sheetLabel` 為 `['我想學','徵模特','有人想學','找空間']`
  - 判斷:全等
- [x] **UI-15** 往下滑出現目前條件列(AC-19)— 自動 — ✅ 篩選區捲出畫面後出現「目前條件」列,含找老師、美睫、臺中市;按改條件回到篩選區、搜尋框在畫面內、條件列消失(佐證:`npx playwright test` 51 passed、`npx vitest run` 106 passed(範例資料);先失敗:`toBeVisible` element(s) not found)
  - 前置:視窗 375×400 開 `/course?cat=lash&county=taichung`(只有 2 則,812 高捲不出篩選區,改矮視窗)
- [x] **UI-16** 首頁泡泡滑過浮起(AC-20)— 自動 — ✅ 寬 1280 滑過找老師泡泡 `scale` 為 1.06,滑過後 `filter` 為 brightness(1.06)、`transition` 含 filter(顏色漸變)(佐證:`npx playwright test` 51 passed、`npx vitest run` 106 passed(tree:83bcbeec…,範例資料);先失敗:`Expected: "1.06" Received: "none"`)
- [x] **UI-17** 卡片鍵盤焦點框跟著圓角(AC-20)— 自動 — ✅ 第一張卡片連結取得焦點時外層 `outline` 為 solid 3px(佐證:`npx playwright test` 51 passed、`npx vitest run` 106 passed(範例資料);先失敗:outline 不符)
- [x] **UI-18** 手機按鈕可點範圍至少 44px(需求 14)— 自動 — ✅ 寬 375 頁首入口、篩選標籤、iconbtn、linkbtn 的 `::after` 高度 ≥ 44(佐證:`npx playwright test` 51 passed、`npx vitest run` 106 passed(範例資料);先失敗:`Expected: >= 44 Received: NaN`)
- [x] **UI-19** 頁首入口旁顯示筆數(AC-21,使用者要求)— 自動 — ✅ 範例資料頁首 `.count` 依序 50、3、1、3,等於 `/data/listings.json` 各類型筆數(佐證:`npx playwright test` 55 passed、`npx vitest run` 113 passed(tree:c82fe25f…,範例資料);先失敗:`toHaveText` element(s) not found)
- [x] **UI-20** 找學生細項顯示名詞(AC-21)— 自動 — ✅ `/seeking` 的 SAMPLE03 卡片含「學生」、不含「想找老師」;`subtypeLabel('apprentice')` 為「學徒」(單元,第 6 次把關後補,範例資料沒有學徒)(佐證:`npx playwright test` 55 passed、`npx vitest run` 113 passed(tree:c82fe25f…,範例資料);先失敗:卡片文字含「想找老師」)
- [x] **UI-21** 選了類別時卡片圖示與標籤以選的類別為先(AC-22)— 自動 — ✅ `/course?cat=makeup` 每張卡片第一個類別標籤是彩妝新秘;LIST007(資料是美容護膚、彩妝新秘)顯示「彩妝新秘、美容護膚」(佐證:`npx playwright test` 55 passed、`npx vitest run` 113 passed(tree:c82fe25f…,範例資料);先失敗:弄壞驗證(暫時不傳選取類別)第一個標籤多出美容護膚)
  - 前置:範例資料 LIST007 類別改成「美容護膚、彩妝新秘」(原本只有彩妝新秘,範例資料沒有選取類別不在第一個的刊登)
- [x] **UI-22** 首頁大圖波點背景(AC-22)— 自動 — ✅ `section.hero::before` 背景是 radial-gradient 波點(佐證:`npx playwright test` 55 passed、`npx vitest run` 113 passed(tree:c82fe25f…,範例資料);先失敗:改前 `Received: "none"`)

### 狀態(STATE)

- [x] **STATE-01** 載入中顯示 logo 動畫(規格:體驗)— 手動 — ✅ 出現載入中 logo 和「正在整理這週的貼文…」,不顯示「共 N 則」,約 4 秒後換成 3 張卡片(佐證:`.git/task/T-003/shots/state01-loading.png`、`state01-ready.png`;來源:網路攔截)
  - 前置:打包版預覽;用 `page.route` 讓 `**/space/_payload.json*` 失敗、`**/data/listings.json` 晚 4 秒回應,從首頁點「找空間」(一般換頁會先等該頁資料檔下載完才切換,不會出現載入中,使用者決定接受,2026-12-13)
  - 預期:出現載入中 logo 和「正在整理這週的貼文…」,資料到了換成卡片
  - 判斷:錄影或截圖看得到兩個畫面
  - 佐證:截圖
- [x] **STATE-02** 資料狀態(狀態 loading、ready、empty、error)— 自動(單元) — ✅ loading、ready、empty、error 判斷全等(佐證:`npx vitest run` 100 passed;來源:測試內造的資料;先失敗:舊版 `Cannot find module shared/rules/listings-view`)
  - 前置:`shared/rules/listings-view.ts` 的 `toListingsStatus`
  - 資料:`{ pending: true }` → `'loading'`;`{ pending: false, error: new Error('x'), data: null }` → `'error'`;`{ pending: false, error: null, data: { items: [] } }` → `'empty'`;`{ pending: false, error: null, data: { items: [一則] } }` → `'ready'`
  - 判斷:四個回傳值全等
  - 佐證:測試輸出
- [x] **STATE-03** 「新」和「幾天前」用畫面打開那天算(規格:顯示)— 自動 — ✅ 打包後 48 小時打開,「新」與幾天前照當天算(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:`toContainText` 找不到卡片)
  - 前置:讀 `/data/listings.json` 的 `builtAt`,Playwright `page.clock.setFixedTime` 設成 `builtAt` 加 48 小時
  - 預期:`LIST001` 顯示「2 天前收錄」
  - 判斷:`toContainText('2 天前收錄')`
  - 佐證:測試輸出

### 行為(ACT)

- [x] **ACT-01** 篩類別與縣市(AC-2)— 自動 — ✅ 美甲 + 美睫 + 臺中市結果與網址正確(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:找不到篩選)
  - 前置:開 `/course`
  - 步驟:1. 點「美甲」 2. 點「美睫」 3. 縣市選「臺中市」
  - 預期:1. 只剩 `LIST002`、`LIST022`、`LIST030` 三張 2. 網址 `/course?cat=nail,lash&county=taichung`
  - 判斷:卡片 `href` 集合全等;`toHaveURL` 全等(逗號可為 `%2C`,比對前先 `decodeURIComponent`)
  - 佐證:測試輸出
- [x] **ACT-02** 網址直接打開同樣結果(AC-3)— 自動 — ✅ 新的瀏覽器環境直接開網址結果相同(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:頁面不存在)
  - 前置:新的瀏覽器環境(不帶前一條的狀態)
  - 步驟:開 `/course?cat=nail,lash&county=taichung`
  - 預期:跟 ACT-01 同三張;美甲、美睫 `aria-pressed="true"`;縣市下拉值 `taichung`
  - 判斷:同 ACT-01
  - 佐證:測試輸出
- [x] **ACT-03** 換入口保留共同條件(AC-4)— 自動 — ✅ 點頁首徵模特帶著共同條件、不帶細項(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:入口連結沒帶條件)
  - 前置:ACT-02 的網址,再加 `&q=範例&new=1`
  - 步驟:點頁首「徵模特」
  - 預期:網址 `/model?cat=nail,lash&county=taichung&q=範例&new=1`;美甲、美睫、臺中市仍選著
  - 判斷:`toHaveURL` 解碼後全等;按鈕屬性、下拉值全等
  - 佐證:測試輸出
- [x] **ACT-04** 找空間的細項(AC-5)— 自動 — ✅ 找空間點時租只剩時租(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:找不到細項)
  - 前置:開 `/space`
  - 步驟:點「時租」
  - 預期:只剩 `SAMPLE04`;網址 `/space?sub=hourly`;其他三個入口頁沒有細項那一排
  - 判斷:卡片 `href` 全等;`/course` 的細項列 `toHaveCount(0)`
  - 佐證:測試輸出
- [x] **ACT-05** 關鍵字搜尋(AC-6)— 自動 — ✅ 證照搜尋結果正確(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:找不到搜尋框)
  - 前置:開 `/course`
  - 步驟:搜尋框打「證照」
  - 預期:只剩 `LIST007`、`LIST021`、`LIST035`;網址帶 `q=證照`
  - 判斷:`href` 集合全等
  - 佐證:測試輸出
- [x] **ACT-06** 沒結果與清除篩選(AC-7)— 自動 — ✅ /seeking?cat=nail 顯示沒結果與清除篩選(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:`toBeVisible` 失敗)
  - 前置:開 `/seeking?cat=nail`
  - 步驟:點「清除篩選」
  - 預期:1. 先顯示「這個條件目前沒有刊登」 2. 清除後網址回 `/seeking`、出現 `SAMPLE03`
  - 判斷:文字全等;`toHaveURL` 全等
  - 佐證:測試輸出
- [x] **ACT-07** 一次 20 則、滑到底再 20 則(AC-9)— 自動 — ✅ 20 → 40 → 50(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:`toHaveCount` 卡片 0 張)
  - 前置:開 `/course`(範例資料我想學 50 則)
  - 步驟:1. 數卡片 2. 捲到底 3. 再捲到底
  - 預期:20 → 40 → 50
  - 判斷:`toHaveCount` 全等
  - 佐證:測試輸出
- [ ] **ACT-08** 返回停在原本位置(AC-10)— 自動 — 暫停(`test.fixme`):詳情頁還沒做,點卡片是整頁載入 404,返回是否停在原位取決於瀏覽器暫存;CI(較慢的機器)與本機 CPU 調慢 4 倍時回不到原位。T-004 詳情頁做好後啟用,加上 CPU 調慢 4 倍一起驗(使用者決定,2026-12-13)
  - 前置:開 `/course`,捲兩次到底(40 則)
  - 步驟:1. 捲到第 30 張卡片並點它 2. 上一頁
  - 預期:回到列表,畫面上看得到第 30 張卡片
  - 判斷:第 30 張卡片 `toBeInViewport()`;卡片數仍是 40
  - 佐證:測試輸出;T-004 詳情頁做好後再跑一次(這張單時點進去是還沒做的詳情頁)
- [x] **ACT-09** 只看本週新增(需求 2)— 自動 — ✅ 只看本週新增 7 天內 8 則;CSP 檢查加跑 /course 無違規(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:兩條都失敗)
  - 前置:開 `/course`
  - 步驟:打開「只看本週新增」
  - 預期:只剩收錄 7 天內的 8 則(`LIST001`～`LIST007`、`SAMPLE01`);網址帶 `new=1`
  - 判斷:`href` 集合全等
  - 佐證:測試輸出
- [x] **ACT-10** 鍵盤操作篩選(規格:體驗)— 自動 — ✅ Tab 到美甲按 Space 套用(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:`toHaveCount` 失敗)
  - 前置:開 `/course`
  - 步驟:按 Tab 到「美甲」,按 Space
  - 預期:美甲被選上,卡片跟著變
  - 判斷:`aria-pressed="true"`;卡片數變少
  - 佐證:測試輸出
- [x] **ACT-11** 從首頁進列表、頁首目前入口(需求 2)— 自動 — ✅ /course?cat=nail 頁首找老師 `aria-current=page`(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:`toHaveAttribute` 失敗)
  - 前置:開 `/course?cat=nail`
  - 預期:頁首「找老師」有 `aria-current="page"`,其他三個沒有
  - 判斷:屬性全等
  - 佐證:測試輸出
- [x] **ACT-12** 關鍵字可以打空白(AC-6)— 自動 — ✅ 「美甲 證照」可打空白並找到(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:`toBeVisible` 失敗)
  - 前置:開 `/course`
  - 步驟:在搜尋框 `pressSequentially('美甲 證照')`
  - 預期:輸入框的值是 `美甲 證照`;網址 `q=美甲 證照`(解碼後)
  - 判斷:`toHaveValue('美甲 證照')` 全等
  - 佐證:測試輸出

### 異常與邊界(ERR)

- [x] **ERR-01** 網址參數亂填(AC-12)— 自動 — ✅ 只套用合法的值(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:`toHaveAttribute` 失敗)
  - 資料:`/course?cat=<script>,nail&county=mars&sub=hourly&new=yes`
  - 預期:頁面正常;只套用美甲;縣市「全部縣市」;沒有細項列;沒套「只看本週新增」;沒有跳出任何對話框
  - 判斷:監聽 `page.on('dialog')` 次數 0;美甲 `aria-pressed="true"`;下拉值 `''`
  - 佐證:測試輸出
- [x] **ERR-02** 關鍵字超過 30 字、前後空白(規格:輸入)— 自動(單元) — ✅ 超過 30 字截斷、去前後空白(佐證:`npx vitest run` 100 passed;來源:測試內造的資料;先失敗:舊版 `Cannot find module shared/rules/filter`)
  - 資料:`parseListQuery({ q: '  ' + '證'.repeat(40) + '  ' }, 'course')`
  - 預期:`q` 是 30 個「證」
  - 判斷:`Array.from(q).length === 30`
  - 佐證:測試輸出
- [x] **ERR-03** 資料檔讀不到(AC-13)— 手動 — ✅ 開發模式讀不到資料檔(`/data/listings.json` 回 500):/course 與 / 都有掉眼淚 logo、「資料暫時讀不到」、「重新整理」,頁尾沒有網站最後更新,沒有「共 N 則」(佐證:`.git/task/T-003/shots/err03-course.png`、`err03-home.png`;來源:開發模式真錯誤)
  - 前置:`NUXT_LISTINGS_SOURCE=google NUXT_SHEET_ID= npm run dev`(資料檔回錯誤)
  - 步驟:開 `/course`、`/`
  - 預期:掉眼淚 logo、「資料暫時讀不到」、「重新整理」按鈕;頁尾沒有「網站最後更新」
  - 判斷:截圖看得到這三樣;頁尾文字不含「網站最後更新」
  - 佐證:截圖
- [x] **ERR-04** 入口網址不存在(規格:錯誤)— 自動 — ✅ 站內換頁到 /abc 顯示 404(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;先失敗:舊版(改動前程式)跑同一條測試失敗:`toBeVisible` 失敗)
  - 前置:開 `/course`
  - 步驟:用站內換頁到 `/abc`(`document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router.push('/abc')`)
  - 預期:畫面出現 Nuxt 的 404 錯誤頁
  - 判斷:頁面文字含 `404`
  - 佐證:測試輸出
- [x] **ERR-05** 篩選 100 毫秒內(規格:體驗)— 自動(單元) — ✅ 篩選 5 次中位數在 100 毫秒內(佐證:`npx vitest run` 100 passed;來源:測試內造的資料;先失敗:舊版 `Cannot find module shared/rules/filter`)
  - 資料:用 `LIST001` 的欄位複製出 900 則
  - 預期:`filterListings` 加 `sortListings` 跑 5 次,中位數不超過 20 毫秒(留給畫面更新 80 毫秒)
  - 判斷:`performance.now()` 前後差的中位數 < 20
  - 佐證:測試輸出
- [x] **ERR-06** 換入口時資料下載失敗(AC-13)— 自動 — ✅ 點頁首徵模特,掉眼淚 logo、讀不到、重新整理都在,不顯示「共 N 則」(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;來源:網路攔截;先失敗:舊版(改動前程式)跑同一條測試失敗:`toBeVisible` 失敗;「共 N 則」檢查用修正前打包版跑:`toHaveCount` Expected 0 Received 1)
  - 前置:開 `/course`;用 `page.route` 讓 `**/model/_payload.json*` 和 `**/data/listings.json` 都失敗
  - 步驟:點頁首「徵模特」
  - 預期:顯示掉眼淚 logo、「資料暫時讀不到」、「重新整理」按鈕;不顯示「共 N 則」(完整驗證時補)
  - 判斷:三樣都 `toBeVisible`,「共 N 則」`toHaveCount(0)`;結果跟預期不同(例如整頁重新載入)時停下回報,不改預期
  - 佐證:測試輸出
- [x] **ERR-07** 首頁資料下載失敗(AC-13)— 自動 — ✅ 點 logo 回首頁,掉眼淚 logo、讀不到、重新整理都在(佐證:`npx playwright test` 46 passed(打包版,範例資料);來源:範例資料;來源:網路攔截;先失敗:首頁加按鈕前 `getByRole(button 重新整理)` 找不到)
  - 前置:開 `/course`;用 `page.route` 讓 `**/_payload.json*` 和 `**/data/listings.json` 都失敗
  - 步驟:點頁首 logo 回首頁
  - 預期:「本週新收錄」區顯示掉眼淚 logo、「資料暫時讀不到」、「重新整理」按鈕
  - 判斷:三樣都 `toBeVisible`
  - 佐證:測試輸出

### 單元(UNIT)

- [x] **UNIT-01** 常數表:每個類型、類別的 `colors` 都是兩個 `#RRGGBB`;`COUNTY_REGIONS` 攤平後排序等於 `COUNTIES` 的代碼排序(22 個、不重複) — ✅ 照列出的值全等(佐證:`npx vitest run` 100 passed;來源:測試內造的資料;先失敗:舊版 `AssertionError` colors 不存在)
- [x] **UNIT-02** `daysBetween('2026-12-10','2026-12-12')` = 2;`('2026-11-30','2026-12-01')` = 1;`('2026-12-12','2026-12-10')` = -2 — ✅ 照列出的值全等(佐證:`npx vitest run` 100 passed;來源:測試內造的資料;先失敗:舊版 `daysBetween is not a function`)
- [x] **UNIT-03** `formatBuiltAt('2026-12-11T17:11:00.000Z')` = `'12/12 01:11'`;`formatBuiltAt('abc')` = `null` — ✅ 照列出的值全等(佐證:`npx vitest run` 100 passed;來源:測試內造的資料;先失敗:舊版 `formatBuiltAt is not a function`)
- [x] **UNIT-04** `parseListQuery({ cat: 'lash,nail,lash,xx' }, 'course').categories` = `['nail','lash']`;`{ cat: ['makeup','nail'] }` 取第一個 → `['makeup']` — ✅ 照列出的值全等(佐證:`npx vitest run` 100 passed;來源:測試內造的資料;先失敗:舊版 `Cannot find module shared/rules/filter`)
- [x] **UNIT-05** `parseListQuery({ sub: 'hourly' }, 'space').subtype` = `'hourly'`;`({ sub: 'class' }, 'space')` = `''`;`({ sub: 'class' }, 'course')` = `''`;`({ county: 'unknown' }, 'course').county` = `''` — ✅ 照列出的值全等(佐證:`npx vitest run` 100 passed;來源:測試內造的資料;先失敗:舊版 `Cannot find module shared/rules/filter`)
- [x] **UNIT-06** `toListQuery(空條件)` = `{}`;`toListQuery({ categories:['nail','lash'], county:'taichung', q:'證照', subtype:'', onlyNew:true })` = `{ cat:'nail,lash', county:'taichung', q:'證照', new:'1' }` — ✅ 照列出的值全等(佐證:`npx vitest run` 100 passed;來源:測試內造的資料;先失敗:舊版 `Cannot find module shared/rules/filter`)
- [x] **UNIT-07** `sharedQuery({ categories:['nail'], county:'', q:'', subtype:'hourly', onlyNew:false })` = `{ cat:'nail' }` — ✅ 照列出的值全等(佐證:`npx vitest run` 100 passed;來源:測試內造的資料;先失敗:舊版 `Cannot find module shared/rules/filter`)
- [x] **UNIT-08** 三則(A 美甲臺中、B 美睫臺北、C 美甲未提)用 `{ categories:['nail','lash'] }` 篩 → A、B、C;加 `county:'taichung'` → A;不選縣市時 C 在 — ✅ 照列出的值全等(佐證:`npx vitest run` 100 passed;來源:測試內造的資料;先失敗:舊版 `Cannot find module shared/rules/filter`)
- [x] **UNIT-09** 一則 `excerpt:'Nail 課程'`、細項 `hourly`、縣市 `taichung`、行政區 `北區`:關鍵字 `nail`、`時租`、`臺中`、`北區` 都找得到;`美睫` 找不到 — ✅ 照列出的值全等(佐證:`npx vitest run` 100 passed;來源:測試內造的資料;先失敗:舊版 `Cannot find module shared/rules/filter`)
- [x] **UNIT-10** `isNew` 以今天 `2026-12-12`:`2026-12-12`、`2026-12-06` 是 `true`;`2026-12-05` 是 `false`;`2026-12-13` 是 `true` — ✅ 照列出的值全等(佐證:`npx vitest run` 100 passed;來源:測試內造的資料;先失敗:舊版 `Cannot find module shared/rules/filter`)
- [x] **UNIT-11** `sortListings` 輸入 `[A 12-10, B 12-12, C 12-10]` → `[B, A, C]` — ✅ 照列出的值全等(佐證:`npx vitest run` 100 passed;來源:測試內造的資料;先失敗:舊版 `Cannot find module shared/rules/filter`)
- [x] **UNIT-12** `latestPerType`:四種各兩則 → 依找老師、徵模特、找學生、找空間各取最新一則;缺一種就跳過;同日取原順序第一則(第二輪改) — ✅ 照列出的值全等(佐證:`npx vitest run` 106 passed;改規則前先失敗:`latestPerType is not a function`;來源:測試內造的資料;先失敗:舊版 `Cannot find module shared/rules/filter`)
- [x] **UNIT-13** `formatUpdatedOn('2026-12-07')` = `'12/7(一)'`;`'2026-12-13'` = `'12/13(日)'`;`null` = `null` — ✅ 照列出的值全等(佐證:`npx vitest run` 100 passed;來源:測試內造的資料;先失敗:舊版 `formatUpdatedOn is not a function`)
- [x] **UNIT-14** `describeListing`:`source:'self'` 含「自助刊登」;`isOrg:true` 徽章含「補習班／學校」;`county:'unknown'` 地區是「地區未提」;`subtype:null` 的徵模特徽章是「徵模特」;收錄日等於今天是「今天收錄」 — ✅ 照列出的值全等(佐證:`npx vitest run` 100 passed;來源:測試內造的資料;先失敗:舊版 `Cannot find module shared/rules/listing-card`)
- [x] **UNIT-15** `pickListings(file, 'model')` 只留 `type === 'model'`;`'latest'` 留四種各最新一則(缺的入口跳過,第二輪改);`'meta'` 的 `items` 是空陣列、`updatedOn`、`builtAt` 不變 — ✅ 照列出的值全等(佐證:`npx vitest run` 100 passed;來源:測試內造的資料;先失敗:舊版 `Cannot find module shared/rules/listings-view`)
- [x] **UNIT-21** `describeListing(…, focus)`:類別 `['skincare','makeup']` 不傳 focus → 標籤美容護膚、彩妝新秘,主圖示 skincare;focus `['makeup']` → 彩妝新秘、美容護膚,主圖示 makeup;focus 是這則沒有的類別 → 照原順序 — ✅ 全等(佐證:`npx vitest run` 113 passed;先失敗:3 failed `toEqual` 不符)

每條單元測試:前置是測試裡直接造的 `Listing` 物件(欄位照 `shared/types/listing.ts`),判斷一律 `toEqual` 全等。

### 手動(MAN)

- [x] **MAN-01** 三種寬度跟設計圖並排截圖(AC-15);頁首頁尾改前改後各一張 — ✅ 三種寬度跟設計圖並排排法一致;頁首改後多「⋯」選單,頁尾改後多網站最後更新,手機兩個連結一起換行(佐證:`.git/task/T-003/shots/compare-*.png`,tree:8dcdba8f… 版重拍(含頁首筆數、已選標籤 K、波點背景;手機頁首「找空間」筆數超出畫面需橫向滑動,使用者選頁首放筆數時已知);來源:真資料打包版)
- [x] **MAN-02** 測試站「更新網站」跑完後頁尾時間變成這次打包的台灣時間(AC-16) — ✅ 合併 PR #16 觸發「更新網站」流程(run 49100592387),完成於 18:53(台灣);測試站頁尾「網站最後更新:12/13 18:52」,等於資料檔 builtAt 2026-12-13T10:52:51Z 的台灣時間,差在一分鐘內(佐證:`gh run view` 完成時間、測試站頁尾文字;來源:測試站真資料)
- [x] **MAN-03** 測試站真資料抽看 — ✅ 測試站 `/course` 寬 375:共 209 則,前 20 張卡片都有原文與標籤、沒有替代字元(�)、高度 144～193 一致,頁面沒有錯誤訊息(佐證:`.git/task/T-003/shots/site-course-375.png`、`site-course-375-full.png`;來源:測試站真資料 473 則)

### 防呆對照

- 輸入:關鍵字最多 30 字、去前後空白 → `maxlength` + `parseListQuery` 截斷 → ERR-02、UNIT-04
- 輸入:類別、縣市、細項只接受清單值 → `parseListQuery` 只收常數表的代碼 → ERR-01、UNIT-05
- 資料量:每批 20 → `LIST_BATCH_SIZE` → ACT-07
- 狀態與流程:篩選改了就更新網址與結果 → `router.replace` → ACT-01、ACT-04、ACT-05、ACT-12
- 錯誤:資料讀不到 → 出錯狀態 → ERR-03、ERR-06;網址參數無效 → 忽略 → ERR-01、ERR-04
- 顯示:三種寬度 → UI-10、MAN-01;幾天前 → UI-04、STATE-03;三行截斷 → UI-05;真資料顯示 → MAN-03
- 體驗:載入中 logo → STATE-01;100 毫秒 → ERR-05;鍵盤 → ACT-10
- 安全:純文字 → UI-06;網址參數只接受清單值 → ERR-01

## 自己決定的事

- 第 6 步:「自助刊登」放在卡片地區那行後面(`・自助刊登`),不做成徽章;UNIT-14 驗 `isSelf`。錯了要改元件與一條測試。
- 第 6 步:地區寫成縣市接行政區不加空格(`臺北市中正區`),照設計規範卡片範例。
- 第 6 步:收錄日在今天之後也顯示「今天收錄」。
- 第 5 步:`useToday`、`useListFilters` 也接受會變的值(站內換頁時資料晚到、頁首要跟著目前入口)。
- 第 4 步:關鍵字整串比對,不用空白拆詞。
- 第 10 步:剛送出、網址還沒換好的條件先暫存,連點兩個類別不會掉一個;已顯示筆數依目前網址記(條件換了回到 20 則);入口代碼不對時用頁面驗證直接給 404。
- 第 9 步:入口泡泡先不放圖示(後來 UI/UX 審視時使用者選擇加上,圖示抽成 `EntryIcon.vue` 共用,這條已被取代)。
- 改動審查後:首頁讀不到資料的畫面改用跟列表頁同一個讀取狀態元件,字級與間距跟列表頁一致(原本首頁字較小)。錯了要在元件加一個樣式參數。
- 改動審查後:卡片「地區未提」維持原文字,不改用縣市常數的「未提」(文字不同;改了卡片會只剩「未提」)。
- 驗收把關後:列表篩選列平板、電腦改成搜尋框與縣市同一排(使用者選照設計圖,2026-12-13);全站找不到頁面補進 T-004(使用者決定)。
- 第 2 次把關後:列表頁標題移到篩選列下面,與「共 N 則」、清除篩選同一行(使用者選照設計圖,手機同順序);「有沒有選條件」的判斷從篩選元件搬到 `shared/rules/filter.ts` 的 `isFiltered`。
- 完整驗證時:頁尾兩個連結包成一組一起換行(手機寬度原本「免責聲明」單獨掉到第二行)。
- 完整驗證時:列表頁資料載入中或讀不到時不顯示「共 N 則」(原本顯示「共 0 則」),ERR-06 補這項檢查。
- commit 後(使用者要求):入口名稱改成找老師、找學生;試算表「類型」欄照舊填我想學、有人想學,`LISTING_TYPES` 加 `sheetLabel` 專門對照試算表(不用改 759 列資料、Muse 匯入照舊)。錯了要改試算表與匯入規則。
- commit 後(使用者要求):縣市下拉收起來時換站內箭頭並留右邊空間(全站 `select.input`);卡片、篩選標籤滑過效果照設計圖(上浮、變白),只在有滑鼠的裝置,減少動態效果時不位移。
- UI/UX 審視後(使用者逐條選):卡片地區那行移到最上面(純文字);往下滑出現目前條件列(只列類別、縣市、只看本週新增,不列關鍵字與細項);首頁泡泡加共用入口圖示、找學生手機短說明「老師看這裡」、更新日加「每週一更新」;泡泡滑過 `scale` 1.06 加過渡;本週新收錄改四種各最新一則(`latestPerType` 取代 `latestListings`,刪 `HOME_LATEST_COUNT`);卡片焦點框改在外層圓角;手機按鈕用 `::after` 擴大點擊區(橫向捲動列補內距避免被切)。不採用:新改小圓點、地區做成標籤、選了的類別排前面(使用者決定)。
- UI/UX 審視後:UI-15 改用 375×400 視窗(範例資料篩完只有 2 則,捲不出篩選區);`labels.ts` 補 `categoryLabel`(條件列要用)。
- UI/UX 第三輪(使用者逐條選):頁首入口旁加筆數(`meta` 範圍帶 `counts`,連結 `aria-label`「找老師,209 則」,沒有刊登顯示 0);找學生細項顯示「學生」「學徒」(`LISTING_SUBTYPES` 加 `sheetLabel`,試算表照舊);已選標籤改 K(淡杏粉底、淡框、底部內光、細微陰影,設計規範同步);卡片「幾天前收錄」靠右;選了類別時卡片主圖示與類別標籤以選的類別為先(`describeListing` 多一個 `focus` 參數);首頁大圖加淡白波點背景。不採用:首頁大圖四種動畫、分類圖示鼠標(試用後使用者決定都不要);已選標籤 A～J 各提案。
- UI/UX 第三輪:頁首入口連結名稱多了筆數,e2e 用連結名稱完全比對的幾處改成部分比對(斷言不變);在找學生頁搜「想找老師」不會再命中細項(要搜「學生」)。
- PR 後 CI 修正只改測試(UI-06 等篩選、ACT-08 暫停),使用者決定不重做驗收把關(2026-12-13,原話「把關這次不重做」)。
- PR 後 CI:UI-06 在較慢機器讀到篩選前的卡片,改成等篩選套上再比對;ACT-08 暫停到 T-004(見測試項目)。
- 改動審查後:`subtypeLabel` 在所有入口的細項裡查;各入口細項代碼不重複,結果跟原本一樣。查不到的名稱一律回空字串。

## 測試結果

結果直接勾在上方測試項目。驗證版本:tree:8dcdba8fbdf3d854c9201dd7fb610ca3af269ad0(頁首筆數、學生標籤、已選標籤 K、卡片類別排序、波點背景後重跑:vitest 113 passed、playwright 55 passed;之後只補一條單元斷言,vitest 重跑 113 passed)。

## 驗收把關

第 1 次把關(2026-12-13,派 acceptance-reviewer:過程中有 🔴、有自己決定的事;把關版本 tree:2077714b8462fea0d84ecb55576faaf260b62078)

| 驗收條件 | 第一段(只看單和改動) | 結果 | 對應測試 | 改在哪 | 說明 |
|---|---|---|---|---|---|
| AC-1 | 不適用 | ✅ 達成 | UI-01、UI-02、UI-03 | `app/pages/index.vue` | 寬 375:量出「我想學」比另外三顆都寬、有「本週更新於」、3 張卡片、免責連結指向 `/disclaimer`(`tests/e2e/home.spec.ts:11-36`) |
| AC-2 | 不適用 | ✅ 達成 | ACT-01 | `app/pages/[type]/index.vue`、`app/components/listing/ListingFilters.vue`、`shared/rules/filter.ts` | 測試核對結果正好是那三張卡片,網址是 `/course?cat=nail,lash&county=taichung`(`tests/e2e/list.spec.ts:26-37`) |
| AC-3 | 不適用 | ✅ 達成 | UI-12、ACT-02 | 同上、`nuxt.config.ts` | 用全新的瀏覽器環境(等同無痕視窗)直接開網址,結果和選取狀態都一樣(`tests/e2e/list.spec.ts:39-52`) |
| AC-4 | 不適用 | ✅ 達成 | ACT-03 | `app/components/layout/AppHeader.vue` | 點頁首「徵模特」後,網址和美甲、美睫、臺中市都還選著(`tests/e2e/list.spec.ts:54-68`) |
| AC-5 | 不適用 | ✅ 達成 | ACT-04 | `ListingFilters.vue`、`shared/rules/filter.ts` | 範例資料裡只有 SAMPLE04 是時租(`server/sample/sheet.json:83`),測試結果只剩它 |
| AC-6 | 不適用 | ✅ 達成 | ACT-05、ACT-12 | `shared/rules/filter.ts` | 範例資料含「證照」的正好是 LIST007、021、035,測試結果也是這三張。比對類型、地區的部分由單元測試 UNIT-09 補上 |
| AC-7 | 不適用 | ✅ 達成 | ACT-06 | `app/pages/[type]/index.vue` | 先出現沒結果的文字,按清除篩選後網址回到 `/seeking`,也出現卡片 |
| AC-9 | 不適用 | ✅ 達成 | ACT-07 | `app/pages/[type]/index.vue` | 範例資料「我想學」50 則,卡片數 20 → 40 → 50 |
| AC-10 | 不適用 | ⚠️ 待確認 | ACT-08 | `app/pages/[type]/index.vue` | 驗收條件要的是從詳情頁返回;詳情頁還沒做,測試點進去的是不存在的 `/p/` 頁(`tests/e2e/list.spec.ts:118-133`)。真的詳情頁做好後,返回的位置可能不一樣。plan 寫了使用者決定 T-004 再跑一次,這張單還不能算 ✅ |
| AC-11 | 不適用 | ✅ 達成 | UI-04 | `shared/rules/listing-card.ts`、`app/components/listing/ListingCard.vue` | LIST004 顯示「地區未提」;LIST001 有「新」;19 天前收錄的 LIST020 沒有「新」 |
| AC-12 | 不適用 | ✅ 達成 | ERR-01 | `shared/rules/filter.ts` | 網址帶 `cat=<script>,nail&county=mars&sub=hourly&new=yes` 打開:只套用美甲,縣市回到全部,沒有跳出任何對話框 |
| AC-13 | 不適用 | ✅ 達成 | ERR-03、ERR-06、ERR-07 | `app/components/common/PopjioSad.vue`、列表頁、首頁、`AppFooter.vue` | `err03-course.png`、`err03-home.png` 兩張都有掉眼淚 logo、「資料暫時讀不到」和「重新整理」,頁尾沒有「網站最後更新」 |
| AC-14 | 不適用 | ✅ 達成 | UI-09 | `nuxt.config.ts`(預先產生的頁面) | 關掉 JavaScript:首頁有 3 張卡片,`/course` 有 20 張,第一張內容正確 |
| AC-15 | 不適用 | ⚠️ 待確認 | UI-10、MAN-01 | `app/assets/css/base.css`、`ListingFilters.vue`、`app/pages/[type]/index.vue` | 卡片排法對得上:手機 1 欄、平板 2 欄、電腦 3 欄。但 `compare-course-768.png` 設計圖平板版的搜尋框和縣市下拉在同一排;做出來的是搜尋框、縣市、「只看本週新增」各占一排。plan 寫「排法一致」,這點對不上。UI-10 的自動測試只量欄數和字級,沒有比篩選列 |
| AC-16 | 不適用 | ⚠️ 待確認 | UI-08、MAN-02(沒勾) | `app/components/layout/AppFooter.vue`、`shared/rules/date.ts` | UI-08 只證明頁尾時間等於打包時間換算成台灣時間。驗收條件要的是「按更新網站、部署完以後時間會變」,這要靠 MAN-02,還沒勾(標了測不到,要合進測試站後才能驗) |

多做的:沒有(大改動不逐段查)
超出範圍(plan 沒列的檔):沒有。`.obsidian/` 裡的設定檔和 `zz-shot.mjs` 是 plan 標了「不進這張」的本機檔,不算超出範圍
寫死(只有小改動):不適用(大改動)
影響範圍少列:大改動不在這裡查
兩段判定不一樣(只有小改動):不適用

第 2 次把關(2026-12-13,篩選列照設計圖改後重做;把關版本 tree:bd3fbe9675b512f2c1a2d1dccf05d8622f562b45)

| 驗收條件 | 第一段(只看單和改動) | 結果 | 對應測試 | 改在哪 | 說明 |
|---|---|---|---|---|---|
| AC-1 | 不適用 | ✅ 達成 | UI-01、UI-02、UI-03 | `app/pages/index.vue`、`app/components/home/EntryGrid.vue`、`LatestList.vue` | 測試在寬 375 下量出「我想學」比另外三顆寬,也確認有更新日、3 張卡片、免責連結指向 `/disclaimer` |
| AC-2 | 不適用 | ✅ 達成 | ACT-01 | `app/pages/[type]/index.vue`、`ListingFilters.vue`、`shared/rules/filter.ts` | 篩完正好剩那三張,網址是 `cat=nail,lash&county=taichung` |
| AC-3 | 不適用 | ✅ 達成 | UI-12、ACT-02 | 同上、`nuxt.config.ts` | 用全新的瀏覽器環境直接開網址,結果和選取狀態都一樣;`/course` 直接回 200,不會被轉址 |
| AC-4 | 不適用 | ✅ 達成 | ACT-03 | `app/components/layout/AppHeader.vue` | 點頁首「徵模特」後,美甲、美睫、臺中市都還選著 |
| AC-5 | 不適用 | ✅ 達成 | ACT-04 | `ListingFilters.vue`、`shared/rules/filter.ts` | 選「時租」後只剩 SAMPLE04,其他入口頁沒有細項那一排 |
| AC-6 | 不適用 | ✅ 達成 | ACT-05、ACT-12 | `shared/rules/filter.ts` | 畫面測試證明比對了開頭一小段;比對類型、地區靠單元測試 UNIT-09(重跑通過) |
| AC-7 | 不適用 | ✅ 達成 | ACT-06 | `app/pages/[type]/index.vue` | 先出現沒結果的文字,按清除篩選後網址回到 `/seeking`,也出現卡片 |
| AC-9 | 不適用 | ✅ 達成 | ACT-07 | `app/composables/useInfiniteList.ts`、列表頁 | 卡片數 20 → 40 → 50 |
| AC-10 | 不適用 | ⚠️ 待確認 | ACT-08 | `app/pages/[type]/index.vue` | 驗收條件要的是「從詳情頁返回」,但詳情頁還沒做,測試點進去的是不存在的 `/p/` 頁(`tests/e2e/list.spec.ts:126-131`)。使用者已決定 T-004 做完再測一次,所以這張單還不能算達成 |
| AC-11 | 不適用 | ✅ 達成 | UI-04 | `shared/rules/listing-card.ts`、`ListingCard.vue` | LIST004 顯示「地區未提」;LIST001 有「新」;19 天前收錄的 LIST020 沒有「新」 |
| AC-12 | 不適用 | ✅ 達成 | ERR-01 | `shared/rules/filter.ts` | 網址亂填時只套用美甲,縣市回到全部,也沒有跳出任何對話框 |
| AC-13 | 不適用 | ✅ 達成 | ERR-03、ERR-06、ERR-07 | `PopjioSad.vue`、`ListingsState.vue`、`AppFooter.vue` | `err03-course.png`、`err03-home.png` 都有掉眼淚 logo、「資料暫時讀不到」和「重新整理」;換入口、回首頁時下載失敗由自動測試覆蓋 |
| AC-14 | 不適用 | ✅ 達成 | UI-09 | `nuxt.config.ts` | 關掉 JavaScript:首頁有 3 張卡片,`/course` 有 20 張 |
| AC-15 | 不適用 | ⚠️ 待確認 | UI-10、MAN-01 | `app/components/listing/ListingFilters.vue:149-170`、`base.css` | 搜尋框和縣市已改成平板、電腦同一排,自動測試有量(`tests/e2e/home.spec.ts:93-101`)。還差兩點:(1) MAN-01 引用的 `compare-course-768.png` 是修改前的畫面,要用現在的版本重拍。(2) 平板設計圖是先篩選列、再「我想學 共 N 則」那一行;做出來的是標題在篩選列上面,「共 50 則」另外一行,要請使用者確認。電腦版設計圖是左篩選右多欄,單上寫不做,所以不算不符 |
| AC-16 | 不適用 | ⚠️ 待確認 | UI-08、MAN-02(沒勾) | `AppFooter.vue`、`shared/rules/date.ts` | UI-08 只證明頁尾時間等於打包時間換成台灣時間。驗收條件要的是「按更新網站、部署完以後時間會變」,這要靠 MAN-02;它標了測不到,要合進 dev 部署後才能驗 |

多做的:沒有逐段查(大改動不在這裡查)。
超出範圍(plan 沒列的檔):沒有。`.obsidian/` 和 `zz-shot.mjs` 是 plan 標了「不進這張」的本機檔,不算超出。
寫死(只有小改動):不適用(大改動)。
影響範圍少列:大改動不在這裡查。
兩段判定不一樣(只有小改動):不適用。
- 處理:標題列照設計圖改後,版本變成 tree:ed3d3054…,所以重做第 3 次把關。

第 3 次把關(2026-12-13,標題列照設計圖改後重做;把關版本 tree:ed3d3054156d2f6dde7e9fe187dc8b114568cadc)

| 驗收條件 | 第一段(只看單和改動) | 結果 | 對應測試 | 改在哪 | 說明 |
|---|---|---|---|---|---|
| AC-1 | 不適用 | ✅ 達成 | UI-01、UI-02、UI-03 | `app/pages/index.vue`、`app/components/home/` | 測試在寬 375 下量出「我想學」比另外三顆寬,也確認有本週更新日、3 張新收錄、免責連結指向 `/disclaimer` |
| AC-2 | 不適用 | ✅ 達成 | ACT-01 | `app/pages/[type]/index.vue`、`app/components/listing/ListingFilters.vue`、`shared/rules/filter.ts` | 篩完正好剩那三張,網址是 `cat=nail,lash&county=taichung` |
| AC-3 | 不適用 | ✅ 達成 | UI-12、ACT-02 | 同上、`nuxt.config.ts` | 用全新的瀏覽器環境直接開網址,結果和選取狀態都一樣;`/course` 直接回 200,不會被轉址 |
| AC-4 | 不適用 | ✅ 達成 | ACT-03 | `app/components/layout/AppHeader.vue` | 點頁首「徵模特」後,美甲、美睫、臺中市都還選著 |
| AC-5 | 不適用 | ✅ 達成 | ACT-04 | `ListingFilters.vue`、`shared/rules/filter.ts` | 選「時租」後只剩時租那一則(SAMPLE04) |
| AC-6 | 不適用 | ✅ 達成 | ACT-05、ACT-12 | `shared/rules/filter.ts` | 畫面測試證明有比對開頭一小段;類型、地區的比對靠單元測試 UNIT-09(這次重跑有過) |
| AC-7 | 不適用 | ✅ 達成 | ACT-06 | `app/pages/[type]/index.vue` | 先出現沒結果畫面,按清除篩選後網址回到 `/seeking`,也出現卡片 |
| AC-9 | 不適用 | ✅ 達成 | ACT-07 | `app/composables/useInfiniteList.ts`、列表頁 | 卡片數 20 → 40 → 50 |
| AC-10 | 不適用 | ⚠️ 待確認 | ACT-08 | `app/pages/[type]/index.vue` | 驗收條件要的是「從詳情頁返回」,但詳情頁還沒做,測試點進去的是不存在的 `/p/` 頁(`tests/e2e/list.spec.ts:118-133`)。使用者已決定 T-004 做完再測一次,所以這張單還不能算達成 |
| AC-11 | 不適用 | ✅ 達成 | UI-04 | `shared/rules/listing-card.ts`、`ListingCard.vue` | LIST004 顯示「地區未提」;LIST001 有「新」;19 天前收錄的 LIST020 沒有「新」 |
| AC-12 | 不適用 | ✅ 達成 | ERR-01 | `shared/rules/filter.ts` | 網址亂填時只套用合法的美甲,縣市回到全部,也沒有跳出任何對話框 |
| AC-13 | 不適用 | ✅ 達成 | ERR-03、ERR-06、ERR-07 | `PopjioSad.vue`、`ListingsState.vue`、`AppFooter.vue` | `err03-course.png`、`err03-home.png` 都有掉眼淚 logo、「資料暫時讀不到」和「重新整理」,頁尾沒有網站最後更新 |
| AC-14 | 不適用 | ✅ 達成 | UI-09 | `nuxt.config.ts` | 關掉 JavaScript:首頁有 3 張卡片,`/course` 有 20 張 |
| AC-15 | 不適用 | ⚠️ 待確認 | UI-10、MAN-01 | `app/pages/[type]/index.vue:61-67`、`ListingFilters.vue`、`base.css` | 程式和自動測試已經改好:標題在篩選列下面,「共 N 則」跟標題同一行(`tests/e2e/home.spec.ts:102-107`),打包好的 `course.html` 順序也對。但 MAN-01 當佐證的 `compare-course-*.png` 比列表頁最後一次修改還早,畫面還是舊版;要用目前的打包版重拍,再更新 MAN-01 的佐證 |
| AC-16 | 不適用 | ⚠️ 待確認 | UI-08、MAN-02(沒勾) | `AppFooter.vue`、`shared/rules/date.ts` | UI-08 只證明頁尾時間等於打包時間換成台灣時間。驗收條件要的是「按更新網站、部署完以後時間會變」,這要靠 MAN-02;它標了測不到,要合進 dev 部署後才能驗 |

多做的:大改動不逐段查。
超出範圍(plan 沒列的檔):沒有。`.obsidian/` 裡的設定檔和 `zz-shot.mjs` 是 plan 標了「不進這張」的本機檔,不算超出。
寫死(只有小改動):不適用(大改動)。
影響範圍少列:大改動不在這裡查。
兩段判定不一樣(只有小改動):不適用。
- 處理:`compare-course-*.png`、`compare-home-*.png` 已用 tree:ed3d3054… 的打包版(真資料)重拍,標題在篩選列下面、「共 209 則」同一行,跟設計圖一致;AC-15 剩這點已處理,仍標 ⚠️ 留給使用者確認。

第 5 次把關(2026-12-13,入口改名、下拉外觀、滑過效果、UI/UX 第二輪調整後;前一次第 4 次指出的 plan 文字已更新;把關版本 tree:83bcbeec9ce106498c248570d8646231af28fbbb)

| 驗收條件 | 第一段(只看單和改動) | 結果 | 對應測試 | 改在哪 | 說明 |
|---|---|---|---|---|---|
| AC-1 | 不適用 | ✅ 達成 | UI-01、UI-02、UI-03 | `app/pages/index.vue`、`app/components/home/EntryGrid.vue`、`LatestList.vue`、`app/components/common/EntryIcon.vue` | 寬 375 下測試量出「找老師」比另外三顆寬,每顆泡泡有 1 個圖示,本週新收錄 4 張依四種入口排,有更新日,免責連結指向 `/disclaimer`(`tests/e2e/home.spec.ts:11-60`)。真資料截圖 `compare-home-375.png` 也看得到四種各一則 |
| AC-2 | 不適用 | ✅ 達成 | ACT-01 | `app/pages/[type]/index.vue`、`ListingFilters.vue`、`shared/rules/filter.ts` | 篩完正好剩那三張,網址是 `cat=nail,lash&county=taichung` |
| AC-3 | 不適用 | ✅ 達成 | UI-12、ACT-02 | 同上、`nuxt.config.ts` | 用全新的瀏覽器環境直接開網址,結果一樣;`/course` 直接回 200,不轉址 |
| AC-4 | 不適用 | ✅ 達成 | ACT-03 | `app/components/layout/AppHeader.vue` | 點頁首「徵模特」後,美甲、美睫、臺中市都還選著 |
| AC-5 | 不適用 | ✅ 達成 | ACT-04 | `ListingFilters.vue`、`shared/rules/filter.ts` | 選「時租」後只剩 SAMPLE04 |
| AC-6 | 不適用 | ✅ 達成 | ACT-05、ACT-12 | `shared/rules/filter.ts` | 畫面測試比對到開頭一小段;類型、地區的比對靠單元測試 UNIT-09,這次重跑有過 |
| AC-7 | 不適用 | ✅ 達成 | ACT-06 | `app/pages/[type]/index.vue` | 先出現沒結果畫面,按清除篩選後網址回到 `/seeking`、出現卡片 |
| AC-9 | 不適用 | ✅ 達成 | ACT-07 | `app/composables/useInfiniteList.ts`、列表頁 | 卡片數 20 → 40 → 50 |
| AC-10 | 不適用 | ⚠️ 待確認 | ACT-08 | `app/pages/[type]/index.vue` | 驗收條件要的是「從詳情頁返回」。詳情頁還沒做,測試點進去的是不存在的 `/p/` 頁(`tests/e2e/list.spec.ts:118-133`)。使用者已決定 T-004 再測一次,所以這張單還不能算達成 |
| AC-11 | 不適用 | ✅ 達成 | UI-04 | `shared/rules/listing-card.ts`、`ListingCard.vue` | LIST004 顯示「地區未提」;LIST001 有「新」;19 天前收錄的 LIST020 沒有「新」 |
| AC-12 | 不適用 | ✅ 達成 | ERR-01 | `shared/rules/filter.ts` | 網址亂填時只套用美甲,縣市回到全部,沒有跳出對話框 |
| AC-13 | 不適用 | ✅ 達成 | ERR-03、ERR-06、ERR-07 | `PopjioSad.vue`、`ListingsState.vue`、`AppFooter.vue` | `err03-course.png`、`err03-home.png` 都有掉眼淚 logo、「資料暫時讀不到」和「重新整理」;換入口、回首頁時下載失敗,由自動測試驗 |
| AC-14 | 不適用 | ✅ 達成 | UI-09 | `nuxt.config.ts` | 關掉 JavaScript:首頁 4 張卡片、`/course` 20 張 |
| AC-15 | 不適用 | ✅ 達成 | UI-10、MAN-01 | `ListingFilters.vue`、`app/pages/[type]/index.vue`、`base.css` | `compare-*.png` 晚於最後一次程式修改,是目前版本。平板列表照設計圖:搜尋框和縣市同一排,標題在篩選列下面,「共 209 則」跟標題同一行。首頁電腦版 4 張一排、設計圖是 3 張,這跟需求 1 改成四種各一則一致,也是使用者決定的。自動測試有量欄數、篩選列和標題位置(`tests/e2e/home.spec.ts:86-139`)。小問題:MAN-01 佐證寫的版本還是 tree:ed3d3054,只是文字沒更新,不影響判定 |
| AC-16 | 不適用 | ⚠️ 待確認 | UI-08、MAN-02(沒勾) | `AppFooter.vue`、`shared/rules/date.ts` | UI-08 只證明頁尾時間等於打包時間換成台灣時間。驗收條件要的是「按更新網站、部署完以後時間會變」,要靠 MAN-02。它標了測不到,要合進 dev 部署後才能驗 |
| AC-17 | 不適用 | ✅ 達成 | UI-14 | `shared/constants/listing.ts:10-13`、`AppHeader.vue`、`EntryGrid.vue`、`app/pages/[type]/index.vue:91` | 頁首(`tests/e2e/shell.spec.ts:13-26`)和泡泡(`home.spec.ts:17-25`)有自動測試,試算表名稱對照有單元測試(`tests/unit/listing.test.ts:16`)。範例資料「類型」填「我想學」的刊登出現在 `/course`。列表標題直接讀打包好的四頁 HTML,分別是找老師、徵模特、找學生、找空間 |
| AC-18 | 不適用 | ✅ 達成 | UI-13、UI-10 | `app/assets/css/base.css`、`ListingCard.vue`、`ListingFilters.vue` | 滑過卡片上浮 2px、變白,滑過美甲標籤變白(`tests/e2e/list.spec.ts:313-331`)。縣市下拉站內箭頭、右邊至少 40px 留白,由 UI-10 驗(`home.spec.ts:119-130`) |
| AC-19 | 不適用 | ✅ 達成 | UI-15 | `app/components/listing/ConditionBar.vue`、`app/composables/useScrolledPast.ts` | 篩選區捲出畫面後出現目前條件列,含找老師、美睫、臺中市;按「改條件」後搜尋框回到畫面內、條件列消失(`list.spec.ts:333-348`) |
| AC-20 | 不適用 | ✅ 達成 | UI-16、UI-17 | `EntryGrid.vue`、`ListingCard.vue` | 滑過找老師泡泡放大 1.06 倍、變亮 1.06 倍,變亮是漸變(`home.spec.ts:174-190`)。卡片取得焦點時,焦點框畫在有圓角的卡片外層,實線 3px(`list.spec.ts:350-364`) |

多做的:大改動不逐段查。
超出範圍(plan 沒列的檔):沒有。`.obsidian/` 裡的設定檔和 `zz-shot.mjs` 是 plan 標了「不進這張」的本機檔,不算超出。
寫死(只有小改動):不適用(大改動)。
影響範圍少列:大改動不在這裡查。
兩段判定不一樣(只有小改動):不適用。
- 處理:MAN-01 佐證版本文字已改成 tree:83bcbeec…。第 4 次把關(UI/UX 第二輪調整後,版本 tree:d02310ed…)判 AC-1、AC-15、AC-20 待確認,原因是 plan 的 UI-01/02/09/11、UNIT-12/15、ACT-11 文字與並排截圖停在上一輪、AC-20 缺顏色漸變的檢查;已補 UI-16 斷言、更新文字、重拍截圖後做本次第 5 次把關。

第 6 次把關(2026-12-13,頁首筆數、學生標籤、已選標籤 K、卡片類別排序、波點背景後;把關版本 tree:c82fe25f…)判 AC-1～9、11～14、17～20 ✅,AC-10、AC-16 照舊待確認;AC-15、AC-22 待確認原因是並排截圖停在上一輪、波點沒有用目前程式拍的截圖;AC-21 待確認原因是「學徒」沒有佐證。
- 處理:`tests/unit/rules/labels.test.ts` 補 `subtypeLabel('apprentice')` 為「學徒」;`compare-*.png` 用 tree:8dcdba8f… 真資料版重拍,放大確認波點與更新日小標籤都在;做第 7 次把關。

第 7 次把關(2026-12-13,補學徒佐證與重拍截圖後;把關版本 tree:8dcdba8fbdf3d854c9201dd7fb610ca3af269ad0)

| 驗收條件 | 第一段(只看單和改動) | 結果 | 對應測試 | 改在哪 | 說明 |
|---|---|---|---|---|---|
| AC-1 | 不適用 | ✅ 達成 | UI-01、UI-02、UI-03 | `app/pages/index.vue`、`EntryGrid.vue`、`LatestList.vue`、`EntryIcon.vue` | 找老師最大、泡泡有圖示、本週新收錄四種各一則、有更新日與免責連結;真資料截圖 `compare-home-375.png` 看得到四種各一張與「本週更新於 12/11(五)・每週一更新」 |
| AC-2 | 不適用 | ✅ 達成 | ACT-01 | `app/pages/[type]/index.vue`、`ListingFilters.vue`、`shared/rules/filter.ts` | 篩完正好剩三張,網址是 `cat=nail,lash&county=taichung` |
| AC-3 | 不適用 | ✅ 達成 | UI-12、ACT-02 | 同上、`nuxt.config.ts` | 全新瀏覽器環境直接開網址結果一樣;`/course` 直接回 200 |
| AC-4 | 不適用 | ✅ 達成 | ACT-03 | `AppHeader.vue` | 點頁首徵模特後,美甲、美睫、臺中市都還選著 |
| AC-5 | 不適用 | ✅ 達成 | ACT-04 | `ListingFilters.vue`、`filter.ts` | 選時租後只剩 SAMPLE04 |
| AC-6 | 不適用 | ✅ 達成 | ACT-05、ACT-12 | `filter.ts` | 畫面測試比對開頭一小段;類型、地區由 UNIT-09 補,重跑有過 |
| AC-7 | 不適用 | ✅ 達成 | ACT-06 | `app/pages/[type]/index.vue` | 先出現沒結果畫面,清除篩選後回到 `/seeking` 並出現卡片 |
| AC-9 | 不適用 | ✅ 達成 | ACT-07 | `useInfiniteList.ts`、列表頁 | 卡片數 20 → 40 → 50 |
| AC-10 | 不適用 | ⚠️ 待確認 | ACT-08 | `app/pages/[type]/index.vue` | 詳情頁還沒做,測試點進去的是不存在的 `/p/` 頁;使用者已決定 T-004 做完再測 |
| AC-11 | 不適用 | ✅ 達成 | UI-04 | `listing-card.ts`、`ListingCard.vue` | LIST004 顯示「地區未提」;LIST001 有「新」;LIST020 沒有「新」 |
| AC-12 | 不適用 | ✅ 達成 | ERR-01 | `filter.ts` | 網址亂填只套用合法的美甲,縣市回到全部,沒有對話框 |
| AC-13 | 不適用 | ✅ 達成 | ERR-03、ERR-06、ERR-07 | `PopjioSad.vue`、`ListingsState.vue`、`AppFooter.vue` | `err03-*.png` 有掉眼淚 logo、資料暫時讀不到、重新整理;換入口、回首頁下載失敗由自動測試驗 |
| AC-14 | 不適用 | ✅ 達成 | UI-09 | `nuxt.config.ts` | 關掉 JavaScript:首頁 4 張、`/course` 20 張 |
| AC-15 | 不適用 | ✅ 達成 | UI-10、MAN-01 | `ListingFilters.vue`、`app/pages/[type]/index.vue`、`base.css` | `compare-*.png` 晚於最後一次程式修改,是目前版本;平板列表照設計圖;手機頁首找空間筆數需橫向滑,plan 記為使用者已知 |
| AC-16 | 不適用 | ⚠️ 待確認 | UI-08、MAN-02(沒勾) | `AppFooter.vue`、`date.ts` | 按更新網站後時間會變要靠 MAN-02,要合進 dev 部署後才能驗 |
| AC-17 | 不適用 | ✅ 達成 | UI-14 | `shared/constants/listing.ts`、`AppHeader.vue`、`EntryGrid.vue`、列表頁 | 頁首、泡泡、列表標題都是新名稱;範例資料填「我想學」的刊登出現在 `/course` |
| AC-18 | 不適用 | ✅ 達成 | UI-13、UI-10 | `base.css`、`ListingCard.vue`、`ListingFilters.vue` | 卡片上浮變白、標籤變白;縣市下拉站內箭頭、右邊留白至少 40px |
| AC-19 | 不適用 | ✅ 達成 | UI-15 | `ConditionBar.vue`、`useScrolledPast.ts` | 篩選區捲出後出現條件列;按改條件回到搜尋框、條件列消失 |
| AC-20 | 不適用 | ✅ 達成 | UI-16、UI-17 | `EntryGrid.vue`、`ListingCard.vue` | 泡泡滑過放大 1.06 倍並漸漸變亮;卡片焦點框是圓角外層 3px 實線 |
| AC-21 | 不適用 | ✅ 達成 | UI-19、UI-20 | `AppHeader.vue:17-43`、`shared/constants/listing.ts:27`、`listing-card.ts:39` | 頁首筆數等於資料檔各類型筆數,真資料頁首顯示 209、107、23、134;SAMPLE03 顯示學生;學徒由單元測試 `subtypeLabel('apprentice')` 驗,卡片標籤用同一個函式 |
| AC-22 | 不適用 | ✅ 達成 | UI-21、UI-22 | `listing-card.ts:21-59`、`ListingCard.vue:12,23`、`app/pages/[type]/index.vue:117`、`app/pages/index.vue:69-75` | `/course?cat=makeup` 每張第一個類別標籤是彩妝新秘,LIST007 顯示「彩妝新秘、美容護膚」;大圖示由 UNIT-21 驗、卡片直接用;波點由 UI-22 驗,`pill-check.png` 看得到 |

多做的:大改動不逐段查。
超出範圍(plan 沒列的檔):沒有。`.obsidian/`、`app/composables/useHeroFx.ts`、`zz-shot.mjs` 是 plan 標了「不進這張」的檔。
寫死(只有小改動):不適用(大改動)。
影響範圍少列:大改動不在這裡查。
兩段判定不一樣(只有小改動):不適用。

## 審查結果

- plan 審查:修正後可做;🔴 四項全部照改,🟡 ⚪ 照改,資料改成每頁只帶自己需要的(使用者決定);小核對通過
- 改動審查(2026-12-13):需求盲審 🔴 一項(首頁讀不到資料少重新整理按鈕),慣例審、架構審只有 🟡;使用者決定 🔴 🟡 全部照改,四題選建議(詳情返回 T-004 再驗、顏色留常數檔去重、`/p/編號` 等 T-004 補函式、滑到底載入抽成共用功能)
- 完整紀錄:`plan/T-003-review.md`

## 階段紀錄

- S1 開工:從 `dev` 切 `feat/T-003-home-list`;單的大小未定,先暫定大、檔位陪跑;`.obsidian/` 帶著切、不進這張;T-002 plan 已合併,改 `done` 帶進這條分支。
- S2 釐清:大改動、陪跑;費用這張不做(已補進單的「不做」);「本週」= 含今天往回 7 天(已補進單的規格);資料載入原選每頁帶整份資料,S3 改成每頁只帶自己需要的(見「作法選擇」);頁首選單實作時給兩版截圖選。
- S3 plan:15 步(常數 → 規則 → 組合函式 → 元件 → 首頁 → 列表頁 → 頁首頁尾);測試分介面、狀態、行為、異常、單元、手動;plan 審查有 🔴,已照改並小核對,使用者確認 plan(2026-12-12)。
- S4 實作:第 1～8、12、14 步由 sonnet 實作,第 9～11、13 步由主對話實作;停下來問 0 次,自己決定 9 次(記 7 條,超過 5 次:plan 對卡片細節、列表頁換頁時序寫得不夠細),升級 0 次;頁首選單給兩版截圖,使用者選「⋯ 在收藏按鈕右邊」(2026-12-13)。
- S5～S7:改動審查 🔴 一項已修;完整驗證後經 UI/UX 審視三輪調整(入口改名、篩選與卡片、頁首筆數、波點背景),驗收把關 7 次,最後 20 條達成、AC-10 與 AC-16 待 T-004 與部署後驗;PR #16(目標 dev)。CI 在較慢機器暴露 UI-06 時序問題(已修)與 ACT-08 依賴瀏覽器暫存(暫停到 T-004)。
- S8 回饋:寫回踩雷紀錄四條(試算表用 sheetLabel 對照、打包每頁讀一次試算表、autoSubfolderIndex 不能拿掉、全站共用樣式影響範圍);任務紀錄與三份審查紀錄、兩條大方向 lesson 已記。

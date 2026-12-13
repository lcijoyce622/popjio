---
ticket: T-005
status: done
size: 大
mode: 陪跑
branch: feat/T-005-favorite-share
verified: tree:3baef81c9302bef3afd3fd12e51cef3f28dce6a9
updated: 2026-12-13
---

# T-005 plan:收藏與分享

對應的單:T-005(單放在個人資料夾,跑 `python3 ~/code/ai-config/hooks/scripts/card_location.py` 找)。需求、驗收條件、規格檢查都在單上,這裡只寫工程的部分。實作清單:`.git/task/T-005/brief.md`。

## 契約(工程面)

- 完成條件:單上的驗收條件全部通過,加上 `npm run check`、`npm run test:unit`、`npm run test:e2e` 全過;打包出的 `favorites.html` 不含任何刊登資料(收藏頁的資料在瀏覽器端才讀)。
- 不做(工程面):不做多個分頁之間的收藏即時同步(另一個分頁重新整理後才看到);不改試算表欄位與 `listings.json` 的格式;不改卡片既有欄位的排版,只加愛心與「看過」;不做收藏排序與分組;頁首「我的收藏」按鈕不隨有沒有收藏換樣式;不改 `useListings`、`useListing` 的讀取方式。
- 分流:大(新頁面 `/favorites`、改共用卡片 `ListingCard`(首頁、列表、收藏頁共用)、新增瀏覽器儲存的資料結構、新增全站提示條)。
- 工程決定:
  - 收藏與看過各存一份 `id` 清單在 `localStorage`(JSON 字串陣列),鍵名放 `shared/constants/storage.ts`;讀到壞掉的內容當成空清單。收藏新的排最前面。
  - 收藏不設上限(使用者決定,2026-12-13);看過最多記 `SEEN_LIMIT = 500` 則,超過丟掉最舊的。
  - 頁面先以「沒收藏、沒看過」畫出來,畫面掛上後才讀儲存並補上實心愛心和「看過」(預先產生的頁面不知道使用者收藏了什麼)。
  - 收藏頁在瀏覽器端讀整份 `/data/listings.json`(`useAsyncData` 設 `server: false`),找不到的 `id` 自動從收藏移除,頁面提示「有 N 則收藏已經下架,已幫你從收藏移除」;資料讀不到時不移除(單需求 3、AC-3 改版,使用者決定,2026-12-13)。
  - 系統分享只在「瀏覽器有 `navigator.share`、而且是觸控螢幕(`pointer: coarse`)」時用,其他一律複製連結。
  - 分享的網址:詳情頁、列表頁都是 `window.location.href`(列表的篩選條件已經在網址上)。
  - 複製成功的提示文字照單用「已複製」。
  - 提示一律用底部提示條(使用者決定,2026-12-13),顯示 `TOAST_MS = 2000` 毫秒後消失;同時只顯示一則,新的蓋掉舊的並重新計時。

## 上游對照

- 技術設計「工作拆分」T-005:收藏 → 作法 1～9、12;灰色失效列(改成自動移除並提示)→ 作法 4、10、12;分享連結 → 作法 5、8、11、13、14。技術設計第 61 行的模組 `app/composables/useFavorites.ts`、`app/pages/favorites.vue` 照用;第 271 行「鍵名集中在常數檔」照做;第 305 行「收藏的 `id` 已不在 → 灰色這則已下架」照做。
- 要先試做:這張單沒有負責的試做項目。
- 架構:清單的加入、移除、上限、分享方式判斷是純函式,放 `shared/rules/`;讀寫 `localStorage`、剪貼簿、系統分享放 `app/composables/`;常數放 `shared/constants/`;提示條元件放 `app/components/common/`,愛心放 `app/components/listing/`。
- 畫面:`design/mockups/v1-visual.html` 我的收藏(第 472-480 行)、卡片愛心(第 598 行)、列表「分享這個結果」(第 416 行)、按下彈一下 `btn-pop`(第 295-297 行);`v1-desktop.html` 我的收藏(第 362-368 行);`design/mockups/圓潤圖示-愛心與分享.jpg`。詳情頁的分享、收藏放卡片右上角(T-004 使用者決定,2026-12-13,跟設計稿放頂列不同)。沿用 `.iconbtn`、`.linkbtn`、`.btn.primary`、`.notice`、`.badge`,token `--pri`、`--ink`、`--sub`、`--card`、`--r-card`、`--r-box`、`--sh-card`、`--sh-float`。不新增 token。

## 作法

1. `shared/constants/storage.ts`｜`STORAGE_KEYS`｜加 `favorites: 'popjio:favorites'`、`seen: 'popjio:seen'`｜沿用 `shared/constants/storage.ts:1`｜UNIT-01
2. `shared/constants/layout.ts`｜新常數｜加 `TOAST_MS = 2000`、`SEEN_LIMIT = 500`(註明依據:單「已看過」沒寫上限,工程決定)｜沿用 `shared/constants/layout.ts:4` 的寫法｜ACT-05、UNIT-01
3. `shared/rules/id-list.ts`(新)｜`parseIdList(raw)`、`toggleId(list, id)`、`addRecent(list, id, limit)`、`removeIds(list, ids)`｜純函式,回新陣列不改原陣列｜新寫,放 `shared/rules/`｜UNIT-01
4. `shared/rules/favorites.ts`(新)｜`splitFavorites(ids, items)`、`toFavoritesStatus(input)`｜照收藏順序回 `{ listings: Listing[]; goneIds: string[] }`;狀態 `'loading' | 'ready' | 'empty' | 'error'`｜沿用 `shared/rules/listings-view.ts:21-29` 的狀態寫法｜UNIT-02、UNIT-04
5. `shared/rules/share.ts`(新)｜`shareMethod({ canShare, coarse })`｜回 `'system' | 'copy'`｜新寫,放 `shared/rules/`｜UNIT-03
6. `app/composables/useStoredIds.ts`(新)｜`useStoredIds(key)`｜共用的 `id` 清單儲存:`useState` 存 `{ status: 'unknown' | 'ready' | 'unavailable', ids }`;`load()` 只在 `unknown` 時讀;`save(next)` 寫入失敗回 `false` 並改 `unavailable`｜沿用 `app/composables/useLeaveConfirm.ts:6-21` 的 try/catch 寫法｜ERR-01、ERR-02、ERR-03
7. `app/composables/useFavorites.ts`、`useSeen.ts`(新)｜`useFavorites()`、`useSeen()`｜收藏:`isFavorite`、`toggle`(失敗時提示「這個瀏覽器不能儲存收藏」)、`remove`;看過:`isSeen`、`markSeen`(失敗不提示)｜包 `useStoredIds`｜STATE-01～08、ERR-01、ERR-07
8. `app/composables/useToast.ts`、`useShare.ts`(新)｜`useToast()`、`useShare()`｜提示條狀態與計時;分享:系統分享或複製,進行中不重複觸發｜新寫,放 `app/composables/`｜ACT-01～05、ERR-05
9. 【難】`app/components/listing/FavoriteButton.vue`(新)、`ListingCard.vue`｜愛心按鈕;卡片加愛心(放在 `NuxtLink` 外面,預設擺在標籤那一列最右邊,照設計規範)、「看過」標記與變淡;卡片焦點框改成只在卡片連結取得焦點時畫｜沿用 `design/mockups/v1-visual.html:295-297` 的 `btn-pop`｜UI-01、UI-06、UI-07、ACT-06、ACT-07、REG-02
10. `app/composables/useFavoriteListings.ts`(新)｜`useFavoriteListings()`｜`useAsyncData('listings:favorites', ..., { server: false })` 讀整份資料檔,接 `splitFavorites`、`toFavoritesStatus`;資料讀到後 `goneIds` 有值就 `useFavorites().removeMany(goneIds)` 並把則數加進 `removedCount`;資料沒讀到不比對｜沿用 `app/composables/useListings.ts:5-25`｜STATE-02、STATE-03、ERR-04
11. `app/components/common/Toast.vue`(新)、`app/layouts/default.vue`｜`CommonToast`｜畫面底部置中,`role="status"`,樣式白底、`--sh-float`、圓角 `--r-pill`;放在 `default.vue` 的 `.wrap` 後面｜新寫｜ACT-01、ACT-05
12. `app/pages/favorites.vue`(新)、`nuxt.config.ts`｜收藏頁｜標題「我的收藏」、說明、下架提示 `.notice.removed`(右邊「關閉提示」按鈕,可點範圍 44px)、卡片、沒有收藏、讀取中與讀不到;分批顯示;預先產生 `/favorites`｜沿用 `app/pages/[type]/index.vue:52`(`useInfiniteList`)、`CommonListingsState`;`.grid`、`.sentinel`、`.state` 與兩個斷點從 `app/pages/[type]/index.vue:163-197` 複製一份到收藏頁的 scoped style｜UI-02、STATE-02～05、STATE-08、REG-03、REG-04
13. `app/components/common/ShareButton.vue`(新)｜`CommonShareButton`｜`variant: 'icon' | 'text'`;按下呼叫 `useShare().share()`｜沿用 `.iconbtn`、`.linkbtn`｜ACT-01～04
14. `app/pages/p/[id].vue`、`app/pages/[type]/index.vue`｜詳情卡片右上角加分享與愛心(`<DetailFields class="fields" :text="text" />`,`.fields { padding-right: 84px }` 讓出按鈕位置)、資料 `ready` 時記看過;列表「共 N 則」那行加「分享這個結果」｜沿用 `app/pages/p/[id].vue:72-89`、`app/pages/[type]/index.vue:103-112`｜UI-03、UI-04、STATE-06、STATE-07
15. 文件｜`docs/tech-v1.md` 介面段與第 271 行(瀏覽器儲存加「看過的 `id`(最多 500 則)」)、`app/README.md`、`shared/README.md`、`tests/README.md`｜寫入實際的函式名稱、參數、回傳｜—｜—

## 範圍對照

- 需求 1(卡片與詳情收藏):作法 1、3、6、7、9、14;需求 2(收藏頁與說明):作法 10、12;需求 3(下架自動移除並提示):作法 3、4、7、10、12;需求 4(還沒有收藏):作法 12;需求 5(分享):作法 5、8、11、13、14;需求 6(看過):作法 2、3、7、9、14;AC-6(儲存停用):作法 6、7、11。
- 會不會改到需求以外的行為:會改到首頁「本週新收錄」的卡片(共用 `ListingCard`,一樣多出愛心與看過,屬於需求 1、6 的範圍);卡片焦點框的觸發條件從「卡片裡任何東西有焦點」改成「卡片連結有焦點」,否則按 Tab 到愛心時整張卡片也會畫框。

## 影響範圍

- 工具查到的:專案沒有影響範圍工具(`impact.tool: none`),以搜尋代替。`ListingCard` 被 `app/components/home/LatestList.vue`、`app/pages/[type]/index.vue` 使用;`STORAGE_KEYS` 被 `app/composables/useLeaveConfirm.ts` 使用;`app/layouts/default.vue` 包住每一頁。
- 人工補的:
  - 踩雷紀錄「改一個樣式影響全站」:這張不改 `base.css`,愛心、提示條的樣式寫在元件裡。
  - 踩雷紀錄「樣式整段沒生效」:改完量計算後的值(UI-01、UI-06 都量計算後的樣式)。
  - 踩雷紀錄「擋網路的測試偶爾失敗」:ERR-04 在打開第一個頁面前就擋 `/data/listings.json`。
  - 既有測試對同一個操作的斷言:`tests/e2e/list.spec.ts:366-380`(UI-17 卡片焦點框)要照樣通過;`tests/e2e/list.spec.ts:170-185`、`tests/e2e/detail.spec.ts:326-345` 用 Tab 找目標,卡片多一個按鈕只多按幾下,上限 20、40 次夠用;`tests/e2e/shell.spec.ts:22-24` 斷言頁首連到 `/favorites`,照舊。
  - 打包:`nuxt.config.ts` 的 `prerender.routes` 沒有 `/favorites` 時,頁首連結會打到 404 頁,所以要加。

## 作法選擇

- 選了:提示用全站共用的底部提示條(使用者決定,2026-12-13);收藏頁在瀏覽器端讀整份資料檔。
- 沒選:按鈕自己換字(詳情頁分享只有圖示,沒有字可以換,同一種提示要兩種寫法);收藏頁在打包時讀資料(打包時不知道使用者收藏什麼,只能把整份資料塞進頁面,每次打開收藏頁都多下載一份)。

## 階段紀錄

- S1 開工:從 `dev` 切 `feat/T-005-favorite-share`;單上大小是小,開工時照預設放手。
- S2 釐清:判大(新頁面、改共用卡片、新的儲存資料、新的全站提示),檔位改陪跑;收藏上限改成不設上限、收藏頁分批顯示(改單規格檢查「資料量」,使用者決定,2026-12-13);提示用底部提示條(使用者決定,2026-12-13)。
- S3 plan:作法 15 步(【難】1 步);測試分 UNIT、UI、STATE、ACT、ERR、REG、MAN 七類;plan 審查 🔴 5 項、🟡 5 項、⚪ 4 項全部照改(使用者決定,2026-12-13);卡片愛心預設照設計規範放標籤列最右邊,S4 截兩種圖給使用者比。
- S4 實作:`sonnet` 做作法 1～8、10～15,主對話做作法 9;停下來問 0 次、自己決定 1 次(REG-04 改用「點頁首連結 → 網址 `/favorites` → `page.request.get` 回 200 → h1」,站內換頁沒有頁面請求)、升級 0 次;UI-03 測試項目原本要兩顆按鈕都離右緣 24px 內,並排時不可能成立,主對話改成收藏貼右緣、分享緊鄰左邊;卡片愛心用 subgrid 對到標籤那一列。快速檢查:`npm run check` 過、單元 147 條、這張與受影響的 e2e 128 條全過。
- S6 改動審查:三份都沒有 🔴;照改 🟡 1 項、⚪ 1 項,⚪ 1 項查證為誤判(見審查結果)。
- S5 完整驗證中改需求:看設計稿對照後,單需求 3、AC-3 改成「打開收藏頁時自動移除下架的收藏並提示幾則」(使用者決定,2026-12-13;原為灰色列可移除,因為只存 id、看不出原本是什麼,一則則按移除沒有意義;不存內容是因為下架常是刊登者自己申請)。主對話改作法 3、4、7、10、12 與 UNIT-01、UNIT-02、STATE-03、ERR-04,新增 STATE-10;先失敗與弄壞驗證都做了。使用者看過後要求提示右邊加關閉按鈕(使用者決定,2026-12-13),STATE-03 加關閉步驟;不另外存狀態,因為下架的收藏已移除,下次打開本來就不會再提示。重驗:`npm run check`、單元 147 條、打包版全套 e2e 135 條全過。使用者再要求說明文字前加提醒圖示(圓圈 i),UI-02 加圖示斷言(先失敗:找不到 `.notice svg.info-icon`);重驗 `npm run check`、全套 e2e 135 條全過。使用者回報滑鼠點卡片瞬間出現黑框(T-003 起就有),焦點框條件改成 `:focus-visible`,新增 UI-09;重驗全套 e2e 136 條全過。使用者要求在這張換美甲圖示(看候選圖選 E-4),單加需求 7、AC-8,改 `CategoryBlob.vue` 與設計規範,新增 UI-10(手動截圖);換圖示後打包版全套 e2e 136 條全過。
- S7 送出:commit `f13afaa`(程式與 plan)、`6b6253a`(技術設計);單在個人資料夾另外 commit。
- S8 回饋:寫回踩雷紀錄(開發站限流、卡片焦點框、動畫名稱雜湊、模擬手機、分享要 https)、架構文件(`useStoredIds`、提示條、元件可用儲存組合函式、卡片三處使用與格線同步)、產品規劃(收藏下架改自動移除並提示)(使用者同意,2026-12-13)。真手機測分享:合併後用預覽站測。

## 修改檔案

正式改動:

- [修改] `shared/constants/storage.ts` — 加收藏、看過的鍵名
- [修改] `shared/constants/layout.ts` — 加 `TOAST_MS`、`SEEN_LIMIT`
- [新增] `shared/rules/id-list.ts` — `id` 清單的讀取、切換、加入、移除
- [新增] `shared/rules/favorites.ts` — 收藏頁的列與狀態
- [新增] `shared/rules/share.ts` — 分享方式判斷
- [新增] `app/composables/useStoredIds.ts` — `localStorage` 的 `id` 清單
- [新增] `app/composables/useFavorites.ts` — 收藏
- [新增] `app/composables/useSeen.ts` — 看過
- [新增] `app/composables/useToast.ts` — 提示條狀態
- [新增] `app/composables/useShare.ts` — 系統分享或複製連結
- [新增] `app/composables/useFavoriteListings.ts` — 收藏頁的資料
- [新增] `app/components/listing/FavoriteButton.vue` — 愛心按鈕
- [新增] `app/components/common/Toast.vue` — 底部提示條
- [新增] `app/components/common/ShareButton.vue` — 分享按鈕
- [新增] `app/pages/favorites.vue` — 我的收藏
- [修改] `app/components/listing/ListingCard.vue` — 加愛心、看過、焦點框條件
- [修改] `app/pages/p/[id].vue` — 卡片右上角分享與愛心、記看過
- [修改] `app/pages/[type]/index.vue` — 分享這個結果
- [修改] `app/layouts/default.vue` — 放提示條
- [修改] `nuxt.config.ts` — 預先產生 `/favorites`
- [修改] `app/components/listing/CategoryBlob.vue` — 美甲圖示換成側面手指長指甲(單需求 7,使用者決定,2026-12-13)
- [修改] `design/design-system.html` — 設計規範的美甲圖示同步換新版

測試、文件、展示:

- [新增] `tests/unit/rules/id-list.test.ts`、`tests/unit/rules/favorites.test.ts`、`tests/unit/rules/share.test.ts`
- [新增] `tests/e2e/favorites.spec.ts` — 收藏、收藏頁、看過、儲存停用
- [新增] `tests/e2e/share.spec.ts` — 分享與提示條
- [新增] `tests/e2e/helpers/storage.ts` — 預先放好儲存內容、讓儲存丟錯
- [修改] `docs/tech-v1.md` — 收藏與分享的介面段、工作拆分 T-005 列
- [修改] `app/README.md`、`shared/README.md`、`tests/README.md`

## 測試項目

範例資料見實作清單「測試資料」。e2e 預先放的儲存內容一律用 `page.addInitScript` 在打開第一個頁面前放好。

### 單元(UNIT,自動)

- [x] **UNIT-01** `id` 清單規則(需求 1、6;規格:安全) — ✅ 147 條單元測試全過(佐證:`npm run test:unit` 24 檔 147 passed;來源:純函式)。先失敗:`Cannot find module ../../../shared/rules/id-list`;改版後 `removeIds is not a function`
  - 前置:`shared/rules/id-list.ts`
  - 預期:`parseIdList(null)` → `[]`;`'["a","b"]'` → `['a','b']`;`'not json'` → `[]`;`'{"a":1}'` → `[]`;`'["a",1,"a",""]'` → `['a']`;`toggleId(['a'],'b')` → `['b','a']`;`toggleId(['b','a'],'b')` → `['a']`;`addRecent(['a','b'],'b',500)` → `['b','a']`;`addRecent(['a','b','c'],'d',3)` → `['d','a','b']`;`removeIds(['a','b'],['a'])` → `['b']`;`removeIds(['a'],['x'])` → `['a']`;`removeIds(['a','b','c'],['a','c'])` → `['b']`;原陣列不被改動
  - 判斷:`toEqual` 全等;原陣列用 `Object.freeze` 傳入不丟錯
- [x] **UNIT-02** 收藏頁:還在的刊登與已下架的 id(AC-2、AC-3) — ✅ 通過(佐證:`npm run test:unit`;來源:純函式)。先失敗:改版後 `splitFavorites is not a function`
  - 前置:`items` 有 `SAMPLE01`、`SAMPLE02` 兩則
  - 預期:`splitFavorites(['SAMPLE02','GONE1','SAMPLE01'], items)` → `{ listings: [SAMPLE02, SAMPLE01], goneIds: ['GONE1'] }`;`splitFavorites([], items)` → `{ listings: [], goneIds: [] }`(單需求 3 改版後改寫)
  - 判斷:`toEqual` 全等
- [x] **UNIT-03** 分享方式(AC-5) — ✅ 通過(佐證:`npm run test:unit`;來源:純函式)。先失敗:`Cannot find module ../../../shared/rules/share`
  - 預期:`{ canShare: true, coarse: true }` → `'system'`;`{ true, false }` → `'copy'`;`{ false, true }` → `'copy'`;`{ false, false }` → `'copy'`
  - 判斷:`toBe`
- [x] **UNIT-04** 收藏頁狀態(需求 2、4) — ✅ 通過(佐證:`npm run test:unit`;來源:純函式)。先失敗:`Cannot find module ../../../shared/rules/favorites`
  - 預期:儲存 `unknown` → `loading`;資料讀取中 → `loading`;讀取失敗 → `error`;`ids` 是空的(儲存 `ready` 或 `unavailable`)→ `empty`,資料讀取中或失敗也是 `empty`(沒收藏不用等資料);有 `ids` 且資料讀到 → `ready`
  - 判斷:`toBe`

### 介面(UI)

- [x] **UI-01** 卡片愛心(AC-1;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:expect(locator).toHaveAttribute(expected) failed / Locator: locator('article.post').first().getByRole('button', { name: '收藏', exact: true }) / Expected: "false"
  - 前置:寬 1280,打開 `/course`,儲存是空的
  - 預期:第一張卡片有按鈕「收藏」,`aria-pressed="false"`;按下後 `aria-pressed="true"`,愛心 `path` 計算後的 `fill` 是 `rgb(240, 80, 127)`
  - 判斷:屬性全等;`getComputedStyle(path).fill` 全等
- [x] **UI-02** 收藏頁畫面(需求 2;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:加提醒圖示後等不到 `.notice svg.info-icon`;原本:expect(locator).toHaveText(expected) failed / Locator: locator('h1') / Expected: "我的收藏"
  - 前置:儲存 `popjio:favorites` = `["SAMPLE01"]`,打開 `/favorites`
  - 預期:`h1` 文字「我的收藏」;`.notice` 文字「收藏只存在這個瀏覽器裡,不用登入。換手機、換瀏覽器或清除瀏覽資料後會不見。」;一張卡片連到 `/p/SAMPLE01`;說明前面有提醒圖示 `svg.info-icon`,`aria-hidden="true"`(使用者要求,2026-12-13)
  - 判斷:文字全等;卡片數 1
- [x] **UI-03** 詳情卡片右上角的分享與收藏(需求 1、5;自動) — ✅ 收藏貼右緣、分享緊鄰左邊(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:找不到「分享」按鈕;S4 時測試項目修正(兩顆並排不可能都離右緣 24px)
  - 前置:`mockThreads(page)`,寬 1280,打開 `/p/SAMPLE01`
  - 預期:`.post-card` 裡有按鈕「分享」與「收藏」;兩顆按鈕上緣距離卡片上緣不超過 24px;「收藏」右緣距離卡片右緣不超過 24px;「分享」在「收藏」左邊,分享右緣到收藏左緣 0～8px(S4 修正:原寫兩顆都離右緣 24px 內,並排時左邊那顆不可能成立)
  - 判斷:`boundingBox` 相減
- [x] **UI-04** 列表「分享這個結果」(需求 5;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:expect(locator).toBeVisible() failed / Locator: locator('.list-head').getByRole('button', { name: '分享這個結果' }) / Expected: visible
  - 前置:打開 `/course`
  - 預期:`.list-head` 裡有按鈕「分享這個結果」
  - 判斷:`toBeVisible`
- [x] **UI-05** 三種寬度沒有左右捲動(規格:顯示;自動) — ✅ 三種寬度 9 組都沒有左右捲動(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:`/favorites` 3 組找不到 h1(頁面 404);`/course`、`/p/SAMPLE01` 6 組一寫就過,屬防迴歸(新加的按鈕不能撐破版面)
  - 前置:儲存 `popjio:favorites` = `["SAMPLE01","GONE1"]`;寬 375、768、1280 各開 `/favorites`、`/course`、`/p/SAMPLE01`
  - 預期:`document.documentElement.scrollWidth` 不大於 `window.innerWidth`
  - 判斷:數值比較
- [x] **UI-06** 看過的卡片(AC-7;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:expect(locator).toContainText(expected) failed / Locator: locator('article.post').filter({ has: locator('a[href="/p/LIST001"]') }) / Expected substring: "看過"
  - 前置:儲存 `popjio:seen` = `["LIST001"]`,打開 `/course`
  - 預期:連到 `/p/LIST001` 的卡片有文字「看過」;它的背景計算值跟連到 `/p/LIST002` 的卡片不同;`LIST002` 卡片沒有「看過」,背景計算值等於 `rgba(255, 255, 255, 0.92)`(沒點過的不變);「看過」文字的顏色對「看過」標籤自己的白底對比至少 4.5
  - 判斷:文字全等、背景字串全等或不同、對比用相對亮度公式算
- [x] **UI-07** 收藏的回饋動畫(規格:體驗;自動) — ✅ 點擊後 `animationName` 符合 `/^btn-pop/`,減少動態是 `none`(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:等不到卡片的「收藏」按鈕
  - 前置:打開 `/course`
  - 預期:按愛心後立刻讀按鈕的 `animation-name`,開頭是 `btn-pop`(scoped 樣式會在名稱後加雜湊);模擬 `prefers-reduced-motion: reduce` 時是 `none`
  - 判斷:點擊後立刻讀 `getComputedStyle(el).animationName`,符合 `/^btn-pop/`;減少動態時全等 `none`
- [x] **UI-08** 跟線框圖並排截圖(上游;手動) — ✅ 收藏頁手機、電腦與設計稿並排(佐證:`sandbox/T-005-對照-手機收藏頁.png`、`T-005-對照-電腦收藏頁.png`;卡片 `sandbox/T-005-卡片愛心-選項2-*.png`;來源:本機開發站真資料)。差異:手機收藏頁沿用全站頁首(設計稿是返回列),灰色列依單改版改成上方提示;詳情頁按鈕位置照 T-004 決定,UI-03 量過
  - 前置:收藏頁(收藏三則、其中一則已下架)、詳情頁、列表頁
  - 預期:375、1280 兩種寬度跟 `design/mockups/v1-visual.html`、`v1-desktop.html` 並排,排版一致(詳情頁按鈕位置照 T-004 決定)
  - 判斷:截圖給使用者看
  - 佐證:截圖

- [x] **UI-09** 滑鼠按下卡片不畫焦點框(使用者回報,2026-12-13;自動) — ✅ 按住卡片時外框 `none`;UI-17 鍵盤焦點仍畫 3px 框(佐證:打包版全套 e2e 136 passed;來源:範例資料打包站)。先失敗:`Expected: "none" / Received: "solid"`
  - 前置:寬 1280,打開 `/course`
  - 步驟:1. 滑鼠移到第一張卡片的說明文字 2. 按下不放
  - 預期:卡片 `outline-style` 是 `none`(焦點框只在鍵盤操作時畫,`.post:has(.post-link:focus-visible)`)
  - 判斷:計算後樣式全等;鍵盤那一半由 `tests/e2e/list.spec.ts` UI-17 守住

- [x] **UI-10** 美甲新圖示三處都換到(AC-8;手動) — ✅ 首頁依類別逛、列表篩選、卡片都是側面手指長指甲,跟 E-4 一致;篩選第一個色塊的第一條路徑是 `M20.0 16.2L15.1 11.2`(佐證:`sandbox/T-005-美甲圖示-首頁依類別逛.png`、`T-005-美甲圖示-列表篩選.png`、`T-005-美甲圖示-卡片.png`;候選圖 `T-005-美甲圖示-側面.png`;來源:範例資料打包站)
  - 前置:打包後起站(範例資料)
  - 步驟:1. 首頁看「依類別逛」 2. `/course?cat=nail` 看篩選列與第一張卡片
  - 預期:三處的美甲圖示都是新版(側面斜放手指、長指甲蓋住指尖、右上亮點)
  - 判斷:截圖跟候選圖 E-4 比對

### 狀態(STATE)

- [x] **STATE-01** 收藏後重新整理還在(AC-1;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:等不到 locator('article.post').first().getByRole('button', { name: '收藏', exact: true })
  - 前置:打開 `/course`,記下第一張卡片連到的 `id`
  - 步驟:1. 按第一張卡片的愛心 2. 重新整理
  - 預期:1. `localStorage['popjio:favorites']` = `["<id>"]` 2. 同一張卡片 `aria-pressed="true"`
  - 判斷:字串全等;屬性全等
- [x] **STATE-02** 收藏頁列出剛收藏的(AC-2;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:等不到 locator('article.post').filter({ has: locator('a[href="/p/LIST001"]') }).getByRole('button', { name: '收藏', exact: true })
  - 步驟:1. `/course` 收藏連到 `/p/LIST001` 的卡片 2. `/model` 收藏連到 `/p/SAMPLE02` 的卡片 3. 按頁首「我的收藏」
  - 預期:網址 `/favorites`;兩張卡片依序連到 `/p/SAMPLE02`、`/p/LIST001`(新的在前)
  - 判斷:`href` 陣列全等
- [x] **STATE-03** 下架的收藏自動移除並提示(AC-3;自動;單需求 3 改版後改寫) — ✅ 提示 1 則、按關閉後消失、只剩 SAMPLE02、重新整理後不再提示(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站、網路攔截拿掉 SAMPLE01)。先失敗:改版後 `.removed` 找不到「有 1 則收藏已經下架,已幫你從收藏移除」;加關閉按鈕後等不到 `.removed` 裡的「關閉提示」按鈕
  - 前置:儲存 `popjio:favorites` = `["SAMPLE01","SAMPLE02"]`;攔截 `**/data/listings.json`,讀真回應後拿掉 `SAMPLE01`(模擬下架後更新網站)
  - 步驟:1. 打開 `/favorites` 2. 按提示右邊的「關閉提示」 3. 重新整理
  - 預期:1. `.removed` 文字「有 1 則收藏已經下架,已幫你從收藏移除」;一張卡片連到 `/p/SAMPLE02`;`localStorage['popjio:favorites']` = `["SAMPLE02"]` 2. `.removed` 數量 0,卡片仍是 1 張 3. 一張卡片;`.removed` 數量 0(收藏已移除,不用另存「看過提示」)
  - 判斷:文字全等、數量、字串全等
- [x] **STATE-10** 收藏全部下架(AC-3、需求 4;自動) — ✅ 提示 2 則並顯示還沒有收藏(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:`.removed` 找不到「有 2 則收藏已經下架,已幫你從收藏移除」
  - 前置:儲存 `popjio:favorites` = `["GONE1","GONE2"]`
  - 步驟:1. 打開 `/favorites`
  - 預期:`.removed` 文字「有 2 則收藏已經下架,已幫你從收藏移除」;出現「還沒有收藏」;`localStorage['popjio:favorites']` = `[]`
  - 判斷:文字全等、字串全等
- [x] **STATE-04** 取消所有收藏 → 還沒有收藏(AC-4;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:expect(locator).toHaveCount(expected) failed / Locator:  locator('article.post') / Expected: 1
  - 前置:儲存 `popjio:favorites` = `["SAMPLE01"]`
  - 步驟:1. 打開 `/favorites` 2. 按卡片的愛心
  - 預期:卡片數 0;出現「還沒有收藏」;「去逛逛」連到 `/course`(照線框圖到列表頁)
  - 判斷:數量、文字、`href` 全等
- [x] **STATE-05** 沒收藏直接進收藏頁(需求 4;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:expect(locator).toBeVisible() failed / Locator: getByText('還沒有收藏', { exact: true }) / Expected: visible
  - 前置:儲存是空的
  - 預期:出現「還沒有收藏」;不出現讀取中的 logo
  - 判斷:文字全等;`.loading-box` 數量 0(`app/components/common/PopjioLoading.vue:9`)
- [x] **STATE-06** 詳情頁收藏,回列表同步(需求 1;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:等不到 locator('.post-card').getByRole('button', { name: '收藏', exact: true })
  - 前置:`mockThreads(page)`
  - 步驟:1. 打開 `/course`,點連到 `/p/LIST001` 的卡片 2. 在詳情頁按「收藏」 3. 按「回列表」
  - 預期:3. 連到 `/p/LIST001` 的卡片 `aria-pressed="true"`
  - 判斷:屬性全等
- [x] **STATE-07** 看過(AC-7;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:expect(locator).toContainText(expected) failed / Locator: locator('article.post').filter({ has: locator('a[href="/p/LIST002"]') }) / Expected substring: "看過"
  - 前置:`mockThreads(page)`,儲存是空的
  - 步驟:1. 打開 `/course`,點連到 `/p/LIST002` 的卡片 2. 等詳情頁出現 3. 按「回列表」 4. 重新整理
  - 預期:3、4 都是:連到 `/p/LIST002` 的卡片有「看過」;連到 `/p/LIST001` 的卡片沒有;`localStorage['popjio:seen']` = `["LIST002"]`
  - 判斷:文字、字串全等
- [x] **STATE-08** 收藏頁分批顯示(規格:資料量;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:expect(received).toBe(expected) // Object.is equality / Expected: 20 / Received: 0
  - 前置:儲存 `popjio:favorites` = `LIST001`～`LIST025` 共 25 個
  - 步驟:1. 打開 `/favorites` 2. 捲到底
  - 預期:1. 卡片 20 張 2. 卡片 25 張
  - 判斷:數量全等(用 `expect.poll`)
- [x] **STATE-09** 先畫空心、讀完才補實心,沒有畫面對不上的警告(工程;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:expect(locator).toHaveAttribute(expected) failed / Locator: locator('article.post').filter({ has: locator('a[href="/p/LIST001"]') }).getByRole('button', { name:
  - 前置:儲存 `popjio:favorites` = `["LIST001"]`、`popjio:seen` = `["LIST001"]`;收集主控台訊息
  - 步驟:1. 打開 `/course`
  - 預期:連到 `/p/LIST001` 的卡片 `aria-pressed="true"`、有「看過」;主控台沒有含 `Hydration` 的訊息
  - 判斷:屬性全等;訊息數 0

### 行為(ACT)

- [x] **ACT-01** 電腦分享篩選結果 → 複製並提示(AC-5;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:等不到 getByRole('button', { name: '分享這個結果' })
  - 前置:寬 1280;`context.grantPermissions(['clipboard-read','clipboard-write'])`
  - 資料:`/course?cat=nail`
  - 步驟:1. 按「分享這個結果」
  - 預期:1. `.toast-region` 文字「已複製」 2. 剪貼簿內容等於 `page.url()`
  - 判斷:文字、字串全等
- [x] **ACT-02** 電腦分享這一則(AC-5;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:等不到 locator('.post-card').getByRole('button', { name: '分享', exact: true })
  - 前置:同 ACT-01,`mockThreads(page)`
  - 步驟:1. 打開 `/p/SAMPLE01` 2. 按「分享」
  - 預期:剪貼簿內容是 `http://localhost:8787/p/SAMPLE01`;`.toast-region` 文字「已複製」
  - 判斷:字串全等
- [x] **ACT-03** 手機用系統分享(AC-5;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站、假的 navigator.share)。先失敗:等不到 getByRole('button', { name: '分享這個結果' })
  - 前置:`test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })`(專案只裝 chromium,不用 `devices['iPhone 13']`);先斷言 `matchMedia('(pointer: coarse)').matches` 是 `true`,不成立就用 `addInitScript` 換掉 `matchMedia` 讓 `(pointer: coarse)` 回 `true`;`addInitScript` 把 `navigator.share` 換成記下參數、回 `Promise.resolve()` 的函式
  - 步驟:1. 打開 `/course?cat=nail` 2. 按「分享這個結果」
  - 預期:`navigator.share` 被呼叫 1 次,參數 `url` 等於 `page.url()`、`title` 等於 `document.title`;沒有出現提示條
  - 判斷:次數、字串全等;`.toast-region .toast` 數量 0
- [x] **ACT-04** 系統分享被取消、連按兩下(AC-5;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站、假的 navigator.share 與剪貼簿)。先失敗:等不到 getByRole('button', { name: '分享這個結果' })
  - 前置:同 ACT-03,`navigator.share` 回 `Promise.reject(new DOMException('', 'AbortError'))`,另一組回 500 毫秒後才完成的 Promise;`addInitScript` 把 `navigator.clipboard.writeText` 換成把參數記進 `window.__copies` 的函式
  - 步驟:1. 按「分享這個結果」(取消那組) 2. 換成慢的那組,連按兩下
  - 預期:1. 沒有提示條、`window.__copies` 長度 0 2. `navigator.share` 只被呼叫 1 次
  - 判斷:`.toast-region .toast` 數量 0;次數全等
- [x] **ACT-05** 提示條兩秒後消失(工程;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:等不到 getByRole('button', { name: '分享這個結果' })
  - 前置:同 ACT-01
  - 步驟:1. 按「分享這個結果」 2. 等 1500 毫秒 3. 再等 1000 毫秒
  - 預期:2. `.toast-region .toast` 還在 3. `.toast-region .toast` 不在
  - 判斷:實際計時;`toBeVisible`、`toBeHidden`(`timeout: 500`)
- [x] **ACT-06** 鍵盤收藏(規格:體驗;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:expect(locator).toBeFocused() failed / Locator: locator('article.post').first().getByRole('button', { name: '收藏', exact: true }) / Expected: focused
  - 前置:打開 `/course`
  - 步驟:1. 讓第一張卡片的連結取得焦點 2. 按 Tab 3. 按 Enter
  - 預期:2. 焦點在同一張卡片的「收藏」按鈕;卡片外框 `outline-style` 是 `none`,按鈕自己的 `outline-style` 是 `solid` 3. `aria-pressed="true"`
  - 判斷:`toBeFocused`、計算後樣式全等
- [x] **ACT-07** 按愛心不會打開詳情(需求 1;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:等不到 locator('article.post').first().getByRole('button', { name: '收藏', exact: true })
  - 步驟:1. `/course` 按第一張卡片的愛心
  - 預期:網址仍是 `/course`
  - 判斷:`toHaveURL`

### 異常與邊界(ERR)

- [x] **ERR-01** 瀏覽器儲存被停用(AC-6;規格:錯誤;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站、讓 localStorage 丟錯)。先失敗:等不到 locator('article.post').first().getByRole('button', { name: '收藏', exact: true })
  - 前置:`addInitScript` 讓讀取 `window.localStorage` 時丟 `SecurityError`;收集 `pageerror`
  - 步驟:1. 打開 `/course` 2. 按第一張卡片的愛心 3. 點第一張卡片
  - 預期:2. `.toast-region` 文字「這個瀏覽器不能儲存收藏」;`aria-pressed="false"` 3. 進到詳情頁
  - 判斷:文字、屬性全等;`pageerror` 數 0
- [x] **ERR-02** 只有寫入失敗(空間滿)(AC-6;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站、讓 setItem 丟錯)。先失敗:等不到 locator('article.post').first().getByRole('button', { name: '收藏', exact: true })
  - 前置:`addInitScript` 讓 `Storage.prototype.setItem` 丟 `QuotaExceededError`
  - 預期:同 ERR-01 第 2 步
  - 判斷:同 ERR-01
- [x] **ERR-03** 儲存內容壞掉(規格:錯誤;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:expect(locator).toBeVisible() failed / Locator: getByText('還沒有收藏', { exact: true }) / Expected: visible
  - 前置:儲存 `popjio:favorites` = `not json`、`popjio:seen` = `{"a":1}`
  - 步驟:1. 打開 `/favorites` 2. 打開 `/course`
  - 預期:1. 「還沒有收藏」 2. 卡片正常、沒有「看過」
  - 判斷:文字全等;`pageerror` 數 0
- [x] **ERR-04** 收藏頁讀不到資料(規格:錯誤;自動) — ✅ 顯示資料暫時讀不到,收藏沒被清掉(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站、網路攔截擋掉資料檔)。先失敗:`getByText('資料暫時讀不到')` 找不到;新增的「不清收藏」斷言在自動清除寫好前就會過,弄壞驗證:讓 `useFavoriteListings` 沒資料也比對 → 這條失敗(1 failed)
  - 前置:儲存 `popjio:favorites` = `["SAMPLE01"]`;打開第一個頁面前就 `route.abort()` `**/data/listings.json`
  - 預期:出現「資料暫時讀不到」與「重新整理」按鈕;沒有 `.removed`;`localStorage['popjio:favorites']` 仍是 `["SAMPLE01"]`(讀不到資料時不能把收藏當成下架清掉)
  - 判斷:文字全等;數量 0、字串全等;弄壞驗證(第 2 種,多層防護):讓 `useFavoriteListings` 在沒資料時也比對,這條要失敗
- [x] **ERR-05** 複製失敗(AC-5;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站、假的剪貼簿)。先失敗:等不到 getByRole('button', { name: '分享這個結果' })
  - 前置:`addInitScript` 讓 `navigator.clipboard.writeText` 回 rejected Promise
  - 步驟:1. `/course` 按「分享這個結果」
  - 預期:`.toast-region` 文字「複製失敗,請直接複製網址列的網址」
  - 判斷:文字全等;`pageerror` 數 0
- [x] **ERR-06** 儲存只放 `id`(規格:安全;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:等不到 locator('article.post').first().getByRole('button', { name: '收藏', exact: true })
  - 步驟:1. `/course` 收藏第一張 2. 點進第一張再回來
  - 預期:`popjio:favorites`、`popjio:seen` 的值都符合 `^\["[A-Za-z0-9-]+"\]$`
  - 判斷:正規表示式
- [x] **ERR-07** 儲存停用時打開詳情頁(AC-6;自動) — ✅ 詳情正常、沒有提示條(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站、讓 localStorage 丟錯)。一寫就過:防迴歸(詳情頁本來就不會因儲存壞掉);弄壞驗證:拿掉 `useStoredIds.load` 的 try/catch → ERR-07、ERR-01 都失敗(2 failed)
  - 前置:同 ERR-01,`mockThreads(page)`
  - 步驟:1. 打開 `/p/SAMPLE01`
  - 預期:標題「刊登內容」出現;沒有提示條;`pageerror` 數 0
  - 判斷:文字全等、數量

### 迴歸(REG)

- [x] **REG-01** 既有 e2e 全過(影響範圍;自動) — ✅ list、home、detail、shell、not-found 全過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站,含 UI-17 焦點框、兩條 ACT-10 鍵盤)。防迴歸,不適用先失敗
  - 預期:`list.spec.ts`、`home.spec.ts`、`detail.spec.ts`、`shell.spec.ts`、`not-found.spec.ts` 全過,特別是 `list.spec.ts` 的 UI-17 卡片焦點框、ACT-10 鍵盤篩選與 `detail.spec.ts` 的 ACT-10
  - 判斷:通過數
- [x] **REG-02** 首頁本週新收錄的卡片也有愛心(影響範圍;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:expect(locator).toHaveCount(expected) failed / Locator:  locator('.latest article.post').getByRole('button', { name: '收藏' }) / Expected: 4
  - 前置:打開 `/`
  - 預期:`.latest article.post` 每張都有一顆「收藏」按鈕
  - 判斷:按鈕數等於卡片數
- [x] **REG-03** 收藏頁的打包結果不含刊登資料(工程完成條件;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:expect(received).toBe(expected) // Object.is equality / Expected: true / Received: false
  - 前置:打包後讀 `.output/public/favorites.html`
  - 預期:檔案存在;不含 `SAMPLE01`、`LIST001`
  - 判斷:`fs.existsSync`、`includes` 為 `false`
- [x] **REG-04** 頁首「我的收藏」打得開(影響範圍;自動) — ✅ 照預期通過(佐證:打包版全套 e2e 136 passed(`npx playwright test`,2026-12-13);來源:範例資料打包站)。先失敗:expect(received).toBe(expected) // Object.is equality / Expected: 200 / Received: 404
  - 步驟:1. 打開 `/` 2. 按頁首「我的收藏」
  - 預期:回應 200;`h1` 是「我的收藏」
  - 判斷:狀態碼、文字全等

### 防呆對照

- 輸入:不適用。
- 資料量(不設上限、分批顯示):`useInfiniteList` 每批 `LIST_BATCH_SIZE` → STATE-08。
- 狀態與流程(收藏可反覆、沒有確認):`toggleId` → UNIT-01、STATE-04。
- 錯誤(儲存不可用時提示):`useStoredIds` 讀寫都包 try/catch、`useFavorites.toggle` 失敗提示 → ERR-01、ERR-02、ERR-03、ERR-07。
- 權限(只存在自己的瀏覽器):只用 `localStorage`,不送任何網路請求 → ERR-06。
- 顯示(三種寬度):→ UI-05、UI-08。
- 體驗(收藏有回饋動畫):`btn-pop` → UI-07;鍵盤 → ACT-06。
- 安全(只存 `id`):`parseIdList` 丟掉不是字串的項目 → UNIT-01、ERR-06。

## 測試結果

結果直接勾在上方測試項目。驗證版本:tree:3baef81c9302bef3afd3fd12e51cef3f28dce6a9。

## 驗收把關

派 `acceptance-reviewer`(大改動,依據:plan 審查有 🔴、審查後改過單、實作有自己決定的事)。把關版本:tree:3baef81c9302bef3afd3fd12e51cef3f28dce6a9;第 3 次把關(第 1 次:加關閉按鈕前;第 2 次:加關閉按鈕後;兩次都七條全部達成。之後加說明圖示、焦點框只在鍵盤時畫、單加需求 7 與 AC-8,所以重做)。

| 驗收條件 | 第一段(只看單和改動) | 結果 | 對應測試 | 改在哪 | 說明 |
|---|---|---|---|---|---|
| AC-1 | 不適用 | ✅ 達成 | UI-01、STATE-01 | `app/components/listing/FavoriteButton.vue`、`app/components/listing/ListingCard.vue`、`app/composables/useFavorites.ts` | 測試按下愛心後檢查按鈕變「已按下」、愛心填成粉色,重新整理後還是收藏。卡片焦點框改過之後,全套 e2e 重跑過(136 條通過,見 plan 階段紀錄) |
| AC-2 | 不適用 | ✅ 達成 | UNIT-02、STATE-02 | `app/pages/favorites.vue`、`shared/rules/favorites.ts` | 收藏兩則後進「我的收藏」,兩張卡片都出現。單元測試我重跑過,147 條通過 |
| AC-3 | 不適用 | ✅ 達成 | UNIT-02、STATE-03、STATE-10 | `app/composables/useFavoriteListings.ts`、`app/pages/favorites.vue:17-19` | 測試攔下資料檔、拿掉一則,模擬下架。提示文字一字不差,只剩另一張卡片;重新整理後不再出現。全部下架的情況也有測 |
| AC-4 | 不適用 | ✅ 達成 | STATE-04 | `app/pages/favorites.vue` | 按掉唯一一則收藏後,卡片剩 0 張,出現「還沒有收藏」 |
| AC-5 | 不適用 | ✅ 達成 | UNIT-03、ACT-01～04、ERR-05 | `app/composables/useShare.ts`、`app/components/common/ShareButton.vue` | 電腦:提示「已複製」,剪貼簿內容等於目前網址。手機:用假的系統分享代替,確認有叫出分享、帶的是目前網址;沒有在真手機上看分享面板跳出來 |
| AC-6 | 不適用 | ✅ 達成 | ERR-01、ERR-02、ERR-07 | `app/composables/useStoredIds.ts`、`app/composables/useFavorites.ts` | 儲存完全不能用、只有寫入失敗,兩種都測了:都會提示無法儲存,頁面不壞;儲存停用時詳情頁也正常 |
| AC-7 | 不適用 | ✅ 達成 | UI-06、STATE-07 | `app/components/listing/ListingCard.vue`、`app/composables/useSeen.ts`、`app/pages/p/[id].vue` | 點過的卡片出現「看過」,背景跟沒點過的不同;重新整理後還在;沒點過的卡片不變。焦點框改過之後全套重跑過 |
| AC-8 | 不適用 | ✅ 達成 | UI-10(手動截圖) | `app/components/listing/CategoryBlob.vue:6-15` | 三張截圖我都看過了。卡片那張放得夠大,看得出側面斜放的手指、長指甲蓋住指尖、右上一顆亮點,跟候選圖的 E-4 一樣。首頁「依類別逛」和列表篩選那兩張圖示比較小,但形狀跟卡片那張一致。三處都用同一個圖示元件(`app/pages/index.vue:38`、`app/components/listing/ListingFilters.vue:102`、`app/components/listing/ListingCard.vue:29`),元件裡的圖示路徑也換成新版,第一條就是 plan 寫的 `M20.0 16.2L15.1 11.2` |

- 多做的:這次不重查,前面的需求盲審做過。
- 超出範圍:沒有(比對腳本的結果)。
- 影響範圍少列:大改動不在這裡查。
- 順帶一提:勾選那幾行的佐證數字原寫 135,已更新成最近一次全套的 136;換圖示後也有跑全套(136 條通過)。

## 審查結果

- plan 審查:修正後可做;🔴 5 項(動畫比法、手機模擬、剪貼簿驗法、收藏頁樣式、詳情讓位選擇器)全部照改,🟡、⚪ 也全部照改(使用者決定,2026-12-13)
- 改動審查:三份都沒有 🔴;🟡「看過」標籤改用 `.badge`、⚪ `StoredIdsStatus` 搬到 `id-list.ts` 照改,⚪ 灰色列 13px 查證後是誤判;格線重複保留、架構文件與專案知識留到 S8 寫回(使用者決定,2026-12-13)。架構審有派(新增程式檔)
- 完整紀錄:`plan/T-005-review.md`

## 備註

- 卡片上愛心的擺法:放標籤那一列最右邊(選項 2,照設計規範;使用者看兩種截圖後決定,2026-12-13)。截圖:`sandbox/T-005-卡片愛心-選項1-*.png`、`選項2-*.png`。

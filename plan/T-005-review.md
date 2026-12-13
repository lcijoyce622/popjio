# T-005 審查紀錄

## 2026-12-13 plan 審查
審的版本:plan(當時還沒有程式)

### plan-reviewer
結論:修正後可做。範圍和架構方向都沒問題;不過有兩條測試照現在的寫法一定會失敗(動畫名稱、手機模擬),另外有幾步要實作者自己決定寫法。

🔴 必修(不改會出錯)
- [現在] UI-07 預期 `animation-name` 等於 `btn-pop`,但 `@keyframes` 寫在 FavoriteButton.vue 的 scoped style 裡,Vue 會把名稱改成 `btn-pop-<雜湊>`,所以「全等」一定失敗。另外動畫只有 0.42 秒,`animationend` 一到就拿掉 `.pop`,測試慢一點就讀不到。證據(已確認):`node_modules/@vue/compiler-sfc/dist/compiler-sfc.cjs.js:8620-8628`。建議:UI-07 的「判斷」從「`getComputedStyle` 全等」改成「點擊後立刻讀,`animationName` 符合 `/^btn-pop/`;減少動態時全等 `none`」。
- [現在] ACT-03、ACT-04 的前置用 `devices['iPhone 13']`,這組設定的預設瀏覽器是 webkit。但專案只設了 chromium,本機也只裝了 chromium,測試會開不起來,或報「不能在 describe 裡換瀏覽器」。證據(已確認):`playwright.config.ts:16`;`~/Library/Caches/ms-playwright` 裡只有 chromium。建議:前置從「`devices['iPhone 13']`」改成「`test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })`」,並加一步前提斷言:`matchMedia('(pointer: coarse)').matches` 是 `true`。(chromium 開了觸控模擬後這個條件會不會成立,我沒實測,所以要先斷言;不成立就改用 `addInitScript` 換掉 `matchMedia`。)
- [現在] ACT-04 第 1 步預期「剪貼簿沒被寫」,但沒寫怎麼驗:手機模擬沒有授權讀剪貼簿,實作者得自己想辦法。建議:前置加「`addInitScript` 把 `navigator.clipboard.writeText` 換成會記次數到 `window.__copies` 的函式」,判斷改成「`__copies` 長度 0」。
- [現在] 作法 12 寫「`.state`、`.grid` 沿用列表頁樣式」,可是那些樣式是 scoped,寫在列表頁裡,收藏頁拿不到;要複製還是抽成共用,得實作者自己決定。證據(已確認):`app/pages/[type]/index.vue:163-197`。建議:實作清單第 12 步寫成「把 `[type]/index.vue` 第 163-197 行(`.grid`、`.sentinel`、`.state`、兩個斷點)複製到 `favorites.vue` 的 scoped style」。
- [現在] 作法 14 寫「`DetailFields` 外層右邊留 `padding-right: 84px`」,沒指定選擇器;那個元件的根元素是 `.head`。證據(已確認):`app/components/detail/DetailFields.vue` 的 template 根是 `<div class="head">`。建議:改成「`<DetailFields class="fields" :text="text" />`,在 `[id].vue` 加 `.fields { padding-right: 84px }`」。

🟡 建議(不改也能做,但有風險)
- [送出前] 單上 AC-5 和需求 5 寫的提示文字是「已複製」,plan 和 ACT-01、ACT-02 用的是「已複製連結」,字對不上。證據(已確認):單第 32、40 行;實作清單第 8 步。建議:`useShare` 的 `toast.show('已複製連結')` 改成 `toast.show('已複製')`,ACT-01、ACT-02 跟著改;如果要保留「連結」兩字,就在 plan 標成使用者決定。
- [送出前] 載入中的 logo 本身就帶 `role="status"`,所以測試用 `role=status` 找提示條,只要頁面上同時有讀取中的畫面,就會找到兩個(Playwright 會直接報錯)。證據(已確認):`app/components/common/PopjioLoading.vue:9`。建議:ACT-01、ACT-03、ACT-04、ERR-01、ERR-05 的提示條一律用 `.toast-region` 定位。
- [送出前] 作法 15 只補技術設計的介面段和第 61 行,沒改第 271 行;那行列出瀏覽器存了哪些東西,目前沒有「看過」。證據(已確認):`docs/tech-v1.md:271`。建議:作法 15 加一條「第 271 行加上『看過的 `id`(最多 500 則)』」。
- [送出前] 設計規範把卡片愛心畫在標籤那一列的最右邊,用的是 `.heart`(圖示 23px、內距 4px),等於 plan 的選項 2;plan 卻把選項 1(右上角絕對定位、38px 的 `.iconbtn`)當預設。證據(已確認):`design/design-system.html:63、355`;`design/mockups/v1-visual.html:598`。建議:S4 截圖時註明選項 2 是設計規範的排法。
- [送出前] AC-7 要求「沒點過的卡片不變」,但 UI-06 只比了「兩張卡片背景不同」。建議:UI-06 的預期加一條「`LIST002` 卡片背景計算值等於 `rgba(255, 255, 255, 0.92)`」。

⚪ 可略:`.fav-btn:focus-visible` 跟 `base.css:87` 全站的 `:focus-visible` 一模一樣,可以刪掉(踩雷紀錄「只覆寫差異」);實作清單第 14 步說的註解在 `[id].vue` 第 70 行,不是第 71 行;「去逛逛」plan 連到 `/`,線框圖是到列表頁,單上沒指定;UI-06 的對比度要比「看過」標籤自己的白底,不是卡片底色(兩種算法都會過)。

驗收條件對照
- AC-1:作法第 1、3、6、7、9 步;測試 UI-01、STATE-01、ACT-07
- AC-2:作法第 10、12 步;測試 UI-02、STATE-02
- AC-3:作法第 4、10、12 步;測試 UNIT-02、STATE-03
- AC-4:作法第 12 步;測試 STATE-04
- AC-5:作法第 5、8、11、13、14 步;測試 UNIT-03、ACT-01～05、ERR-05(ACT-03、ACT-04 照現在的前置跑不起來,已列 🔴;提示文字跟單不一致,已列 🟡)
- AC-6:作法第 6、7、11 步;測試 ERR-01、ERR-02、ERR-07
- AC-7:作法第 2、3、7、9、14 步;測試 UI-06、STATE-07(「沒點過的不變淡」沒驗到,已列 🟡)

照做檢查:模糊詞檢查腳本沒有找到模糊詞。要自己決定的:作法第 12 步(scoped 樣式怎麼沿用)、作法第 14 步(`DetailFields` 的選擇器)、UI-07(比法會失敗)、ACT-03 和 ACT-04(瀏覽器設定、剪貼簿怎麼驗),都已列進 🔴。

需要你決定
- 卡片愛心的預設擺法:① 預設改成選項 2「標籤列最右邊」,跟設計規範和線框圖一致,截圖時拿選項 1 來比(建議) ② 維持 plan 原案,預設右上角、`.meta` 右邊讓出空間。

已查證:`/favorites` 新增固定頁面會優先於 `[type]` 的動態路由,`labels.test.ts:39` 也已確認 `favorites` 不是入口;CSP 雜湊腳本會掃全部 html,新頁面自動算進去;既有 Tab 迴圈和 UI-17 焦點框都不受影響;`useInfiniteList`、`CommonListingsState`、`useToday`、`LIST_BATCH_SIZE = 20`、`--s2 = 8px`、測試站 8787 埠都和 plan 寫的一致;`ListingCard` 只被首頁「本週新收錄」和列表頁用到,plan 已列。

### 處理
使用者決定全部照改(2026-12-13)。
- 🔴 UI-07 動畫比法:採納,改在 plan 測試 UI-07、實作清單「測試資料」動畫一條
- 🔴 ACT-03、ACT-04 手機模擬:採納,改在 plan 測試 ACT-03 前置(ACT-04 沿用)、實作清單「測試資料」手機模擬一條
- 🔴 ACT-04 剪貼簿驗法:採納,改在 plan 測試 ACT-04 前置與判斷、實作清單「測試資料」剪貼簿記次數一條
- 🔴 收藏頁樣式:採納,改在 plan 作法 12、實作清單第 12 步
- 🔴 詳情讓位選擇器:採納,改在 plan 作法 14、實作清單第 14 步
- 🟡 提示文字「已複製」:採納,改在 plan 契約、ACT-01、ACT-02、實作清單第 8 步
- 🟡 提示條用 `.toast-region` 定位:採納,改在 plan ACT-01、ACT-03、ACT-04、ACT-05、ERR-01、ERR-05、實作清單「測試資料」
- 🟡 技術設計第 271 行:採納,改在 plan 作法 15、實作清單第 15 步
- 🟡 截圖註明設計規範排法:採納,並照「需要你決定」① 把預設改成標籤列最右邊;改在 plan 作法 9、備註、實作清單第 9 步
- 🟡 UI-06 沒點過的不變:採納,改在 plan 測試 UI-06
- ⚪ `.fav-btn:focus-visible` 重複:採納,實作清單第 9 步改成沿用全站
- ⚪ 註解行號:採納,實作清單第 14 步改成第 70 行
- ⚪ 去逛逛連結:採納,改成照線框圖到 `/course`,改在 plan STATE-04、實作清單第 12 步
- ⚪ UI-06 對比基準:採納,改在 plan UI-06、實作清單「測試資料」

## 2026-12-13 改動審查
審的版本:tree:720b81ff3bcbc119210c6d311b2893e6b6c16e6e

### diff-blind-reviewer
結論:需求都有做到,沒有看到需求以外的改動。

高風險改動(對得上需求,但請人工再看):
- 刊登卡片 `app/components/listing/ListingCard.vue` 是共用元件,首頁「本週新收錄」、列表頁、收藏頁都在用。這次把卡片排版從上下排列改成格線排法(連結沿用卡片的格線),好讓愛心對到標籤那一列;鍵盤焦點框的觸發條件也改了(第 77 行左右,從「卡片裡任何東西有焦點」改成「只有卡片連結有焦點」)。建議在三種頁面都看一下卡片排版和鍵盤焦點框。
- 提示條 `CommonToast` 加進了全站外框 `app/layouts/default.vue`,每一頁都會有它。
- `nuxt.config.ts:27` 打包清單加了 `/favorites`,打包和部署時會多產出這一頁。

已查證:六條需求和 AC-1 到 AC-7 都逐條對到程式,也用具體情況走過一遍(收藏、收藏頁、分享、瀏覽器儲存被停用、看過)。新加的三份規則單元測試實際跑過,全部通過。畫面相關的檢查只讀了程式,沒有實際開瀏覽器操作。

### arch-reviewer
結論:這次改動沒有讓結構變亂。新東西都放在架構文件指定的層,引用方向都對,也跟技術設計(docs/tech-v1.md,這次已一起更新)對得上。

⚪ 可略:收藏頁的資料由 `useFavoriteListings` 自己去讀資料檔,沒有走 `useListings`(plan 工程決定已寫明);刊登卡片 `ListingCard` 現在會自己去讀「看過」的紀錄(「可以引用」表允許);`SEEN_LIMIT` 放在畫面版面用的常數檔 `layout.ts`,跟版面無關。

需要你決定
- `StoredIdsStatus` 寫在收藏專用的規則檔 `shared/rules/favorites.ts`(第 10 行),通用的 `app/composables/useStoredIds.ts`(第 2 行)要去引用收藏的檔:① 搬到 `shared/rules/id-list.ts`,技術設計的介面段跟著改(建議) ② 維持現狀
- `useToast`、`useShare` 把狀態放在模組最外層的變數,不是 `useState`:① 在架構文件補一句規則(建議) ② 不寫

建議更新架構文件:「新東西放哪」加 `useStoredIds` 與鍵名一列、提示條一列;補一句元件可以直接用讀寫瀏覽器儲存的組合函式。

已查證:引用方向、檔案大小、沒有新增層。

### diff-convention-reviewer
結論:大致照專案慣例寫,沒有踩到已知的坑,也沒有資安問題。有一處沒用共用樣式,另外有一處重複的寫法要你決定。

🟡 建議
- [送出前] 卡片的「看過」小標籤自己重寫了一份圓角膠囊標籤的樣式,沒有用全站共用的 `.badge`。證據:`app/components/listing/ListingCard.vue:25`、`:124-134`;`app/assets/css/base.css:246-266`。建議:第 25 行改成 `class="badge seen-tag"`;`.seen-tag` 只留跟 `.badge` 不一樣的部分(`flex: none`、`margin-left: auto`、`line-height: 20px`、`border: 1px solid var(--line)`、`color: var(--sub)`、`background: #fff`、`font-weight: 400`),拿掉重複的 `font-size`、`padding`、`border-radius`。

⚪ 可略:提示條、分享的狀態放在檔案層級的變數;`StoredIdsStatus` 放到 `shared/rules/id-list.ts` 比較好找;灰色「已下架」列用 `t-body`(14px),設計稿是 13px。

需要你決定
- 收藏頁把列表頁的卡片格線、欄數、空狀態、捲動到底偵測的樣式整段複製了一份(`app/pages/favorites.vue:58-102` 跟 `app/pages/[type]/index.vue:164-198` 一模一樣):① 這次照 plan 保留複製的版本,在專案知識記一筆「兩頁的卡片格線要一起改」(建議) ② 抽成共用的卡片格線元件

建議補進專案知識:`ListingCard` 三處使用與焦點框條件;兩頁格線要同步;提示條只在 `layouts/default.vue`。

已查證:沒有除錯輸出、`any`、硬轉型別、`v-html`;每個 `catch` 都有處理;改動的檔都在修改清單裡;沒有新增套件或 CI 改動。

### 處理
使用者決定照建議改(2026-12-13)。
- 🟡 「看過」標籤沿用 `.badge`:採納,改在 `app/components/listing/ListingCard.vue`(`class="badge seen-tag"`,`.seen-tag` 只留差異)
- ⚪ `StoredIdsStatus` 位置(架構審「需要你決定」① 與慣例審 ⚪):採納,搬到 `shared/rules/id-list.ts`,`shared/rules/favorites.ts`、`app/composables/useStoredIds.ts`、`shared/README.md`、`docs/tech-v1.md` 跟著改
- ⚪ 灰色列字級 13px:誤判。`design/mockups/v1-visual.html:339` 手機版改成 `var(--t-body)`(0.875rem),`design/mockups/v1-desktop.html:156` 電腦版也是 0.875rem;13px 是 `v1-visual.html:220` 被後面蓋掉的基礎值。維持 `t-body`
- ⚪ 模組層變數放狀態、`useFavoriteListings` 自己讀資料、卡片讀看過、`SEEN_LIMIT` 放 `layout.ts`:不改(plan 工程決定已寫明,審查也判可接受)
- 收藏頁複製列表頁格線樣式(慣例審「需要你決定」):選 ①,保留複製版,S8 寫回專案知識「兩頁的卡片格線要一起改」
- 架構文件補充(架構審「需要你決定」② 與建議更新):S8 寫回時一起寫(`docs/architecture.md` 不在修改清單,照規定收尾時再問)
- 專案知識補充(慣例審建議):S8 寫回時列出

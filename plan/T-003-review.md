# T-003 審查紀錄

## 2026-12-12 plan 審查
審的版本:plan(當時還沒有程式)

### plan-reviewer
結論:修正後可做。驗收條件都對得到作法和測試;但預覽和正式站的網址會被自動補上結尾斜線,幾條測試因此一定失敗,另有幾處要實作者自己猜。

超出範圍
- 作法第 3 步:全站 `.btn`、`.linkbtn`、`:focus-visible` 會改到既有頁首頁尾(收藏按鈕多陰影與浮起、頁尾連結 13px → 14px)。證據 `design/design-system.html:50,115-117`、`app/components/layout/AppFooter.vue:24-29`。建議範圍對照寫明並在 MAN-01 加改前改後截圖,或頁尾 `.linkbtn` 補 `font-size: 0.8125rem`。

🔴 必修
- 打包產生 `course/index.html`,wrangler 會把 `/course` 307 轉到 `/course/`;ACT-01、03、04、06、UI-03 比網址會失敗。證據 `node_modules/nitropack/dist/core/index.mjs:104`、`node_modules/miniflare/dist/src/workers/assets/assets.worker.js:859-867`、`wrangler.jsonc`。建議 `nitro.prerender` 加 `autoSubfolderIndex: false`,並加 e2e:`/course` 不轉址回 200。
- 首頁泡泡位置指錯主題:`v1-visual.html:174-180` 是 G 主題,定案 I 主題在 `:130-138`。
- 關鍵字框直接回填去空白後的值,打「美甲 」空白會被吃掉,注音選字前會先送出。建議元件自己的值加 `v-model`,外部值跟自己的值去空白後不同才回填;加一條 ACT 打 `美甲 證照`。
- 照做缺口:① 「本週更新於 M/D(週X)」沒有函式與測試,建議 `formatUpdatedOn` ② 載入中動畫要插 6 顆 `circle.pt`、svg 加 `loading` class(`design/design-system.html:339-340`)③ UI-10 欄數要寫死(1280 寬是 3 欄)④ UNIT-04～09、11、12 要補輸入與預期值。

🟡 建議
- 頁首連結在接手畫面前就讀網址條件,列表頁要等掛上後才讀,不一致;站內換頁也會先閃沒篩選的卡片。建議用 `import.meta.client && !useNuxtApp().isHydrating` 判斷,頁首與列表頁共用。
- 「換入口不用再等」不成立:站內換頁會下載 `/<入口>/_payload.json`(`node_modules/nuxt/dist/app/composables/asyncData.js:488-491`)。建議 `getCachedData` 先用已有資料;STATE-01 改成直接打開 `/space`。
- 自助刊登標示、類別圖示沒有測試,範例資料做不出自助刊登(`shared/rules/parse.ts:123`)。建議次要資訊文字抽成 `shared/rules/` 純函式並加單元測試。
- ERR-04 一定會過(`not_found_handling: "404-page"`);建議改成站內換頁到 `/abc` 看 Nuxt 404 頁。

⚪ 可略
- 影響範圍應是 `shared/rules/muse-fields.ts` 不是 `tools/ops/import-muse.ts`;`status === 'ready' || 'empty'` 寫法;元件自動命名 `ListingCategoryBlob`、`CommonPopjioLoading`;`toListingsStatus` 放 `shared/rules/` 較好測;STATE-03 寫明 `builtAt` 加 48 小時;ERR-05 20 毫秒在 CI 可能偶發失敗;`headers.spec.ts` 可加 `/course`;超高螢幕觀察元素可能一次看到底後不再觸發。

需要使用者決定
- 每頁內嵌整份資料,T-004 詳情頁數百頁會讓打包變大:① 先照做,T-004 再決定(建議)② 現在改成更新時間寫進網站設定。
- 本週新收錄取最新三則,若一週沒新貼文會顯示舊的:① 照現在(建議)② 只取 7 天內。

### 處理
- 超出範圍(全站樣式改到頁首頁尾):採納。範圍對照寫明收藏按鈕多陰影(照設計規範保留);頁尾連結固定 0.8125rem;MAN-01 加頁首頁尾改前改後截圖。
- 🔴 網址被補斜線:採納,第 14 步加 `autoSubfolderIndex: false`,新增 UI-12。
- 🔴 泡泡位置指錯主題:採納,改成 `v1-visual.html:130-138`。
- 🔴 關鍵字空白被吃:採納,第 8 步改成元件自己的值加 `v-model`,新增 ACT-12。
- 🔴 照做缺口:採納。① 新增 `formatUpdatedOn` 與 UNIT-13 ② 第 13 步寫明 `loading` class 與 6 顆 `circle.pt` ③ UI-10 寫死 375 一欄、768 兩欄、1280 三欄 ④ UNIT-04～12 補輸入與預期值。
- 🟡 接手畫面判斷不一致:採納,新增 `useListFilters`,頁首與列表頁共用。
- 🟡 換入口會再下載:使用者決定改成「每頁只帶自己需要的資料」(`pickListings` + 每個範圍一個資料鍵),加 `getCachedData`;新增 UI-11、ERR-06(換入口下載失敗顯示出錯畫面,AC-13 改成可自動測)。
- 🟡 自助刊登沒測:採納,卡片文字抽成 `shared/rules/listing-card.ts` 的 `describeListing`,新增 UNIT-14。
- 🟡 ERR-04 一定會過:採納,改成站內換頁到 `/abc`。
- ⚪ 全部採納:影響範圍改 `shared/rules/muse-fields.ts`;元件命名寫進實作清單;`toListingsStatus` 放 `shared/rules/listings-view.ts`;STATE-03 寫明 `builtAt` 加 48 小時;ERR-05 改 5 次取中位數;`headers.spec.ts` 加 `/course`;觀察元素加完重新觀察。
- STATE-01 不改成直接打開 `/space`:改成每頁只帶自己需要的資料後,從首頁點「找空間」就會下載找空間的資料,正好測得到載入中畫面。
- 🔴 小核對(獨立核對):處理段都有落實;補上 MAN-02、MAN-03 的對應。
- 使用者決定:資料改成每頁只帶自己需要的(做法一);首頁「本週新收錄」照現在取最新三則。

## 2026-12-13 改動審查
審的版本:tree:702b7da4cd7db68b894f97faa386838cccb6e8d2

### diff-blind-reviewer
結論:有一條需求不符(首頁讀不到資料時沒有「重新整理」按鈕),另外有跟需求無關的檔一起改進來;其他需求都找得到對應的程式。

🔴 必修
- [現在] 不符:需求 8 和 AC-13(讀不到資料要顯示出錯版 logo 加重新整理)。資料檔讀不到時打開首頁 `/`,「本週新收錄」那一區只會出現出錯 logo、「資料暫時讀不到」和一行說明,沒有重新整理按鈕。列表頁有這顆按鈕(`app/pages/[type]/index.vue:113-118`),首頁沒有。證據:`app/pages/index.vue:621-625`。建議:在首頁 `.state-error` 那段的 `<p class="t-tiny">…</p>` 後面,加上跟列表頁一樣的重新整理按鈕,script 補一個呼叫 `window.location.reload()` 的 `reload()`。(沒實際讓資料檔讀不到再開頁面確認,是照程式判斷的。)

🟡 建議
- [送出前] 多改:`.obsidian/` 底下四個檔和 `zz-shot.mjs`(臨時截圖腳本)都還沒加進版控,也對不到任何需求。建議:commit 時不要把這兩個加進去,或是直接刪掉。

⚪ 可略:範例資料多了 52 則(拿來測分批載入和篩選),`tests/e2e/listings.spec.ts` 改成只檢查「該有的在、被排除的不在」,常數表加了顏色和縣市分組,`base.css` 加了按鈕、標籤、輸入框這些共用樣式,都跟需求對得上。

需要你決定
- 首頁的「本週新收錄」拿全部刊登裡最新的三則(`shared/rules/listings-view.ts:13`),沒有限定 7 天內。① 照現在的做法,永遠顯示最新三則(建議) ② 只放 7 天內收錄的,一則都沒有就顯示空白提示
- AC-10(從詳情返回時停在原本的位置):詳情頁還沒做,測試點下卡片後其實是進到「找不到頁面」再按上一頁。① 接受目前的驗法,T-004 做詳情頁時再驗一次(建議) ② 這張單先把 AC-10 標成「待確認」

高風險改動(對得上需求,但請人工再看):全站共用的頁首 `AppHeader.vue`(新加選單、入口連結會帶篩選條件)和頁尾 `AppFooter.vue`(每一頁都會讀資料檔);`base.css` 加了全域樣式;`nuxt.config.ts` 加了 `autoSubfolderIndex: false`,影響所有頁面打包出來的檔名和網址。

已查證:11 條需求和驗收條件都逐條對過程式並用具體值推演(亂填網址參數被忽略、換入口帶條件不帶細項、地區空白顯示「地區未提」、頁尾 `2026-12-11T17:11:00Z` 顯示 `12/12 01:11`、資料讀不到時頁尾不顯示)。AC-15、AC-10 只看程式判斷不了。`plan/T-002-plan.md` 有改一行,這次沒看。

### diff-convention-reviewer
結論:有幾處不照專案慣例,大多是重複寫和寫死的值。沒踩到踩雷紀錄記過的坑,資安沒找到問題。`zz-shot.mjs` 是除錯殘留檔,送出前要處理。

🟡 建議
- [送出前] 根目錄 `zz-shot.mjs` 是一次性截圖腳本,不在 plan 清單裡(coding-rules「殘留」);`.obsidian/` 沒寫進 `.gitignore`,送出時要排除。
- [送出前] 「哪個入口才有細項篩選」寫在兩處,都寫死 `'space'`:`shared/rules/filter.ts:40`、`app/components/listing/ListingFilters.vue:18`。建議加常數或在 filter.ts 加 `filterSubtypes(type)`。
- [送出前] 「代碼查名稱」`X.find((c) => c.code === code)?.label` 散在 `shared/rules/filter.ts:67-70`、`shared/rules/listing-card.ts:24-36`、`ListingFilters.vue:52`;「網址參數是不是合法入口」在 `app/pages/[type]/index.vue:12,15` 和 `AppHeader.vue:20` 各一份。建議在 `shared/rules/` 加 `typeLabel`、`subtypeLabel`、`countyLabel`、`toListingType(value)`。
- [送出前] 首頁和卡片手拼網址:`app/pages/index.vue:52` `/course?cat=…`、`:64` `/course?new=1`、`ListingCard.vue:12` `'/p/' + listing.id`。建議首頁改用 `toListQuery`。
- [送出前] 「讀取中」「讀不到資料」的文字與結構首頁和列表頁各抄一份(`app/pages/index.vue:66-71`、`app/pages/[type]/index.vue:111-117`)。建議在 `app/components/common/` 加讀取狀態元件。
- [送出前] `shared/rules/listings-view.ts:8` 的 `LATEST_COUNT = 3` 應放 `shared/constants/listing.ts`,改名 `HOME_LATEST_COUNT`。
- [送出前] 寫死樣式數值:`base.css:107` 漸層色碼、`AppHeader.vue:256` `border-radius: 18px`、`app/pages/index.vue:126` `border-radius: 999px`,改用 `var(--pri), var(--accent)`、`var(--r-box)`、`var(--r-pill)`。
- [送出前] `.linkbtn` 寫兩份:`AppFooter.vue:32` 和 `base.css` 新加的;頁尾那份刪掉,只留字級。
- [送出前] 型別硬轉:`ListingFilters.vue:49` `as ListFilters['county']`(先比對 COUNTIES)、`shared/rules/filter.ts:91` `as CountyCode`(不需要)。
- [送出前] `app/pages/index.vue` 440 行、`AppHeader.vue` 336 行,超過 300 行警訊。建議拆出入口泡泡元件、頁首選單元件。

⚪ 可略:`useToday`、`useListFilters` 各一份「掛上後才切換」旗標;卡片「地區未提」沒沿用 `UNKNOWN_COUNTY.label`;`CategoryBlob.vue:34` 備用色寫死;間距有 10px、14px、28px 這類 token 外數字。

碰到 plan 影響範圍沒列的:`nuxt.config.ts` 的 `autoSubfolderIndex: false` 會改所有預先產生頁面的檔案位置(`scripts/csp-hash.mjs` 不受影響);`base.css` 全站 `:focus-visible` 與 `.btn`、`.chip`、`.badge`、`.input`、`.linkbtn` 會套到既有頁首頁尾。

需要你決定
- 類型、類別顏色用色碼寫在 `shared/constants/listing.ts`。① 留在常數檔,把重複的四組抽成一份色盤常數(建議) ② 改成 `tokens.css` 變數,常數只存變數名稱。
- 詳情頁網址 `/p/<id>`:① 先手拼,T-004 再補 `listingPath(id)`(建議) ② 這張就先加。

建議補進專案知識:爆炸半徑——`base.css` 共用元件樣式全站生效;潛規則——`autoSubfolderIndex: false` 不能拿掉,拿掉後 wrangler 會把 `/course` 轉到 `/course/`。

已查證:`app/` 用到 `shared/` 都有明寫 import,沒有靠自動引入偷用 `server/`、`tools/`;`shared/` 只引用 `shared/`;資安(`v-html`、資料來的網址、外連、金鑰、新套件、CI)沒找到問題。

### arch-reviewer
結論:結構沒變亂。引用方向都對,跟技術設計也對得上。有兩個檔案超過 300 行警訊,還有一個上限數字放錯層。沒有必修項目。

🟡 建議
- 首頁 440 行(大多是樣式),建議拆成 `app/components/home/EntryGrid.vue`、`LatestList.vue`。
- 頁首 223 → 336 行,建議把選單搬到 `app/components/layout/HeaderMenu.vue`。
- `shared/rules/listings-view.ts:8` `LATEST_COUNT = 3` 搬到 `shared/constants/listing.ts` 的 `HOME_LATEST_COUNT`。

⚪ 可略:頁首不在列表頁時用 `'course'` 當備用值白算一次條件;`zz-shot.mjs` 送出前排除。

需要你決定
- 列表頁滑到底自動載入(IntersectionObserver + 依網址記筆數)寫在頁面裡。① 抽成 `app/composables/useInfiniteList.ts`(建議) ② 留在頁面,架構文件註明只有一頁用的可以留。

建議更新架構文件:「新東西放哪」補一列瀏覽器捲動行為放哪;「長太大的警訊」註明 300 行包不包含 `<style>`。

已查證:沒有 app 引用 server 或 tools,沒有 shared 引用 app;規則之間單向引用(listings-view、listing-card → filter → date);接口與 tech-v1 一致。lint 在審查環境因 Node 版本跑不起來(主對話用正確版本跑過,通過)。

### 處理
- 🔴 首頁少重新整理按鈕:採納,讀取狀態抽成 `app/components/common/ListingsState.vue`,首頁也帶按鈕;加 ERR-07。
- 🟡 細項入口寫死 `'space'`、代碼查名稱、合法入口判斷各寫一份:採納,收進 `shared/constants/listing.ts`、`shared/rules/`。
- 🟡 首頁手拼列表網址:採納,改用 `toListQuery`。
- 🟡 讀取中／讀不到資料各抄一份:採納,同 🔴。
- 🟡 `LATEST_COUNT`:採納,改 `HOME_LATEST_COUNT` 放常數檔。
- 🟡 寫死樣式數值、`.linkbtn` 兩份、型別硬轉:採納。
- 🟡 首頁、頁首超過 300 行:採納,拆 `app/components/home/EntryGrid.vue`、`LatestList.vue`、`app/components/layout/HeaderMenu.vue`。
- 🟡 `.obsidian/`、`zz-shot.mjs`:commit 時排除,`zz-shot.mjs` 由使用者刪(刪除指令被權限擋)。
- 使用者決定:首頁最新三則照舊(plan 審查已定);AC-10 接受目前驗法,T-004 做詳情頁時再驗;顏色留常數檔,重複四組合成一份色盤;`/p/編號` 等 T-004 補 `listingPath`;滑到底載入抽成 `app/composables/useInfiniteList.ts`。
- ⚪ 可略項目:不改。
- 建議補進專案知識(爆炸半徑 `base.css`、潛規則 `autoSubfolderIndex`、架構文件兩處):留到 S8 寫回時問。

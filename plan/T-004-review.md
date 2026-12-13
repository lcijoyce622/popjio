# T-004 審查紀錄

## 2026-12-13 plan 審查
審的版本:plan(當時還沒有程式)

### plan-reviewer
結論:修正後可做。方向和範圍都對,但有三處照寫會做壞:列表頁打包時拿不到資料,所以不會產生任何詳情頁;已下架判斷的放法沒定;離站提醒彈窗的接線沒寫清楚。另外有一條測試的預期本身是錯的。

🔴 必修(不改會出錯)
- [現在] 作法 13 寫的兩種登記詳情頁網址方式都拿不到資料,結果一頁詳情都不會產生,測試 STATE-02 會掛。列表頁沒有等資料讀完(`useListings` 回的也不是能等的東西);伺服器端打包時,資料要等到 `onServerPrefetch` 才讀回來,所以在 setup 當下 `file.value` 是空的。`watchEffect` 在伺服器端也只會在 setup 當下跑一次。證據:`app/pages/[type]/index.vue:24`、`node_modules/nuxt/dist/app/composables/asyncData.js:114-116`(已確認)。建議:plan 和實作清單第 13 步,從「watchEffect 或 await 之後呼叫,擇一」改成「setup 裡先取 `const nuxtApp = useNuxtApp()`;`if (import.meta.prerender) onServerPrefetch(async () => { await <useListings 回傳的讀取 Promise>; if (file.value) nuxtApp.runWithContext(() => prerenderRoutes(...)) })`」。`useListings` 要多回傳一個讀取 Promise,欄位名稱要寫死。另一種做法是由 `server/routes/data/listings.json.ts` 在打包時加 `x-nitro-prerender` 回應標頭(推測可行)。兩種擇一寫死。
- [現在] 作法 10 判斷「已下架」的位置寫「放在 watchEffect 或 await 讀完後」,要實作者自己挑,而且 await 這條走不通:`useListing` 照 `useListings` 寫,回的不是能等的東西。直接打開沒產生的網址時,畫面是先空、資料後到。證據:`app/composables/useListings.ts:5-24`(已確認)。建議:改成「`watch(status, (s) => { if (s === 'missing') showError(createError({ statusCode: 404, statusMessage: '這則已下架', fatal: true })) }, { immediate: true })`」。
- [現在] 離站提醒彈窗的接線沒定。作法 8 寫「emit 或函式 prop 擇一」;作法 14 把 `<dialog>` 放在聯絡區元件,但它的 props 只有 `links`、`account`,拿不到提醒的開關狀態和確認、取消。嵌入區的「直接到 Threads 看原貼文」也沒說怎麼把按鈕元素傳上去,關窗後焦點才回得去(AC-7)。證據:brief 第 8、14 步。建議:改成「詳情頁持有 `useLeaveConfirm()`;嵌入區和聯絡區都 emit `leave(url, event.currentTarget)`;彈窗由頁面畫,props 是 `open`,emit `confirm`／`cancel`」。要不要拆成新元件也寫死。
- [現在] 嵌入區內「在 Threads 查看」連結的網址來源沒寫(是原始的貼文網址,還是 `contactLinks().post`),也沒加新分頁開啟。嵌入還在載入或載不出來時,這條連結還在頁面上,AC-11、ERR-04 會抓到,也違反需求 5「連結只由檢查過的值組出」。證據:brief 第 7、8 步(已確認)。建議:第 8 步 props 改成「`permalink` 傳 `contactLinks(listing).post`,值是 `null` 時不畫嵌入」;第 7 步那條連結加 `target="_blank" rel="noopener noreferrer"`。
- [現在] ACT-06 第 2 步的預期錯了。用網址列直接開 `/p/SAMPLE05` 是整頁重新載入,這時瀏覽器沒有站內的上一頁(`history.state.back` 是 `null`),照作法 16 會走 `clearError({ redirect: '/' })` 到首頁,不會回 `/course`。證據:`node_modules/vue-router/dist/vue-router.esm-browser.js:997-1003`(已確認)。建議:ACT-06 第 2 步的預期,從「回到 `/course`」改成「網址 `/`」。
- [現在] ACT-02 寫「`page.clock` 快轉或實際計時」,要實作者自己選。建議:改成「實際計時;7 秒時斷言 `toBeHidden`,`toBeVisible` 設 `timeout: 2000`」。
- [現在] UI-04 寫帳號名稱 `sample.model`、判斷是「文字全等」,但 brief 第 14 步畫成 `@sample.model`,兩邊對不上。建議:UI-04 的預期改成「`@sample.model`」。

🟡 建議
- [送出前] ACT-08 預期焦點從最後一顆按 Tab 會繞回「先不要」。Chrome 內建的 `<dialog>` 不會把焦點鎖在框內,Tab 會跑到瀏覽器本身(推測)。建議:第 3 步改成「Shift+Tab 到「先不要」;再按 Tab,焦點不會落在 `main` 裡對話框以外的元素」。
- [送出前] ERR-02 用主控台錯誤數為 0 當判斷,但擋掉的 `embed.js` 會在主控台留下「Failed to load resource」(推測),測試會誤報。建議:判斷改成「`pageerror` 數為 0」,或主控台錯誤先排除含 `Failed to load resource` 的訊息。
- [送出前] 有兩條路徑沒有測試:自助刊登有 Threads 帳號時主按鈕改成「到對方的 Threads 聯絡」(brief 第 14 步),以及嵌入載不出來時「直接到 Threads 看原貼文」也要先跳提醒(需求 7)。建議:UI-03 加「主按鈕文字全等「到對方的 Threads 聯絡」、沒有「對方的 Threads」」;ACT-02 加第 4 步「按「直接到 Threads 看原貼文」→ 出現提醒」。
- [送出前] 檢舉入口只測了「沒設定時不顯示」,「有設定才畫、只接受 `https://`」寫在頁面裡、沒有測試。建議:這段判斷搬到 `shared/rules/links.ts`(例如 `reportLink(url): string | null`),UNIT-02 補空字串、`http://`、`https://` 三組資料。

⚪ 可略:提醒狀態多了 `missing`,而共用的狀態元件只吃 `loading`、`ready`、`empty`、`error`,傳狀態給它時要先篩掉 `missing`;`<a class="btn">` 可能要去底線;滑鼠中鍵點連結會繞過提醒;plan 的 ACT-07／08 跟 `list.spec.ts` 裡的 ACT-08 編號撞名;`listing-card.ts:30` 實際在第 31 行;brief 第 2 步多一個 `account` 欄位,plan 沒寫;設計稿在找空間、有人想學兩種類型把費用欄叫「月租」「預算」,單上寫「費用」,照單做;已下架的文字照單上的「這則已下架」,跟設計稿「這則已經下架或到期了」不同。

驗收條件對照:AC-1～AC-13 都對到作法與測試;AC-7 嵌入區那顆按鈕的焦點回復、AC-11 嵌入區連結與檢舉連結沒涵蓋;AC-9 的 ACT-06 第 2 步預期錯。

需要你決定
- 已下架頁的按鈕:① 改照設計稿叫「看其他內容」,一律回首頁(建議) ② 維持「回列表」,沒有上一頁時回首頁。
- 檢舉入口跟 AC-11「外部連結只有三種格式」衝突:① 維持一個網址 `formUrlReport`,AC-11 補一句「設定提供的表單網址除外」(建議) ② 拆成下架、檢舉兩個設定,詳情頁出兩個入口。

### 處理
- 🔴 七項、🟡 四項:採納(使用者決定全部照改,2026-12-13),改在 plan 作法 6、7、8、10、13、14、16、17 與測試 UNIT-02、UI-03、UI-04、UI-06、ACT-02、ACT-06、ACT-10、ERR-02
- ⚪:採納「狀態元件只收 loading／error」「`a.btn` 去底線」「測試編號撞名」「行號」「`account` 欄位」;中鍵點擊繞過提醒寫進 plan 工程面「不做」;費用欄名稱與已下架文字照單
- 已下架頁按鈕:改「看其他內容」一律回首頁(改單需求 9,使用者同意)
- 檢舉入口與 AC-11:AC-11 補「設定提供的表單網址除外」(改單,使用者同意)

## 2026-12-13 改動審查
審的版本:tree:b837eb5a7d5da2c80afb4b8811950597aaff5939

### diff-blind-reviewer
結論:需求都有做到;有一處需求以外的小改動,另有一處要你決定。

🟡 建議
- [送出前] 多改:`.gitignore` 多加了一行 `.obsidian/`,跟這張單的需求都無關。證據:/Users/joyce/code/popjio/.gitignore:13。建議:拿掉這一行,或改放到別的 commit。

⚪ 可略:欄位順序是「費用」排在「收錄日」前面(shared/rules/detail.ts:29-34),需求列的順序剛好相反,但需求沒說要照順序;打開 `/p/`(後面沒有編號)會顯示「這則已下架」,而不是「找不到這個頁面」(app/error.vue:11)。

需要你決定
- 嵌入載入中的這段時間(最多 8 秒),框裡會先出現官方的「在 Threads 查看」連結。點它會直接開新分頁,不會先跳離站提醒(app/composables/useThreadsEmbed.ts:34-38)。需求 4 已經承認「框內連結攔不到」,所以多半算在可以接受的範圍內:① 保留(建議)② 改成載入中先把這個連結藏起來。
- 打包時讀資料改成「只讀一次」:新增 server/services/prerender-once.ts,並把 server/routes/data/listings.json.ts 整段包起來。單上沒有這條需求,但它是為了讓詳情頁能一頁一頁打包出來,而且踩雷紀錄也寫明要在這張單做:① 保留(建議)② 拆到另一張單。

高風險改動(對得上需求,但請人工再看):打包時改成只讀一次試算表,讀失敗的結果也會沿用到打包結束;`useListings` 多回傳一個可以等待的值;卡片連結改由 `listingPath` 組出,編號會先編碼;新增的 app/error.vue 接手整個網站所有錯誤。

已查證:需求 1～11 和 9-1 都在程式裡對過,沒有漏做;單元測試實際跑過全部通過;頁面上的驗收(AC-3、AC-4、AC-13)依規定沒有啟動服務,只看了程式邏輯。

### diff-convention-reviewer
結論:大致照專案慣例寫,沒有踩到已知的坑,也沒有資安問題;不照慣例的地方主要有兩類:幾處邏輯重複寫了一份,以及幾處寫死的路徑和色碼。

🟡 建議(不照慣例,但不會壞)
- [送出前] `describeDetail` 自己又算了一次地區文字、類型文字和 `source === 'self'`,這些 `describeListing` 都已經算好。證據:shared/rules/detail.ts:25、27、37、42-44;listing-card.ts:40、49-50、58。建議:開頭 `const card = describeListing(listing, today)`,地區用 `card.place`、`isSelf` 用 `card.isSelf`、`badges` 用 `card.badges`,類型拿 `card.badges` 裡 kind 為 'type' 的那一項或匯出 `typeText` 共用。
- [送出前] 標籤列整段複製卡片寫法。證據:DetailFields.vue:9-18;ListingCard.vue:26-33。建議:新增 `app/components/listing/ListingBadges.vue`(prop `badges: CardBadge[]`),兩邊都改用它。
- [送出前] 錯誤頁的「資料暫時讀不到」整塊跟 ListingsState 錯誤畫面重複。證據:app/error.vue:31-35、41、57-70;ListingsState.vue:6-8、14-17、21-34。建議:`kind === 'error'` 時直接放 `<CommonListingsState status="error" loading-label="" />`。
- [送出前] 錯誤頁用寫死的 `'/p/'` 判斷詳情頁。證據:app/error.vue:11;links.ts:12-14。建議:links.ts 加 `isListingPath(path)`,跟 `listingPath` 共用同一個前綴常數。
- [送出前] `https://www.threads.com/@` 寫了兩份。證據:links.ts:22、permalink.ts:27。建議:permalink.ts 匯出 `threadsProfileUrl(account)` 或常數 `THREADS_ORIGIN`,links.ts 改用。
- [送出前] 警示三角形圖示和 `.wt` 標題樣式在兩個元件各貼一份。證據:DetailLeaveDialog.vue:31-42、83-96;DetailScamNotice.vue:5-16、45-57。建議:新增 `app/components/common/WarnIcon.vue`。
- [送出前] 色碼不在全站變數:`#d48800`(兩處)、`#6b5200`、`#e2c6cf`、`#111`。證據:DetailScamNotice.vue:56、70;DetailLeaveDialog.vue:94;DetailEmbed.vue:46;DetailSelfPost.vue:24。建議:tokens.css 加 `--warn-icon: #d48800`;`#6b5200` 改 `--warn-ink` 或 `--warn-title`;`#111` 改 `--ink`;`#e2c6cf` 拿掉或改 `--line`。
- [送出前] list.spec.ts ACT-08 自己寫攔截 Threads,沒用 helpers。證據:tests/e2e/list.spec.ts:518-520。建議:改成 `await mockThreads(page)`。

⚪ 可略:`[id].vue:122-124` 的 `.report .linkbtn` 底線跟 base.css 重複;`useListing` 與 `useListings` 寫法相近;幾處 `as` 沒寫理由;`statusMessage: '這則已下架'` 沒被錯誤頁用到;零散的圓角與間距照 mockup 刻。

需要你決定
- 詐騙警語字級寫死 0.8125／0.9375／0.875rem,沒用 `t-*`(設計規範 `.warn` 本身也這樣寫):① 維持照設計規範(建議) ② 改用最接近的 `t-body`／`t-dialog`。

建議補進專案知識:爆炸半徑「改 `listingPath` 前綴連動 `app/error.vue`」;潛規則「點進詳情頁的 e2e 都要先攔 Threads」。

已查證:沒有 v-html／innerHTML,外連都有 noopener,聯絡連結由檢查過的值組出,檢舉網址只收 https,沒有新套件、沒動 CI;plan 影響範圍外的改動沒有。

### arch-reviewer
結論:結構沒有變亂。每個檔都放在對的層,引用方向沒有違規(自動引入也一起看過了),也沒有模組互相引用。有兩處建議調整位置,另外技術設計的模組表還沒補上這次新增的部分。

🟡 建議
- 「聯絡區哪個按鈕當主按鈕」這條規則寫在元件裡,沒有放到規則層。證據:app/components/detail/DetailContact.vue:13-19。建議:links.ts 加 `contactButtons(links)`,回傳 `{ main: { href, kind: 'post' | 'threads' } | null; threads; ig }`,元件直接用;補進技術設計共用接口段並加單元測試。
- 技術設計「模組」表沒補錯誤頁與打包只讀一次兩個模組。證據:app/error.vue、server/services/prerender-once.ts;docs/tech-v1.md:50-65。建議:模組表加兩列。

需要你決定
- 詳情頁要打包哪些網址由列表頁登記(app/pages/[type]/index.vue:29-40),列表頁改名或不打包時詳情頁會整批消失卻不報錯:① 維持,架構文件註明並指出 detail.spec.ts「每則都有頁」測試守這件事(建議) ② 搬到專門的組合函式。

建議更新架構文件:「新東西放哪」加全站錯誤頁 `app/error.vue`;`server/services/` 補「打包期間的快取或只執行一次」;維持①時註明「哪些頁面要打包,由列表頁在打包時登記」。

已查證:頁面、元件、組合函式只用到規則、常數、型別;`shared/` 新檔沒碰網路、儲存、設定;`server/` 只引用自己的服務和 `shared/`;`app/` 沒引用 `server/`、`tools/`。ESLint 試跑時載入設定失敗,lint 沒驗到(主對話的 `npm run check` 已跑過 lint 並通過)。

### 處理
- 需求盲審 `.gitignore`:不改,開工時使用者決定。
- 需求盲審「嵌入載入中的官方連結」:保留(使用者決定照建議)。
- 需求盲審「打包只讀一次」:保留,交接時排進這張。
- 慣例審 🟡 全部、⚪ 的重複底線與 `as` 理由:採納(使用者決定全部照改),交實作 agent 照審查寫的改法修。
- 慣例審「詐騙警語字級」:維持照設計規範(使用者決定)。
- 架構審 🟡 兩條:採納;「列表頁登記詳情網址」維持,在架構文件註明(使用者決定)。


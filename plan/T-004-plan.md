---
ticket: T-004
status: done
size: 大
mode: 陪跑
branch: feat/T-004-detail-contact
verified: tree:c3ec3cddc30249750cfdc783ff3f065fc8493778
updated: 2026-12-13
---

# T-004 plan:詳情與聯絡

對應的單:T-004(單放在個人資料夾,跑 `python3 ~/code/ai-config/hooks/scripts/card_location.py` 找)。需求、驗收條件、規格檢查都在單上,這裡只寫工程的部分。實作清單:`.git/task/T-004/brief.md`。

## 契約(工程面)

- 完成條件:單上的驗收條件全部通過,加上 `npm run check`、`npm run test:unit`、`npm run test:e2e` 全過;`tests/e2e/list.spec.ts` 的 ACT-08 從 `test.fixme` 改回 `test`,CPU 調慢 4 倍也通過;打包期間試算表只讀一次(打包輸出的讀取摘要只出現一次)。
- 不做(工程面):不做收藏與分享按鈕(T-005);不做說明頁與免責頁內容(T-006,詳情頁只連到 `/disclaimer`);不送統計事件(T-008);不改列表頁篩選與卡片的樣式;不改試算表欄位與 `listings.json` 的格式;不改 CSP(`public/_headers` 已允許 Threads 兩個網域的程式與小視窗);不改 `useInfiniteList` 的筆數記憶方式;滑鼠中鍵或 Ctrl／Cmd 點聯絡按鈕直接開新分頁、不跳提醒(瀏覽器的行為,不攔)。
- 分流:大(新頁面與新流程、共用函式 `listingPath`、改打包讀資料的伺服器路由、全站錯誤頁)。

## 上游對照

- 技術設計「工作拆分」T-004:
  - 詳情頁 → 作法 10、11
  - 嵌入元件(試做 2)→ 作法 7、12
  - 聯絡區 → 作法 1、8、14
  - 警語 → 作法 15
  - 離站提醒 → 作法 3、9、14
  - 404 → 作法 16
- 要先試做:試做 2 已做(2026-12-13,`sandbox/embed-proto.html`):官方 `embed.js` 只載一次,換頁後呼叫 `window.instgrm.Embeds.process()` 重新掃描,換頁五次都顯示;以「程式插入的小視窗高度大於 0」判定顯示,擋網路 8 秒判定失敗;程式沒下載成功時要移掉標籤重抓。結果已寫回技術設計「要先試做」與決策紀錄。
- 架構:規則放 `shared/rules/`(`links.ts`、`detail.ts`、`leave-confirm.ts`),常數放 `shared/constants/`(`detail.ts`、`storage.ts`),讀資料與瀏覽器行為放 `app/composables/`(`useListing.ts`、`useThreadsEmbed.ts`、`useLeaveConfirm.ts`),畫面區塊放 `app/components/detail/`,頁面 `app/pages/p/[id].vue`,全站錯誤頁 `app/error.vue`,打包只讀一次放 `server/services/prerender-once.ts`。
- 畫面:`design/mockups/v1-visual.html:426-500`(詳情、離站提醒)、`:209-232`(警語、嵌入框)、`:279-283`(嵌入載不出來);`v1-desktop.html` 詳情段;單上列的五張圖。沿用 `.btn`、`.btn.primary`、`.linkbtn`、`.badge`、`.notice` 與 token `--warn-bg`、`--warn-line`、`--warn-ink`、`--warn-title`;沿用元件 `CommonPopjioSad`、`CommonPopjioLoading`、`CommonListingsState`。不新增 token。

## 作法

1. `shared/rules/links.ts`(新)｜`listingPath(id)`、`contactLinks(listing)`｜`listingPath` 回 `/p/` + `encodeURIComponent(id)`;`contactLinks` 回 `{ post, threads, ig }`,每項都重新檢查:`post` 用 `parsePermalink(listing.permalink).url`,`threads` 用 `normalizeAccount` 過了才組 `https://www.threads.com/@<帳號>`,`ig` 同樣組 `https://www.instagram.com/<帳號>/`;沒有或不合格的項目回 `null`;`reportLink(url)`:去前後空白後以 `https://` 開頭才回原值,否則 `null`｜沿用 `shared/rules/permalink.ts:13`、`shared/rules/account.ts:4`｜UNIT-01、UNIT-02、ERR-04
2. `shared/rules/detail.ts`(新)｜`describeDetail(listing, today)`｜回 `{ badges, infoTags, ago, fee, isSelf, account }`;`badges` 用 `describeListing` 的標籤(新、類型、補習班／學校、類別);`infoTags` 依序地區、來源(「整理自 Threads」／「自助刊登」);`ago` 幾天前收錄(卡片右下角小字);`fee` 有寫才有值(使用者決定的卡片排法,2026-12-13)｜沿用 `shared/rules/listing-card.ts:31`｜UNIT-03、UI-01、UI-02
3. `shared/rules/leave-confirm.ts`(新)｜`needsLeaveConfirm(lastConfirmedOn, today)`｜`lastConfirmedOn !== today` 回 `true`;`lastConfirmedOn` 是 `null` 也回 `true`｜新寫,放規則層｜UNIT-04
4. `shared/constants/detail.ts`(新)、`shared/constants/storage.ts`(新)｜`EMBED_TIMEOUT_MS = 8000`、`THREADS_EMBED_SCRIPT = 'https://www.threads.com/embed.js'`、`STORAGE_KEYS = { leaveConfirmedOn: 'popjio:leave-confirmed-on' }`｜沿用 `shared/constants/listing.ts` 的常數寫法｜—
5. `shared/rules/listings-view.ts`｜新增 `pickListing(file, id)`、`toListingStatus(...)`｜`pickListing` 回 `{ builtAt, item }`(`item` 找不到為 `null`);`toListingStatus` 回 `'loading' | 'ready' | 'missing' | 'error'`｜沿用同檔 `pickListings`、`toListingsStatus`｜UNIT-05
6. `app/composables/useListing.ts`(新)｜`useListing(id)`｜`useAsyncData('listing:' + id, $fetch('/data/listings.json'), { transform: pickListing, getCachedData 同 useListings })`,回 `{ status, listing, builtAt }`;詳情頁的打包結果只帶這一則。`app/composables/useListings.ts` 同時多回一個 `loaded`(`useAsyncData` 的回傳值本身,可以 `await`),給作法 13 用｜沿用 `app/composables/useListings.ts:5-24`｜STATE-01、UI-09
7. 【難】`app/composables/useThreadsEmbed.ts`(新)｜`useThreadsEmbed(container, permalink)`｜狀態 `'loading' | 'shown' | 'failed'`;掛上時放入 `blockquote.text-post-media`(裡面一條 `<a target="_blank" rel="noopener noreferrer">` 指向傳入的 `permalink`),`embed.js` 沒載過(或沒載成功)就移掉舊標籤重新加,已載過就呼叫 `window.instgrm.Embeds.process()`;每 200 毫秒看容器內 `iframe` 的高度,大於 0 → `shown`,超過 `EMBED_TIMEOUT_MS` → `failed`;`reload()` 回到 `loading` 重來;卸載時清計時器｜沿用試做 `sandbox/embed-proto.html`｜ACT-01、ACT-02、ERR-01、ERR-02
8. `app/components/detail/DetailEmbed.vue`(新)｜嵌入區｜props `permalink`(頁面傳 `contactLinks(listing).post`,值是 `null` 時頁面不畫嵌入區)、`excerpt`;emit `leave(url, el)`;上方固定一行警語;`loading`／`shown` 時顯示嵌入容器;`failed` 時只把這一塊換成說明 + `excerpt` +「重新載入」+「直接到 Threads 看原貼文」(按下 emit `leave(permalink, event.currentTarget)`)｜沿用 `design/mockups/v1-visual.html:279-283`、`:430`｜UI-01、ERR-01
9. `app/composables/useLeaveConfirm.ts`(新)｜`useLeaveConfirm()`｜狀態 `'closed' | 'open'`;`request(url, trigger)`:今天確認過就 `window.open(url, '_blank', 'noopener,noreferrer')`,沒有就記下網址與按鈕、狀態改 `open`;`confirm()`:寫入今天的台北日期、開新分頁、關閉、焦點回按鈕;`cancel()`:關閉、焦點回按鈕;讀寫瀏覽器儲存失敗時當作今天沒確認過,不丟錯｜沿用 `shared/rules/date.ts:14` `toTaipeiDate`、作法 3｜ACT-03、ACT-04、ACT-05、ERR-03
10. `app/pages/p/[id].vue`(新)｜詳情頁｜`useListing(id)`;`loading` → `CommonPopjioLoading`;`error` → `CommonListingsState`;`missing` → `watch(status, (s) => { if (s === 'missing') showError(createError({ statusCode: 404, statusMessage: '這則已下架', fatal: true })) }, { immediate: true })`;傳給 `CommonListingsState` 的狀態只有 `loading`、`error` 兩種;頁面持有 `useLeaveConfirm()`,接嵌入區與聯絡區的 `leave` 事件,畫 `DetailLeaveDialog`;`ready` → 頂列(回列表、標題「刊登內容」)+ 欄位 + 嵌入或自助說明 + 聯絡區 + 警語 + 檢舉;`useHead` 加 `meta name="robots" content="noindex, nofollow"`,標題「<類型> 刊登內容」｜沿用 `app/pages/[type]/index.vue:15-30` 的讀資料與 404 寫法｜UI-01、UI-02、UI-08、ERR-05
11. `app/components/detail/DetailFields.vue`(新)｜卡片上方｜標籤一列(`ListingBadges` + 白底細框的資訊標籤 `.badge.info`),費用單獨一行(`--ink`、粗體、1.125rem);頁面用 `section.post-card` 把它和嵌入／自助說明包成一張卡片,聯絡區接在卡片下面｜沿用 `ListingBadges.vue`、token `--card`、`--r-card`、`--sh-card`｜UI-01、UI-02
12. `app/components/detail/DetailSelfPost.vue`(新)｜自助刊登說明｜顯示 `excerpt` 純文字、「自助刊登」標示與一句「這則是刊登者本人填寫、經審核後上架的文字,本站沒有查證內容。」;不載入嵌入程式｜沿用 `v1-visual.html:721-722` 的文字｜UI-03
13. `app/pages/[type]/index.vue`｜打包時登記詳情頁網址｜setup 裡先取 `const nuxtApp = useNuxtApp()`;`if (import.meta.prerender) onServerPrefetch(async () => { await loaded; if (file.value) nuxtApp.runWithContext(() => prerenderRoutes(file.value.items.map((i) => listingPath(i.id)))) })`(打包時資料要到 `onServerPrefetch` 才讀回來,setup 當下拿不到)｜Nuxt 內建 `prerenderRoutes`、`onServerPrefetch`｜STATE-02
14. `app/components/detail/DetailContact.vue`(新)、`app/components/detail/DetailLeaveDialog.vue`(新)｜聯絡區與離站提醒｜聯絡區:帳號名稱 `@<帳號>`;三個 `<a target="_blank" rel="noopener noreferrer">`(看原貼文為 `.btn.primary`,對方的 Threads、對方的 IG 為 `.btn`),`href` 只來自 `contactLinks`,值是 `null` 的不畫;點擊時 `preventDefault` 後 emit `leave(href, event.currentTarget)`;`.btn` 用在 `<a>` 上加 `text-decoration: none`。彈窗元件:props `open: boolean`,emit `confirm`、`cancel`;用原生 `<dialog>`,`open` 變 `true` 時 `showModal()` 並把焦點放「我知道了,前往」,Esc(`cancel` 事件)`preventDefault` 後 emit `cancel`｜沿用 `v1-visual.html:483-494` 文字與排法｜UI-04、ACT-03～05、ERR-04
15. `app/components/detail/DetailScamNotice.vue`(新)｜詐騙警語｜標題「小心詐騙,聯絡前先看」+ 五點 + 「本站只整理公開貼文的連結……」+ `NuxtLink to="/disclaimer"`「看完整免責聲明」｜沿用 `v1-visual.html:209-215`、`:441`,token `--warn-*`｜UI-05
16. `app/error.vue`(新)｜全站錯誤頁｜包在 `NuxtLayout` 裡;404 且路徑以 `/p/` 開頭 →「這則已下架」+ 按鈕「看其他內容」(`clearError({ redirect: '/' })`);其他 404 →「找不到這個頁面」+「回首頁」(`clearError({ redirect: '/' })`);非 404 →「資料暫時讀不到」+「重新整理」;三種都用 `CommonPopjioSad`｜沿用 `app/components/common/ListingsState.vue:12-17`｜UI-06、UI-07、ACT-06
17. 檢舉入口｜`nuxt.config.ts` 的 `runtimeConfig.public.formUrlReport: ''`;詳情頁 `reportLink(formUrlReport)` 有值才畫 `.linkbtn`「檢舉／這是我的貼文,申請下架」,新分頁開啟｜沿用 `nuxt.config.ts` 的 `runtimeConfig` 寫法｜UI-08
18. `server/services/prerender-once.ts`(新)、`server/routes/data/listings.json.ts`｜打包期間只讀一次｜`prerenderOnce(key, fn)`:`import.meta.prerender` 時同一個 key 回同一個 Promise(失敗也重用,打包照樣失敗),否則每次呼叫 `fn`;路由把「讀試算表 + 產生資料檔 + 寫摘要」整段包進去｜新寫,放 `server/services/`｜UNIT-06、STATE-03
19. `app/components/listing/ListingCard.vue`｜卡片連結｜`:to="'/p/' + listing.id"` → `:to="listingPath(listing.id)"`｜作法 1｜REG-01
20. `tests/e2e/list.spec.ts`｜ACT-08｜`test.fixme` → `test`,新增一條同樣步驟、開頭用 CDP `Emulation.setCPUThrottlingRate { rate: 4 }`;拿掉註解裡「詳情頁還沒做」｜沿用同檔 `:118-133`｜ACT-07
21. 文件｜`app/README.md`、`server/README.md`、`shared/README.md`、`tests/README.md` 補新檔;`docs/tech-v1.md` 共用接口段補 `listingPath`、`contactLinks`、`describeDetail`、`useListing`、`useThreadsEmbed`、`useLeaveConfirm`;`docs/pitfalls.md`「打包時每一頁都讀一次試算表」補「已改(T-004)」｜—｜—

## 範圍對照

- AC-1、AC-3、AC-4:作法 6、7、8、10;AC-2:作法 12;AC-5～AC-8:作法 1、3、9、14;AC-9、AC-9-1:作法 10、16;AC-10:作法 10;AC-11:作法 1、7、8、14、17;AC-12:已完成(試做 2);AC-13:作法 13、19、20。
- 需求 6 警語:作法 15;需求 8 檢舉:作法 17;單外的交接事項:作法 18(打包只讀一次)、作法 19(`listingPath`)。
- 會不會改到需求以外的行為:會改到三處,都避不開。卡片連結的組法(結果相同,作法 19);打包產生的頁面變多(作法 13);打包讀資料改成只讀一次(作法 18,開發模式照舊每次重讀)。

## 影響範圍

- 工具查到的:專案設定 `impact.tool` 是 `none`,改用搜尋。
  - `listingPath` 取代的手拼連結只有 `app/components/listing/ListingCard.vue:19`。
  - `/data/listings.json` 的使用端:`app/composables/useListings.ts:8`、`tests/e2e/listings.spec.ts`、`tests/e2e/home.spec.ts`(每頁只帶需要的資料)。
  - `nitro.prerender.routes` 只在 `nuxt.config.ts:21`。
  - 寫死舊錯誤頁的既有測試:`tests/e2e/list.spec.ts` ERR-04 斷言內建錯誤頁的「404」字樣(實作時才發現,已改)。
- 人工補的:
  - 新增 `app/error.vue` 會接手所有 404;`app/pages/[type]/index.vue:21` 的 `createError` 改由它顯示,`/abc` 也會走這頁。
  - 打包頁數變多會讓 `scripts/csp-hash.mjs` 掃更多 HTML,要確認它掃得到 `p/*.html`。
  - `home.spec.ts` 的「每頁只帶需要的資料」會檢查 payload,詳情頁的 payload 只能帶一則。
  - 踩雷紀錄「`/course` 被轉到 `/course/`」:`autoSubfolderIndex: false` 不動,詳情頁存成 `p/<id>.html`。

## 作法選擇

- 打包期間只讀一次試算表:只有一種做法:在打包期間把第一次讀到的結果留著重複用;開發模式照舊每次重讀(改了試算表重新整理就看得到)。
- 詳情頁要產生哪些網址:只有一種做法:列表頁打包時順便登記自己那一類每一則的詳情網址(Nuxt 的 `prerenderRoutes`)。篩掉:從頁面連結自動爬(列表一次只畫 20 張卡,爬不到後面的)、打包前另外讀一次試算表列出編號(又多讀一次)。
- 已下架與打錯網址:只有一種做法:共用一個錯誤頁,網址是 `/p/...` 時顯示「這則已下架 + 看其他內容(回首頁)」,其他顯示「找不到這個頁面 + 回首頁」;部署設定已經會把不存在的網址交給 404 頁。
- 嵌入:照試做 2,用官方嵌入程式。不採用:直接放貼文嵌入頁當小視窗(高度要自己猜,長貼文會被切掉或留白)。
- 離站提醒的彈窗:用瀏覽器內建的對話框(`<dialog>`),Esc 與背後不能點由瀏覽器處理;詳情頁持有提醒的狀態,嵌入區、聯絡區只回報「要去哪、哪顆按鈕」。不採用:自己刻遮罩和焦點循環(要多寫鍵盤處理,容易漏)。

## 階段紀錄

- S1 開工:`.obsidian/` 加進 `.gitignore`(使用者決定);從 `dev` 切 `feat/T-004-detail-contact`;大改動,陪跑。
- S2 釐清:契約如上;單補 AC-13(返回停在原位,使用者同意);檢舉／下架表單網址沒設定時不顯示入口(使用者決定,2026-12-13)。
- S3 plan:試做 2 通過並寫回技術設計;作法 21 步(【難】1 步);測試分 UNIT、UI、STATE、ACT、ERR、REG、MAN 七類;plan 審查意見全部照改,單改需求 9 與 AC-11。
- S4 實作:`sonnet` 實作作法 1～6、8～21,主對話寫作法 7;停下來問 2 次(既有 ERR-04 斷言舊錯誤頁、STATE-03 放不進 e2e,主對話決定改斷言、STATE-03 改手動)、自己決定 0 次、升級 0 次;假 `embed.js` 加 `border: 0`(沒加時高度 0 的小視窗仍量到 4)。e2e 是先寫程式後寫測試,沒有「先失敗」紀錄,完整驗證時用弄壞驗證補。快速檢查:`npm run check`、單元 130 條、e2e 86 條全過。
- S4 使用者看畫面後修(2026-12-13):真的 Threads 嵌入顯示後,沒樣式的「在 Threads 查看」佔位連結還留在畫面上(佔位區塊沒有 id,官方程式移不掉)→ `useThreadsEmbed` 佔位區塊補 id、加 `hidden`、拿掉連結;真資料實測佔位區塊移除、小視窗高度 935。
- S4 使用者看畫面後改排版(使用者決定,2026-12-13,跟設計稿不同):聯絡按鈕移到貼文下面;一張卡片包住標籤、費用與貼文(收藏、分享留給 T-005 放卡片右上角);欄位改成標籤——類型、類別沿用標籤,地區、來源變白底資訊標籤,幾天前收錄改成卡片右下角小字,費用單獨一行深色粗體(不用桃紅色),跟標籤間距 12px。`describeDetail` 改回 `{ badges, infoTags, ago, fee, isSelf, account }`,UNIT-03、UI-01、UI-02 跟著改;單元 135 條、e2e 86 條全過。
- S4 使用者回報列表頁手機篩選列會上下滑、有捲軸線(使用者決定併進 T-004,單獨一個 commit,2026-12-13):根因是 T-003 的手機上下留白樣式被格式工具擠到 `</style>` 外面沒生效,捲動列內容高 40px、可見高 36px;改成放回樣式內、`overflow-y: hidden`、藏捲軸線,新增 REG-04。帳號名稱從聯絡區移到卡片底部左邊,跟右下角幾天前收錄同一行(使用者決定)。單元 135 條、e2e 87 條全過。
- S5 驗證:完整驗證全勾;e2e 先失敗對 T-004 前的 dev 版本補跑,對舊版跑不出失敗的 UI-09、STATE-02、ERR-02 做弄壞驗證(ERR-02 加強);真資料打包站 CSP、嵌入來回五次;首頁 ERR-07 偶發查出原因(T-003 就有,使用者決定併進);驗收把關 14 條全 ✅。
- S7 送出:三個 commit(本體、文件、看畫面後追加),PR #17 開到 dev。
- S8 回饋:任務紀錄、四份審查結算、兩筆大方向 lesson 已記;踩雷紀錄補「樣式寫在 style 區塊外不生效」「擋網路要在打開第一頁前裝好」(使用者決定只寫踩雷紀錄,設計規範先不補)。
- S4 使用者看畫面後再調(使用者決定,2026-12-13):全站客製捲軸(透明底、`--scrollbar` 淺粉半透明 4px,Firefox 用 thin),篩選列改回顯示、頁首入口列不顯示;貼文載入中先顯示開頭一小段與「貼文載入中…」;新增 `useHorizontalScroll`,首頁類別列、篩選列、頁首入口在電腦上可用滑鼠滾輪左右捲(捲到底交回整頁)、按住拖曳滑動、拖完不算點選;手機貼文寬度維持原樣。新增 UI-11、REG-05、ACT-13、ACT-14,REG-04 改查樣式表(自動測試的瀏覽器不畫捲軸)。單元 135 條、e2e 91 條全過。

## 修改檔案

正式改動:

- [新增] `shared/rules/links.ts`、`shared/rules/detail.ts`、`shared/rules/leave-confirm.ts` — 連結組裝、詳情欄位、離站提醒判斷
- [新增] `shared/constants/detail.ts`、`shared/constants/storage.ts` — 嵌入逾時與程式網址、儲存鍵名
- [修改] `shared/rules/listings-view.ts` — 新增 `pickListing`、`toListingStatus`
- [新增] `app/composables/useListing.ts`、`app/composables/useThreadsEmbed.ts`、`app/composables/useLeaveConfirm.ts`
- [新增] `app/components/detail/DetailEmbed.vue`、`app/components/detail/DetailFields.vue`、`app/components/detail/DetailSelfPost.vue`、`app/components/detail/DetailContact.vue`、`app/components/detail/DetailLeaveDialog.vue`、`app/components/detail/DetailScamNotice.vue`
- [修改] `app/composables/useListings.ts` — 多回 `loaded`(給列表頁打包時等資料)
- [新增] `app/pages/p/[id].vue`、`app/error.vue`
- [修改] `app/pages/[type]/index.vue` — 打包時登記詳情頁網址
- [修改] `app/components/listing/ListingCard.vue` — 改用 `listingPath`
- [修改] `nuxt.config.ts` — `runtimeConfig.public.formUrlReport`
- [新增] `server/services/prerender-once.ts`
- [修改] `server/routes/data/listings.json.ts` — 打包期間只讀一次
- [修改] `.gitignore` — 忽略 `.obsidian/`(開工時使用者決定)
- 改動審查後補(使用者決定全部照改,2026-12-13):
  - [新增] `app/components/listing/ListingBadges.vue` — 卡片與詳情共用的標籤列
  - [新增] `app/components/common/WarnIcon.vue` — 警示三角形圖示
  - [修改] `shared/rules/permalink.ts` — 匯出 `threadsProfileUrl`
  - [修改] `shared/rules/listing-card.ts` — 匯出類型文字供詳情共用(需要時)
  - [修改] `app/assets/css/tokens.css` — 新增 `--warn-icon`
  - [修改] `docs/architecture.md` — 新東西放哪補錯誤頁、`server/services/` 打包只執行一次、列表頁登記詳情網址
- 使用者回報後補(2026-12-13,單獨一個 commit):
  - [修改] `app/components/listing/ListingFilters.vue` — 手機篩選列只能左右滑、不顯示捲軸線
  - [修改] `tests/e2e/list.spec.ts` — 新增 REG-04、REG-05、ACT-13、ACT-14
  - [修改] `app/assets/css/base.css`、`app/assets/css/tokens.css` — 全站淺粉 4px 捲軸、`--scrollbar`
  - [新增] `app/composables/useHorizontalScroll.ts` — 橫向捲動列的滑鼠滾輪與拖曳
  - [修改] `shared/constants/layout.ts` — `DRAG_SCROLL_THRESHOLD_PX`
  - [修改] `app/components/layout/AppHeader.vue` — 入口列不顯示捲軸、套用滾輪拖曳
  - [修改] `app/pages/index.vue` — 依類別逛套用滾輪拖曳
  - [修改] `tests/e2e/home.spec.ts` — ERR-07 擋首頁資料提前到打開列表頁之前(T-003 就有的偶發失敗,使用者決定併進,2026-12-13)

測試、文件、展示:

- [新增] `tests/unit/rules/links.test.ts`、`tests/unit/rules/detail.test.ts`、`tests/unit/rules/leave-confirm.test.ts`、`tests/unit/server/prerender-once.test.ts`
- [修改] `tests/unit/rules/listings-view.test.ts`
- [新增] `tests/e2e/detail.spec.ts`、`tests/e2e/not-found.spec.ts`、`tests/e2e/helpers/threads.ts`(假 `embed.js` 與攔截 Threads)
- [修改] `tests/e2e/list.spec.ts` — ACT-08 啟用、加 CPU 調慢 4 倍;既有 ERR-04(入口網址不存在)改斷言新錯誤頁的「找不到這個頁面」
- [修改] `docs/tech-v1.md`(試做 2 結果已寫、共用接口段)、`docs/pitfalls.md`、`app/README.md`、`server/README.md`、`shared/README.md`、`tests/README.md`

## 測試項目

e2e 用範例資料(`NUXT_LISTINGS_SOURCE=sample`)。範例資料沒有自助刊登(要等 T-007 才有),也沒有「只有 IG」的整理貼文(整理的貼文一定有原貼文帳號),AC-2、AC-8 用「攔截 `/data/listings.json` 換成自造資料」打開一個沒有預先產生的詳情網址測。Threads 嵌入在 e2e 一律攔截 `threads.com`／`threads.net`,換成假的 `embed.js`(定義 `window.instgrm.Embeds.process`,把 `blockquote` 換成高度 300 的 `iframe`);真的 Threads 只在 MAN-01、MAN-02 手動看。

### 單元(UNIT)

- [x] **UNIT-01** `listingPath`(AC-13)— 自動 — ✅ `/p/DgxiH8tk6c8`、`/p/S-20261211-153045`、`/p/a%2Fb`(佐證:`npm run test:unit` 135 條通過;來源:假資料;先失敗:Cannot find module '../../../shared/rules/links')
  - 前置:無
  - 預期:`listingPath('DgxiH8tk6c8')` 是 `/p/DgxiH8tk6c8`;`listingPath('S-20261211-153045')` 是 `/p/S-20261211-153045`;`listingPath('a/b')` 是 `/p/a%2Fb`
  - 判斷:`toBe` 全等
- [x] **UNIT-02** `contactLinks` 三種格式與缺項(AC-8、AC-11)— 自動 — ✅ 三種格式、缺項為 null、`reportLink` 只收 https(佐證:`npm run test:unit` 135 條通過;來源:假資料;先失敗:Cannot find module '../../../shared/rules/links')
  - 資料:
    - `permalink='https://www.threads.com/@sample.nail/post/SAMPLE01'`、`threads='sample.nail'`、`ig='sample.nail.ig'`
    - 只有 `ig='only.ig'`(`permalink=null`、`threads=null`)
    - `ig='Bad Name'`
    - `threads='.dot'`
    - `permalink='javascript:alert(1)'`
    - `reportLink`:`''`、`'http://forms.gle/x'`、`' https://forms.gle/x '`
  - 預期:`reportLink` 依序 `null`、`null`、`'https://forms.gle/x'`;第一組三項都是規定格式(`https://www.threads.com/@sample.nail/post/SAMPLE01`、`https://www.threads.com/@sample.nail`、`https://www.instagram.com/sample.nail.ig/`);只有 IG 的那組 `post`、`threads` 是 `null`;其餘不合格的那項是 `null`
  - 判斷:`toEqual` 整個物件
- [x] **UNIT-03** `describeDetail` 標籤與費用(AC-1、需求 1)— 自動 — ✅ badges `新、課程、美甲、美睫`、infoTags `臺北市大安區、整理自 Threads`、ago `3 天前收錄`、fee(版面改後重寫,佐證:`npm run test:unit` 135 條通過;來源:假資料;先失敗:expected [ '臺北市大安區', '3 天前收錄', '整理自 Threads' ] to deeply equal [ '臺北市大安區', '整理自 Threads' ])
  - 資料:SAMPLE01 那則(費用「每堂 1,200 元」、`isOrg=false`)、同一則把 `fee` 改 `null`、`isOrg` 改 `true`、`source` 改 `self`;`today` 用 `listedAt` 加 3 天
  - 預期:`badges` 文字 `['新', '課程', '美甲', '美睫']`;`infoTags` `['臺北市大安區', '整理自 Threads']`;`ago` `'3 天前收錄'`;`fee` `'每堂 1,200 元'`;`fee=null` 時 `null`;`isOrg=true` 時標籤有「補習班／學校」;`self` 的 `infoTags` 最後一項「自助刊登」
  - 判斷:`toEqual`／`toBe`
- [x] **UNIT-04** `needsLeaveConfirm`(AC-6)— 自動 — ✅ true、false、true、台北跨日 true(佐證:`npm run test:unit` 135 條通過;來源:假資料;先失敗:Cannot find module '../../../shared/rules/leave-confirm')
  - 資料:`(null, '2026-12-13')`、`('2026-12-13', '2026-12-13')`、`('2026-12-12', '2026-12-13')`;另外用 `toTaipeiDate(new Date('2026-12-12T16:00:00Z'))` 當今天(台北已是 12-13),上次確認 `'2026-12-12'`
  - 預期:`true`、`false`、`true`、`true`
  - 判斷:`toBe`
- [x] **UNIT-05** `pickListing`、`toListingStatus`(AC-9、規格:錯誤)— 自動 — ✅ 找得到／null／四種狀態(佐證:`npm run test:unit` 135 條通過;來源:假資料;先失敗:TypeError: pickListing is not a function)
  - 資料:含 SAMPLE01 的資料檔;id `SAMPLE01`、`NOPE`
  - 預期:找得到回該則與 `builtAt`;找不到 `item` 是 `null`;狀態:等待中 `loading`、有錯 `error`、`item=null` 為 `missing`、有該則為 `ready`
  - 判斷:`toEqual`／`toBe`
- [x] **UNIT-06** `prerenderOnce`(交接:打包只讀一次)— 自動 — ✅ 打包中只跑 1 次、失敗重用、非打包跑 3 次(佐證:`npm run test:unit` 135 條通過;來源:假資料;先失敗:Cannot find module '../../../server/services/prerender-once')
  - 前置:用 `vi.stubGlobal` 或參數注入切換「打包中／非打包中」
  - 步驟:同一個 key 呼叫三次,`fn` 計次
  - 預期:打包中 `fn` 只跑 1 次、三次拿到同一個結果;`fn` 失敗時三次都拿到同一個錯誤;非打包中跑 3 次
  - 判斷:計數 `toBe`

### 介面(UI)

- [x] **UI-01** 整理的貼文:嵌入與各欄位(AC-1)— 自動 — ✅ 嵌入高度 300、警語一行、標籤與費用(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版:找不到 `.embed-note`)
  - 前置:假 `embed.js`;打開 `/p/SAMPLE01`
  - 預期:嵌入框上方有一行警語;容器內 `iframe` 高度 300;卡片上方標籤 `新`、`課程`、`美甲`、`美睫`,資訊標籤 `臺北市大安區`、`整理自 Threads`;費用一行「每堂 1,200 元」;卡片右下角小字「1 天前收錄」
  - 判斷:`toBeVisible`、`evaluate(offsetHeight) === 300`、欄位文字 `toHaveText`
  - 佐證:截圖
- [x] **UI-11** 貼文載入中先顯示開頭一小段與「貼文載入中…」(使用者決定,2026-12-13)— 自動 — ✅ 載入中顯示 excerpt 與「貼文載入中…」,顯示後消失(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:找不到 `.embed-loading`)
  - 前置:假 `embed.js` 高度維持 0(載入中);打開 `/p/SAMPLE01`
  - 預期:`.embed-loading` 顯示 excerpt「範例:新手美甲小班…」與「貼文載入中…」;換成正常的假 `embed.js` 重新整理後,嵌入出現、`.embed-loading` 消失
  - 判斷:`toBeVisible`、`toContainText`、`toBeHidden`
- [x] **UI-02** 沒寫費用就沒有費用那一行(需求 1)— 自動 — ✅ SAMPLE03 沒有費用那一行(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版:找不到卡片標籤)
  - 前置:打開 `/p/SAMPLE03`(範例資料費用空白)
  - 預期:卡片裡沒有費用那一行
  - 判斷:`.post-card .fee` `toHaveCount(0)`
- [x] **UI-03** 自助刊登:本人說明、沒有嵌入(AC-2)— 自動 — ✅ 自助說明、沒有嵌入、主按鈕「到對方的 Threads 聯絡」(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版:找不到 `section.self`)
  - 前置:攔截 `/data/listings.json`,加一則 `{ id: 'S-20261211-153045', source: 'self', permalink: null, threads: 'self.tester', ig: null, excerpt: '週末美甲體驗課,材料費另計,歡迎私訊詢問' ... }`;打開 `/p/S-20261211-153045`
  - 預期:看到 excerpt 全文與「自助刊登」;頁面沒有 `blockquote.text-post-media`;沒有請求 `embed.js`;主按鈕文字「到對方的 Threads 聯絡」,沒有「對方的 Threads」
  - 判斷:`toBeVisible`、`toHaveCount(0)`、記錄的請求網址不含 `embed.js`
- [x] **UI-04** 聯絡區三顆按鈕(AC-1、需求 5)— 自動 — ✅ 卡片底部 `@sample.model`、三顆按鈕(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版:找不到 `.post-card .account`)
  - 前置:打開 `/p/SAMPLE02`(範例資料有 IG `sample.model.ig`)
  - 預期:卡片底部帳號名稱 `@sample.model`;「看原貼文,在 Threads 聯絡對方」「對方的 Threads」「對方的 IG」三顆
  - 判斷:`toHaveCount(3)`、文字全等
- [x] **UI-05** 詐騙警語與免責連結(需求 6)— 自動 — ✅ 五點警語、免責連到 `/disclaimer`(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版:找不到 `section.warn`)
  - 前置:打開 `/p/SAMPLE01`
  - 預期:標題「小心詐騙,聯絡前先看」與五點;「看完整免責聲明」連到 `/disclaimer`
  - 判斷:`li` `toHaveCount(5)`、`href` 全等
- [x] **UI-06** 已下架網址(AC-9)— 自動 — ✅ 狀態 404、`svg.psad`、「這則已下架」、「看其他內容」(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;真資料站 `/p/NOPE123` 回 404 並截圖;先失敗:對 dev 舊版:找不到「這則已下架」)
  - 前置:打開 `/p/SAMPLE05`(範例資料狀態「已下架」,沒有產生這頁)
  - 預期:HTTP 狀態 404;畫面有掉眼淚 logo(`svg.psad`)、「這則已下架」、按鈕「看其他內容」
  - 判斷:`response.status() === 404`、`toBeVisible`
- [x] **UI-07** 不存在的網址(AC-9-1)— 自動 — ✅ `/abc`、`/p` 都顯示「找不到這個頁面」,沒有內建錯誤頁文字(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版失敗)
  - 前置:打開 `/abc`、`/p`(沒有編號)
  - 預期:`svg.psad`、「找不到這個頁面」、按鈕「回首頁」;不出現 Nuxt 內建錯誤頁文字(`statusMessage` 的英文 `Page not found`)
  - 判斷:`toBeVisible`、`getByText('Page not found')` `toHaveCount(0)`
- [x] **UI-08** 不收錄標記與檢舉入口(AC-10、需求 8)— 自動 — ✅ 原始碼有 noindex;沒設定表單網址就沒有檢舉入口(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;真資料 `curl` 也有 noindex;先失敗:對 dev 舊版失敗)
  - 前置:直接讀打包出的 `.output/public/p/SAMPLE01.html` 原始碼;頁面打開 `/p/SAMPLE01`
  - 預期:原始碼含 `<meta name="robots" content="noindex, nofollow">`;`formUrlReport` 沒設定時頁面沒有「檢舉／這是我的貼文,申請下架」
  - 判斷:字串包含;`toHaveCount(0)`
- [x] **UI-09** 詳情頁只帶一則資料(效能、AC-1)— 自動 — ✅ `p/SAMPLE01/_payload.json` 只有這一則(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;讀目前打包結果,對舊版跑不出失敗,改做弄壞驗證:打包資料帶全部刊登 → 只有 UI-09 失敗)
  - 前置:讀 `.output/public/p/SAMPLE01/_payload.json`
  - 預期:裡面 `listing:SAMPLE01` 只有一則刊登
  - 判斷:解析後 `item.id === 'SAMPLE01'`,且找不到其他刊登的 `id`(例:不含字串 `SAMPLE02`)
- [x] **UI-10** 三種寬度(規格:顯示)— 手動 — ✅ 375／768／1280 三種寬度截圖,按鈕沒超出畫面;排版依使用者決定跟設計稿不同(卡片包住標籤與貼文)(佐證:`sandbox/T-004-對照-手機詳情.jpg`、`sandbox/T-004-成品-平板詳情與手機找不到頁面.jpg`;來源:真資料打包站)
  - 前置:打開 `/p/SAMPLE01`,寬 375、768、1280
  - 預期:跟 `design/mockups/v1-visual.html` 詳情、`v1-desktop.html` 詳情排法一致;按鈕不超出畫面
  - 判斷:跟設計稿並排截圖比對
  - 佐證:三張並排截圖

### 狀態(STATE)

- [x] **STATE-01** 讀資料狀態(規格:錯誤)— 自動 — ✅ 資料下載失敗顯示「資料暫時讀不到」與「重新整理」(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版失敗)
  - 前置:從列表點進 `/p/LIST001`(站內換頁),攔截 `/p/LIST001/_payload.json` 與 `/data/listings.json` 回 500
  - 預期:顯示「資料暫時讀不到」與「重新整理」
  - 判斷:`toBeVisible`
- [x] **STATE-02** 每一則上架的都有產生詳情頁(AC-1)— 自動 — ✅ 每個 id 都有 `p/<id>.html`、SAMPLE05 沒有(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;真資料 473 則全產生;讀目前打包結果,改做弄壞驗證:每類只登記一則 → STATE-02 失敗)
  - 前置:讀 `.output/public/data/listings.json`
  - 預期:每個 `id` 都有 `.output/public/p/<id>.html`;`SAMPLE05`(已下架)沒有
  - 判斷:逐一 `fs.existsSync`
- [x] **STATE-03** 打包期間只讀一次試算表(交接)— 手動(在 e2e 裡打包會覆寫測試中的站台資料夾,改成驗證時跑指令佐證) — ✅ 範例資料與真資料打包,`## 刊登資料` 都只出現 1 次(真資料:讀到 759 列,上架 473 則)(佐證:`npm run generate` 輸出 `grep -c` 為 1;來源:真後端／範例資料)
  - 前置:`NUXT_LISTINGS_SOURCE=sample npm run generate`,存輸出
  - 預期:讀取摘要的標題行 `## 刊登資料`(`shared/rules/summary.ts:3`)在輸出裡只出現一次
  - 判斷:計數 `=== 1`
  - 佐證:指令輸出

### 行為(ACT)

- [x] **ACT-01** 詳情來回五次,每次嵌入都顯示(AC-3)— 自動 — ✅ 來回五次嵌入都顯示、`embed.js` 只請求 1 次(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;真資料站 5 則來回也都在 1 秒內顯示;先失敗:對 dev 舊版失敗)
  - 前置:假 `embed.js`(記錄 `process` 被呼叫次數)
  - 步驟:1. `/course` 點 LIST001 2. 上一頁 3. 點 LIST002 4. 重複到第五次
  - 預期:每次詳情頁容器內 `iframe` 高度 300;`embed.js` 只請求 1 次
  - 判斷:每輪 `offsetHeight === 300`;請求計數 `=== 1`
- [x] **ACT-02** 擋掉 Threads → 8 秒後換備用內容,按重新載入會再試(AC-4)— 自動 — ✅ 7 秒時沒有備用內容、之後 2 秒內出現;重新載入顯示;備用內容的按鈕也跳提醒、Esc 焦點回按鈕(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版失敗)
  - 前置:`page.route(/threads\.(com|net)/, abort)`;打開 `/p/SAMPLE01`
  - 步驟:1. 等 2. 解除攔截、換成假 `embed.js` 3. 按「重新載入」 4. 再擋一次、重新打開頁面等到備用內容,按「直接到 Threads 看原貼文」
  - 預期:1. 7 秒時還沒出現備用內容,之後 2 秒內出現「Threads 的貼文暫時顯示不出來」與 excerpt;聯絡按鈕與警語照常 3. `iframe` 高度 300 4. 出現離站提醒;按 Esc 後焦點回到「直接到 Threads 看原貼文」
  - 判斷:實際計時;`waitForTimeout(7000)` 後斷言備用內容 `toBeHidden`,再 `toBeVisible({ timeout: 2000 })`;第 4 步 `toBeVisible`、`toBeFocused`
- [x] **ACT-03** 今天第一次按「看原貼文」→ 提醒 → 確認開新分頁(AC-5)— 自動 — ✅ 先跳提醒、確認後開新分頁到原貼文、存台北今天(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版失敗)
  - 前置:清空 `localStorage`;打開 `/p/SAMPLE01`
  - 步驟:1. 按「看原貼文,在 Threads 聯絡對方」 2. 按「我知道了,前往」
  - 預期:1. 出現「要離開揪學了,小心詐騙」;沒有開新分頁 2. 開新分頁,網址 `https://www.threads.com/@sample.nail/post/SAMPLE01`;`localStorage['popjio:leave-confirmed-on']` 是台北今天
  - 判斷:`context.waitForEvent('page')` 的網址全等(新分頁的請求攔截成空白回應)
- [x] **ACT-04** 同一天直接前往、隔天又跳(AC-6)— 自動 — ✅ 今天確認過直接前往、昨天確認過又跳(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版失敗)
  - 前置:`localStorage['popjio:leave-confirmed-on']` 設成台北今天;另一輪設成台北昨天
  - 步驟:按「對方的 Threads」
  - 預期:今天那輪直接開新分頁、沒有提醒;昨天那輪出現提醒
  - 判斷:`dialog` `toBeHidden`／`toBeVisible`,新分頁網址全等
- [x] **ACT-05** Esc 關閉、焦點回按鈕(AC-7)— 自動 — ✅ Esc 關閉、焦點回「對方的 IG」(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版失敗)
  - 步驟:1. 按「對方的 IG」(SAMPLE02) 2. 按 Esc
  - 預期:提醒關閉;焦點在「對方的 IG」;沒有開新分頁
  - 判斷:`toBeHidden`、`toBeFocused`
- [x] **ACT-06** 錯誤頁的按鈕(AC-9、AC-9-1)— 自動 — ✅ 兩種錯誤頁按鈕都回 `/`(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版失敗)
  - 步驟:1. 打開 `/abc` 按「回首頁」 2. 從 `/course` 用網址列開 `/p/SAMPLE05`,按「看其他內容」
  - 預期:1. 網址 `/` 2. 網址 `/`
  - 判斷:`toHaveURL`
- [x] **ACT-07** 返回停在原位,含 CPU 調慢 4 倍(AC-13)— 自動(寫在 `tests/e2e/list.spec.ts`,沿用該檔編號 ACT-08) — ✅ 一般與 CPU 調慢 4 倍兩條都回到第 30 張(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版:調慢那條失敗;沒調慢那條舊版也會過,是 T-003 既有行為)
  - 前置:兩輪,第二輪 `cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })`
  - 步驟:1. `/course` 滑到 40 張 2. 點第 30 張 3. 上一頁
  - 預期:網址 `/course`;40 張;第 30 張在畫面內
  - 判斷:`toHaveCount(40)`、`toBeInViewport()`
- [x] **ACT-10** 鍵盤操作彈窗(規格:體驗)— 自動 — ✅ 焦點在「我知道了,前往」、Shift+Tab 到「先不要」、Tab 不跑出對話框(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版失敗)
  - 步驟:1. Tab 到「看原貼文」按 Enter 2. 看焦點 3. Shift+Tab 4. Tab
  - 預期:2. 焦點在「我知道了,前往」 3. 焦點在「先不要」 4. 焦點不在 `main` 裡對話框以外的元素
  - 判斷:`toBeFocused`;第 4 步 `evaluate` 檢查 `document.activeElement` 不是 `main` 內、`dialog` 外的元素

### 異常與邊界(ERR)

- [x] **ERR-01** 只擋貼文小視窗、程式載得到(AC-4)— 自動 — ✅ 小視窗高度 0 時 8 秒後換備用內容(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版失敗)
  - 前置:假 `embed.js` 的 `process` 放了 `iframe` 但高度維持 0
  - 預期:8 秒後換備用內容
  - 判斷:`toBeVisible`
- [x] **ERR-02** 離開詳情頁時嵌入計時器停掉(規格:狀態)— 自動 — ✅ 回列表 1 秒內計時器變 0、沒有錯誤(驗證時加強;佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版:Expected 1 Received 0;弄壞驗證:不停計時器 → 只有 ERR-02 失敗)
  - 前置:擋 Threads;頁面載入前包住 `setInterval`／`clearInterval`,記下每 200 毫秒(`EMBED_POLL_MS`)的計時器還有幾個在跑;從 `/course` 點進 `/p/SAMPLE01`
  - 步驟:確認有 1 個在跑,2 秒後上一頁回列表
  - 預期:回列表 1 秒內,在跑的計時器變 0;沒有沒接住的錯誤
  - 判斷:`expect.poll` 計數 `toBe(0)`;`pageerror` 數為 0(原本只看「列表頁沒有備用內容」,舊版也會過,抓不到計時器沒停,完整驗證時加強)
- [x] **ERR-03** 瀏覽器儲存不能用(AC-5、規格:錯誤)— 自動 — ✅ 儲存丟錯照樣提醒、照樣開新分頁(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版失敗)
  - 前置:`addInitScript` 讓 `localStorage.getItem`、`setItem` 丟錯
  - 步驟:按「看原貼文」→「我知道了,前往」
  - 預期:照樣跳提醒、照樣開新分頁;沒有沒接住的錯誤
  - 判斷:新分頁網址全等;`pageerror` 數為 0
- [x] **ERR-04** 所有外部連結格式(AC-11、規格:安全)— 自動 — ✅ 外部連結都是三種格式、新分頁、noopener;只有 IG 的只出 IG(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版失敗)
  - 前置:SAMPLE01、SAMPLE02、UI-03 的自助刊登、只有 IG 的自助刊登(`ig: 'only.ig'`、`threads: null`)
  - 預期:頁面所有 `a[href^="http"]`(頁首頁尾除外)符合三種格式正規式之一,且 `target="_blank"`、`rel` 含 `noopener`;只有 IG 那則只有「對方的 IG」(AC-8)
  - 判斷:逐一 `match`;按鈕 `toHaveCount(1)`
- [x] **ERR-05** 自助說明裡的角括號照原樣顯示(規格:安全)— 自動 — ✅ 角括號照原樣顯示、沒有多出 `b` 元素(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版失敗)
  - 前置:攔截資料,自助刊登 `excerpt: '<b>粗體</b>測試文字十個字以上'`
  - 預期:畫面文字含 `<b>粗體</b>`,頁面沒有新增 `b` 元素
  - 判斷:`toContainText`、`locator('main b')` 數不變

### 迴歸(REG)

- [x] **REG-01** 卡片連結(影響範圍:`ListingCard.vue`)— 自動 — ✅ 卡片連結 `/p/<id>`,既有 list、home 測試通過(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;迴歸,舊版本來就該過)
  - 預期:`/course` 第一張卡片 `href` 是 `/p/<該則 id>`;既有 `list.spec.ts`、`home.spec.ts` 全過
  - 判斷:`toHaveAttribute`;測試報告
- [x] **REG-02** 列表頁不存在的入口改由錯誤頁顯示(影響範圍:`[type]/index.vue:21`)— 自動 — ✅ `/nope` 顯示「找不到這個頁面」(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:對 dev 舊版失敗)
  - 前置:打開 `/nope`
  - 預期:「找不到這個頁面」
  - 判斷:`toBeVisible`
- [x] **REG-04** 手機篩選列只能左右滑、不顯示捲軸(使用者回報,2026-12-13)— 自動 — ✅ 三排不能上下捲、`overflow-y: hidden`、上下留白 4px、全站捲軸規則 4px(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:Expected: 0 Received: 4)
  - 前置:視窗 375×812,打開 `/space`
  - 預期:三排 `.filters .row` 都不能上下捲動、`overflow-y` 為 `hidden`、捲軸寬 `none`、上方留白 4px
  - 判斷:`scrollHeight - clientHeight === 0`;計算樣式全等
- [x] **REG-05** 手機頁首入口列不顯示捲軸(使用者決定,2026-12-13)— 自動 — ✅ 頁首入口列 `scrollbar-width: none`(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:Expected: "none" Received: "auto")
  - 前置:視窗 375×812,打開 `/course`
  - 預期:`header .entries` 的 `scrollbar-width` 是 `none`
  - 判斷:計算樣式全等
- [x] **ACT-13** 電腦上滑鼠滾輪讓篩選列左右捲(使用者要求,2026-12-13)— 自動 — ✅ 滾輪讓類別列左右捲、捲到底交回整頁(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:Expected: > 0 Received: 0)
  - 前置:視窗 600×900,打開 `/course`,滑鼠停在類別列
  - 步驟:1. 滾輪往下 200 2. 把類別列捲到最右,再滾輪往下 200
  - 預期:1. 類別列 `scrollLeft` 大於 0、頁面 `scrollY` 是 0 2. 頁面 `scrollY` 大於 0
  - 判斷:`expect.poll` 數值比較
- [x] **ACT-14** 電腦上按住拖曳篩選列、放開不算點選(使用者要求,2026-12-13)— 自動 — ✅ 拖曳 `scrollLeft` 大於 100、不算點選;單純點一下選得到(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;先失敗:Expected: > 100 Received: 0)
  - 前置:同 ACT-13
  - 步驟:1. 在類別列右側按住往左拖 160px 放開 2. 單純點第一個類別
  - 預期:1. `scrollLeft` 大於 100、網址仍是 `/course`、沒有被選中的類別 2. 網址帶 `cat=`
  - 判斷:數值比較、`toHaveURL`、`toHaveCount(0)`
- [x] **REG-03** CSP 下詳情頁正常(影響範圍:`scripts/csp-hash.mjs`)— 自動 — ✅ 詳情頁沒有 CSP 違規(佐證:`e2e-final` 全套通過(範例資料打包、wrangler 8788;最後一次 91 條全過);來源:假資料;真資料打包站 5 則來回,主控台沒有 CSP 訊息;先失敗:對 dev 舊版失敗)
  - 前置:打開 `/p/SAMPLE01`
  - 預期:沒有 CSP 違規訊息;`headers.spec.ts` 全過
  - 判斷:`console` 不含 `Content Security Policy`

### 手動(MAN)

- [x] **MAN-01** 真的 Threads 嵌入與真資料(AC-1、AC-3)— 手動 — ✅ 真資料打包、套用 CSP 的站(wrangler 8790),列表點 5 則來回,每則 Threads 嵌入 1 秒內顯示(高度 576～1246),主控台沒有錯誤與 CSP 違規(佐證:瀏覽器面板執行結果、主控台讀取;來源:真後端)
  - 前置:`.env` 真資料 `npm run generate && npm run preview`,不攔截網路
  - 步驟:列表點一則 → 上一頁 → 點另一則,來回五次
  - 預期:每次整則貼文顯示;主控台沒有 CSP 違規
  - 佐證:截圖、主控台輸出
- [x] **MAN-02** 跟設計稿並排(畫面)— 手動 — ✅ 跟設計稿並排:詐騙警語、離站提醒、電腦版載不出來、電腦版已下架。不同處:卡片排法依使用者決定;電腦版詳情不從右側滑出(單上「不做」);離站提醒在手機上置中,設計稿偏下方;已下架文字照單(佐證:`sandbox/T-004-對照-*.jpg`;來源:真資料打包站)
  - 前置:同 MAN-01;離站提醒打開、嵌入載不出來(擋網路)、這則已下架三個狀態
  - 預期:排法跟 `詐騙警語.jpg`、`離站提醒彈窗.jpg`、`電腦版-貼文載不出來.jpg`、`電腦版-這則已下架.jpg` 一致
  - 佐證:「設計稿／成品」並排截圖

### 文件(DOC)

- [x] **DOC-01** 試做 2 的結果寫進技術設計(AC-12)— 手動 — ✅ `docs/tech-v1.md`「要先試做」那列結果改成「通過(2026-12-13)」並寫明做法,決策紀錄加一條 2026-12-13(T-004 試做 2)(佐證:`grep` 技術設計;來源:文件)
  - 前置:讀 `docs/tech-v1.md`
  - 預期:「要先試做」Threads 嵌入那列不再是「待試」,有結果與做法;決策紀錄有一條 T-004 試做 2
  - 判斷:兩處文字都存在

### 防呆對照

- 狀態與流程(嵌入 `loading → shown | failed`):逾時常數 + 高度判定 → ACT-01、ACT-02、ERR-01、ERR-02
- 狀態與流程(離站提醒同一天一次,台北日期):`needsLeaveConfirm` + `toTaipeiDate` → UNIT-04、ACT-03、ACT-04
- 錯誤(嵌入失敗):備用內容 → ACT-02、ERR-01;(`id` 不存在):錯誤頁 → UI-06、ACT-06;(資料讀不到):STATE-01;(瀏覽器儲存不能用):ERR-03
- 顯示(三種寬度、長貼文超過一個畫面):嵌入框不設固定高度,高度由 Threads 回報 → UI-10、MAN-02
- 體驗(彈窗鍵盤、按鈕彈跳):原生 `<dialog>` + 共用 `.btn` → ACT-05、ACT-10
- 安全(連結只由檢查過的值組出、純文字):`contactLinks` 重新檢查、一律文字插值 → UNIT-02、ERR-04、ERR-05

## 測試結果

結果直接勾在上方測試項目。驗證版本:tree:c3ec3cddc30249750cfdc783ff3f065fc8493778。全套 e2e 91 條全過(ERR-07 修正後重跑;之後滾輪與拖曳測試改編號成 ACT-13、ACT-14,重跑 `list.spec.ts` 29 條全過);`home.spec.ts` ERR-07 是 T-003 就有的偶發(舊版重複 20 次也失敗 3 次),原因是首頁資料在擋網路前已被頁首 logo 預先下載;使用者決定併進,已改成先擋再進列表頁。

## 驗收把關

`acceptance-reviewer` 產出,原樣貼上。派的依據:過程中有 🔴(plan 審查)、審查後改過單和 plan、實作有停下來問。把關版本:tree:e5465e351025(之後只改了兩條測試的編號,`verified` 更新為 tree:c3ec3cddc302);第 2 次把關(第 1 次在 tree:38e6e068b274,全部 ✅,多做的那批之後補成單上需求 9-2;之後改了 `tests/e2e/home.spec.ts` ERR-07,所以重做)。

| 驗收條件 | 第一段(只看單和改動) | 結果 | 對應測試 | 改在哪 | 說明 |
|---|---|---|---|---|---|
| AC-1 | 不適用 | ✅ 達成 | UNIT-03、UI-01、UI-04、UI-09、STATE-02、MAN-01 | `app/pages/p/[id].vue`、`app/components/detail/DetailEmbed.vue`、`DetailFields.vue`、`shared/rules/detail.ts` | 自動測試用的是假的嵌入程式,測了嵌入高度、標籤、費用、帳號和三顆按鈕;真的 Threads 嵌入由 MAN-01 在真資料站確認 |
| AC-2 | 不適用 | ✅ 達成 | UI-03 | `app/components/detail/DetailSelfPost.vue` | 換成自己做的自助刊登資料:有本人說明和「自助刊登」,沒有嵌入,也沒有去抓 `embed.js` |
| AC-3 | 不適用 | ✅ 達成 | ACT-01、MAN-01 | `app/composables/useThreadsEmbed.ts` | `tests/e2e/detail.spec.ts:207-223`:從列表點 LIST001～005 再按上一頁,每一輪都檢查嵌入高度 300,`embed.js` 只抓 1 次 |
| AC-4 | 不適用 | ✅ 達成 | ACT-02、ERR-01 | `DetailEmbed.vue`、`shared/constants/detail.ts` | `detail.spec.ts:226-261`:7 秒時還沒換,之後 2 秒內換成備用內容;主按鈕、詐騙警語、嵌入框上方警語都還在;按「重新載入」後嵌入重新出現 |
| AC-5 | 不適用 | ✅ 達成 | ACT-03、ERR-03 | `app/composables/useLeaveConfirm.ts`、`DetailLeaveDialog.vue` | `detail.spec.ts:263-282`:先跳提醒、還沒開新分頁;按確認後新分頁就是原貼文網址 |
| AC-6 | 不適用 | ✅ 達成 | UNIT-04、ACT-04 | `shared/rules/leave-confirm.ts` | e2e 只用「對方的 Threads」這顆測。我查過,聯絡區三顆按鈕和備用內容那顆都走同一個離站提醒(`DetailContact.vue:30,40,49`、`DetailEmbed.vue:32` → `[id].vue:78,86`),所以算數 |
| AC-7 | 不適用 | ✅ 達成 | ACT-05 | `DetailLeaveDialog.vue` | `detail.spec.ts:309-323`:按 Esc 後提醒關掉,焦點回到「對方的 IG」,沒有開新分頁 |
| AC-8 | 不適用 | ✅ 達成 | UNIT-02、ERR-04 | `shared/rules/links.ts`、`DetailContact.vue` | `detail.spec.ts:457-469`:只有 IG 的刊登只出現一顆「對方的 IG」 |
| AC-9 | 不適用 | ✅ 達成 | UNIT-05、UI-06、UI-07、ACT-06 | `app/error.vue`、`app/pages/p/[id].vue` | `tests/e2e/not-found.spec.ts:3-12`、`:33-38`:回 404,有掉眼淚 logo、「這則已下架」;按「看其他內容」回到 `/` |
| AC-9-1 | 不適用 | ✅ 達成 | UI-07、ACT-06 | `app/error.vue` | 比對腳本沒把這條單獨列出來(算進了 AC-9)。實際對到的測試是 `not-found.spec.ts:14-31`:`/abc`、`/p` 都有掉眼淚 logo、「找不到這個頁面」、「回首頁」,沒有框架內建的錯誤頁文字,按下回到 `/` |
| AC-10 | 不適用 | ✅ 達成 | UI-08 | `app/pages/p/[id].vue` | 我直接看了打包出來的 `.output/public/p/SAMPLE01.html`,裡面有 `<meta name="robots" content="noindex, nofollow">` |
| AC-11 | 不適用 | ✅ 達成 | UNIT-02、ERR-04 | `shared/rules/links.ts` | `detail.spec.ts:422-447`:頁面裡每個外部連結都比對三種格式,也檢查了新分頁開啟和 noopener。檢舉表單是單上寫明的例外,測試時沒設定表單網址,所以沒測到它 |
| AC-12 | 不適用 | ✅ 達成 | DOC-01 | `docs/tech-v1.md:346`、`:385` | 「要先試做」Threads 那一列已寫上結果和做法;決策紀錄也有 2026-12-13(T-004 試做 2)那一條 |
| AC-13 | 不適用 | ✅ 達成 | UNIT-01、ACT-07 | `shared/rules/links.ts`、`app/pages/[type]/index.vue` | 寫在 `tests/e2e/list.spec.ts` 裡,該檔的編號是 ACT-08:一般速度和電腦調慢 4 倍都測了,回到列表時第 30 張都還在畫面上 |

- 多做的:沒有。上一次把關記成多做的那批(捲軸改樣式、滑鼠滾輪和拖曳左右捲、首頁「資料讀不到」測試偶發失敗的修正),現在單上已經補成需求 9-2,有 REG-04、REG-05、ACT-13、ACT-14 測試。
- 超出範圍:沒有。腳本是跟 origin/dev 比,我確認過 dev 和 origin/dev 指在同一個 commit(4eedeee)。
- 影響範圍少列:大改動不在這裡查。

## 審查結果

- plan 審查:修正後可做;🔴 七項、🟡 四項,使用者決定全部照改(2026-12-13),已改進作法與測試項目;已下架按鈕改「看其他內容」、AC-11 補表單網址例外(改單,使用者同意)
- 改動審查:三份都沒有 🔴;🟡 主要是重複寫法與寫死的色碼、路徑,另有四題待使用者決定(2026-12-13)
- 完整紀錄:`plan/T-004-review.md`

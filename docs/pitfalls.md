# 踩雷紀錄

每條:現象 → 原因 → 怎麼做。只寫查證過的。

## 套件與環境

- **TypeScript 7 讓型別檢查失敗**:`vue-tsc` 3.4.1 還不支援 TypeScript 7,升上去 `npm run typecheck` 就壞。→ 固定在 6.x;`dependabot.yml` 已排除 TypeScript 大版本升級,等 `vue-tsc` 支援再手動升。(T-001)
- **裝完套件沒有 commit 前檢查**:npm 11 預設不執行安裝腳本,`postinstall` 不會跑。→ `npm ci` 之後要再跑 `npm run setup`(產生型別、裝 commit 前檢查)。(T-001)
- **commit 前檢查報 `Object.groupBy is not a function`**:終端機沒切到 Node 24 就 commit,lint-staged 會用系統的舊版 Node 跑 ESLint。→ commit 前先 `nvm use`(同一個 shell)。(T-002)
- **Node 版本不夠**:Nuxt 4.7 與 wrangler 需要 Node 22.22 以上。→ 用 `.nvmrc` 的 24;`nvm use` 要在同一個 shell 裡接著跑指令,放進管線(`nvm use | tail`)會在子程序裡切換,後面的指令還是舊版。(T-001)用舊版跑打包版 e2e(`npm run test:e2e`)時,測試用的本機伺服器(wrangler)起不來,畫面只看到「Process from config.webServer was not able to start」,沒有任何測試執行。(T-016)

## 內容安全政策(CSP)

- **Nuxt 的內嵌程式被擋**:`public/_headers` 的 `script-src` 只放雜湊,Nuxt 打包出的 `<script type="importmap">` 也是內嵌程式。→ `scripts/csp-hash.mjs` 的雜湊要包含 importmap;新增別種內嵌 `<script>` 時,確認它的 `type` 有被算進去。(T-001)
- **字型被擋**:Vite 會把小檔案轉成 `data:` 網址內嵌,CSP 的 `font-src` 不允許 `data:`。→ `nuxt.config.ts` 設 `vite.build.assetsInlineLimit: 0`,不要拿掉。(T-001)
- **粉圓體載入整套字檔**:`@fontsource/huninn/chinese-traditional-400.css` 是不切片的整套。→ 只引入 `400.css`(切片版,瀏覽器只下載用到的字)。(T-001)

## 打包時讀資料

- **服務帳號金鑰被判成「不是有效的 JSON」**:Nuxt 會把內容是 JSON 的 `NUXT_` 環境變數自動轉成物件,`useRuntimeConfig()` 拿到的不是文字。→ 讀這類設定時文字和物件都要接受(`server/services/sheet-source.ts` 的 `parseServiceAccountKey`)。(T-002)
- **改了網站顯示名稱,真資料整批讀不到**:試算表「類型」「細項」欄填的是中文字,讀的時候拿字去對照常數表。入口與細項的顯示名稱改過(我想學 → 找老師、想找老師 → 學生),但試算表沒改。→ 對照試算表一律用 `sheetLabel`,網站顯示用 `label`;改顯示名稱只動 `label`,跑 `parse` 的單元測試確認舊寫法照樣讀得到。(T-003)
- **開發站截圖時被 Google 限流**:開發模式原本每打開一頁就重讀一次試算表,連續開很多頁(批次截圖)會被 Google 暫時擋下(HTTP 429),頁面變成「資料暫時讀不到」。→ 已改(T-013):`server/services/dev-cache.ts` 讓開發站 30 秒內只讀一次;改了試算表要等 30 秒再重新整理才看得到。還是被擋時等一兩分鐘再試。(T-005)
- **開發模式的 e2e 點太快**:開發模式畫面接上互動(hydration)比打包版慢,測試一開頁就點會點空(按了沒反應、篩選沒套用)。→ spec 一律從 `tests/e2e/helpers/test.ts` 引入 `test`,它在 `goto`、`reload` 後等接上互動。(T-013)
- **瀏覽器儲存停用時開發站整頁壞掉**:vue-router 開發版會載入 Vue 除錯工具,它一開始就讀 localStorage,儲存停用時丟錯、畫面不會接上互動;上線版沒有這個工具。→ 這類測試標 `buildOnly(STORAGE_BLOCKED_IN_DEV)`,只在打包版跑。(T-013)
- **打包時每一頁都讀一次試算表**:每個預先產生的頁面在打包時各自呼叫 `/data/listings.json`,伺服器路由每次都重新讀試算表(T-003 時 7 頁讀 7 次)。詳情頁上百頁時會讀太多次、可能被 Google 限流或打包變慢。→ 已改(T-004):`server/services/prerender-once.ts` 讓打包期間同一個 key 只讀一次並重複使用,開發模式照舊每次重讀。(T-003)
- **待審清單讀到上千列空列**:表單連結的待審清單,「通過」欄預先鋪了一整排勾選框,沒有人送出的列讀出來是「通過＝FALSE、時間戳記空白」(2026-12-15 正本約 990 列)。→ 時間戳記空白又沒勾通過的列當空列跳過(`shared/rules/review-writeback.ts` 的 `isBlank`);寫新的待審清單規則也要先跳過這種列,不要當成格式錯誤或寫狀態。(T-016)
- **改表單題目後,已處理的舊列少一欄**:「已處理」是從待審清單整列搬過去的,欄位照搬當時的標題。表單新增或改名題目,待審清單會多一欄,已處理裡的舊列那欄是空的。→ 改表單題目時,已處理分頁也要加同名的欄位;打包是照標題名稱讀欄位,兩個分頁的標題要一致。(T-016)

## 打包設定

- **`/course` 被轉到 `/course/`**:靜態產生預設把每頁存成資料夾裡的 `index.html`,Cloudflare 會補上結尾斜線並轉址。→ `nuxt.config.ts` 的 `autoSubfolderIndex: false` 不要拿掉(頁面存成 `course.html`、資料在 `course/_payload.json`)。(T-003)

## 共用樣式

- **程式移過去的焦點,手機 Safari 也畫焦點框**:離站提醒打開時用程式把焦點移到「我知道了,前往」,iPhone 用手指點開也會出現黑框(`:focus-visible` 成立)。→ 打開前看觸發的按鈕是不是用鍵盤選到的(`document.activeElement` 符合 `:focus-visible`):是才把焦點移到按鈕,不是就放在對話框本身(`tabindex="-1"`、對話框不畫框),見 `app/components/detail/DetailLeaveDialog.vue`。(T-015)
- **`:global(...)` 吃掉後面的選擇器**:Vue scoped 樣式寫 `:global(html.has-splash) .splash`,打包後只剩 `html.has-splash`,規則套到 `<html>` 上,打包、lint、型別檢查都不報錯;T-014 的進站遮罩因此從來沒顯示。→ 整段包進去寫成 `:global(html.has-splash .splash)`;改完到打包產物的 CSS 確認規則長相。(T-014)
- **開發站看不到進站動畫**:開發模式的樣式是程式載入後才套上,套上時 1.8 秒的動畫已經播完,一開始還會短暫看到沒套樣式的版面。→ 看動畫用打包版(`npm run generate` 後 `npm run preview`)或預覽站;正式站樣式跟頁面一起載入,不會這樣。(T-014)
- **改一個樣式影響全站**:`app/assets/css/base.css` 的 `.btn`、`.chip`、`.badge`、`.input`、`select.input`、`.linkbtn` 與 `:focus-visible` 是全站共用,元件裡同名的私有樣式會跟它疊在一起(T-003 時頁尾 `.linkbtn` 就重複了一份)。→ 改這些樣式要看過首頁、列表頁、頁首頁尾三種寬度;元件需要不同時只覆寫差異,不要整份重抄。(T-003)
- **滑鼠點卡片瞬間閃黑框**:卡片焦點框原本寫成「卡片連結有焦點就畫」,滑鼠點下去連結也會取得焦點。→ 焦點框一律掛在 `:focus-visible`(只在鍵盤操作時成立),卡片是 `.post:has(.post-link:focus-visible)`;卡片裡再加按鈕,也要自己用 `:focus-visible` 畫框。(T-005)
- **樣式整段沒生效、也沒有錯誤**:Vue 檔裡寫在 `</style>` 後面的 CSS 不會被套用,打包和 lint 都不會報錯;T-003 的手機篩選列上下留白就這樣被格式工具擠到區塊外,篩選列變成可以上下滑。→ 改完樣式在瀏覽器量一次計算後的值,不要只看程式碼。(T-004)

## 自動測試

- **測試裡太早往頁面插元素,手機版版面變寬**:用 `addInitScript` 在頁面載入前把 `<style>` 插進 `<html>`,會打亂 `<head>`,手機版的 viewport 設定失效,寬度、欄數、行數的測試一起失敗。→ 測試要關掉某個效果時,改成監看並拿掉標記(`tests/e2e/helpers/test.ts` 的 `HIDE_SPLASH` 拿掉 `has-splash`),不往頁面插元素。(T-014)
- **比對動畫名稱一定失敗**:寫在元件 scoped 樣式裡的 `@keyframes`,打包後名稱會加上雜湊(`btn-pop-xxxx`)。→ 測試比對開頭(`/^btn-pop/`),不用全等。(T-005)
- **模擬手機的測試開不起來**:`devices['iPhone 13']` 預設用 webkit,專案只裝 chromium。→ 改成 `test.use({ viewport, hasTouch: true, isMobile: true })`,要判斷觸控的先斷言 `matchMedia('(pointer: coarse)')`。(T-005)
- **手機連本機站測分享只會失敗**:系統分享 `navigator.share` 和剪貼簿 `navigator.clipboard` 只在 https(或 localhost)開放,手機用 `http://<電腦 IP>` 連本機站會拿不到,畫面出現「複製失敗」。→ 真手機測分享用預覽站(https)。(T-005)
- **擋網路的測試偶爾失敗**:頁面上看得到的站內連結(例如頁首 logo)會先預先下載目標頁的資料;等頁面顯示後才擋網路,預先下載有時已經完成,換頁時就拿到資料,測不到「讀不到資料」。→ 擋網路一律在打開第一個頁面之前就裝好,只擋要測的那一頁的資料。(T-004)

- **打包版全套 e2e 打在真資料上、大量失敗又跑很久**:`playwright.config.ts` 在本機會沿用已開著的 8787(`reuseExistingServer`),如果 8787 是給人看的本機預覽(讀正本試算表),測試就不會自己用範例資料打包,斷言全對不上、每條等到逾時。→ 跑 `npm run test:e2e` 前先 `lsof -nP -iTCP:8787 -sTCP:LISTEN`,有網站就先停掉。(T-017)

## Threads 嵌入

- **嵌入框的發文時間跟詳情右下角差一天**:Threads 嵌入框顯示的是美西時間(例:台北 11/11 15:14 發的貼文,嵌入框寫「11月10日 下午11:14」)。詳情右下角的發文日是台北日期(整理的貼文用總表收錄日,匯入時就是發文日期),才是對的。→ 不要照嵌入框去改日期;要查實際時間,用貼文代碼換算(代碼轉成數字後右移 23 位,加 1314220021721 就是毫秒時間)。(T-007)

## Google 表單

- **預填網址在預覽頁沒作用**:表單編輯者用的預覽網址(`/forms/d/<編輯 id>/preview`)不吃 `entry.X=值` 預填,看起來像預填壞了。→ 測預填一律用發布後的填寫網址(`/forms/d/e/<填寫 id>/viewform`),也就是 GitHub 變數 `FORM_URL_REPORT`、`FORM_URL_POST` 的值。(T-017)

# T-001 審查紀錄

## 2026-12-11 plan 審查
審的版本:plan(當時還沒有程式)

### plan-reviewer
結論:修正後可做。大方向和技術設計對得上,但有幾處照現在寫的做一定會出錯:字型會下載整套、上線設定檔有一個不合法的欄位、CSP 很可能擋掉 Nuxt 自己的內嵌程式。

超出範圍
- 第 20 步把 `impact.tool` 改成 graphify,單上沒有這項需求 → 第 20 步只改 `commands`、`devServer`。
- 第 13 步 `img-src 'self' data: https:` 比單寬 → 改 `img-src 'self' data:`;額外加的 `X-Content-Type-Options`、`Referrer-Policy`、`frame-ancestors 'none'` 在 plan 寫明是額外加的。

🔴 必修
- 第 12 步的 `chinese-traditional-400.css` 是一整套字檔,沒有切片;`400.css` 才是切片版 → 只引入 `@fontsource/huninn/400.css`。(已確認)
- ERR-04、ACT-04 判斷:打包後檔名有雜湊;`document.fonts.check` 在字型不存在時也回 true → 改用帶雜湊的檔名規則且沒有 `chinese-traditional` 請求;ACT-04 改查 `document.fonts` 裡 Huninn 的 `status === 'loaded'`。
- `workflow_dispatch` 底下不能放 `name` → 刪掉,只留 workflow 的 `name: 更新網站`;ACT-02 步驟改「更新網站 → Run workflow」。(推測)
- CSP `script-src 'self'` 會擋掉 Nuxt 內嵌的 `window.__NUXT__` 程式 → 先決定做法。(推測)
- 需求 11 前半「存檔時自動排好」沒有作法 → 加 `.vscode/settings.json`、`.vscode/extensions.json` 與一條手動測試。(已確認)
- 手機外框沒有設計圖可照(`v1-visual.html:355`、`:384`);UI-03 判斷用「或」→ 先決定排法;UI-03 改成捲進畫面後都可見且入口列 `overflow-x: auto`。(已確認)
- 實作清單三處要自己決定:prerender 設定值 → `nitro: { prerender: { routes: ['/'], crawlLinks: false } }`;`base.css` 漸層底 → 照 `design/design-system.html:25` 寫死;`tsconfig.json` → 用 Nuxt 4 預設 references。

🟡 建議
- ERR-01 組合不全,`@/`、`@@/` 別名沒擋 → 每組補 `'@/*'`、`'@@/server/*'`、`'@@/tools/*'`,ERR-01 補測組合。(已確認)
- ACT-06 lint-staged 依序跑,eslint 先失敗就不跑 prettier → 拆成兩條。(已確認)
- `format:check` 會掃到 `sandbox/` → `.prettierignore`、`.gitignore` 加 `sandbox/`,`.gitignore` 加 `.claude/settings.local.json`。(已確認)
- ERR-07 `git grep` 要加 `-i`。
- 手動「更新網站」可選任意分支直接部署 → deploy 步驟加 `if: github.ref == 'refs/heads/main'`。

⚪ 可略:公開 repo 排程 60 天沒 commit 會被停用(README 提一句);排隊只留最後一個;`.claude/project.json` 可能被 Prettier 判不符;UI-04 比字型名要去引號;`tests/` 不在型別檢查範圍。

需要你決定
- Nuxt 內嵌程式怎麼通過 CSP:① 打包後算指紋寫進 `_headers`(建議) ② 加 `'unsafe-inline'` ③ 用 `nuxt-security` 套件。
- 手機外框:① 頁首兩列(logo+收藏/四個入口可左右滑),頁尾沿用電腦版換行(建議) ② 照設計圖不放入口,改單。
- 存檔自動排版:① VS Code 專案設定與建議擴充(建議) ② 不設定,需求 11 改成「執行排版指令就排好」。

### 處理
使用者決定:全部照改;CSP 選嚴格版(打包後算雜湊值);手機頁首兩列;加 VS Code 專案設定。
- 超出範圍 第 20 步 `impact`:採納,第 20 步只改 `commands`、`devServer`。
- 超出範圍 `img-src`:採納,改 `img-src 'self' data:`;額外標頭在第 13 步註明是額外加的。
- 🔴 字型整套檔:採納,第 12 步改只引入 `400.css`;實作清單第 12 步同步。
- 🔴 ERR-04、ACT-04 判斷:採納,改帶雜湊檔名規則、不得有 `chinese-traditional` 請求;ACT-04 改查 `status === 'loaded'`。
- 🔴 `workflow_dispatch` 的 `name`:採納,第 15 步與實作清單刪掉;ACT-02 步驟改「更新網站」。
- 🔴 CSP 擋內嵌程式:採納嚴格版,新增第 13b 步 `scripts/csp-hash.mjs`;新增 ACT-09、ERR-08。
- 🔴 存檔自動排版:採納,新增第 21 步 VS Code 設定與 ACT-08。
- 🔴 手機外框:採納頁首兩列,第 4 步寫明;UI-03 判斷改成捲進畫面後可見且 `overflow-x: auto`。
- 🔴 三處自己決定:採納,實作清單寫明 prerender 設定、`base.css` 照 `design-system.html:24～27`、`tsconfig.json` 內容。
- 🟡 別名繞過:採納,每組加 `@`、`@@`,另加 `scripts/**` 一組;ERR-01 補全組合。
- 🟡 ACT-06 拆兩條:採納,拆成 ACT-06(lint)、ACT-06b(格式)。
- 🟡 `sandbox/`:採納,`.prettierignore`、`.gitignore` 加 `sandbox/`,`.gitignore` 加 `.claude/settings.local.json`。
- 🟡 `git grep -i`:採納,ERR-07 改加 `-i`。
- 🟡 只部署 main:採納,deploy 步驟加 `if: github.ref == 'refs/heads/main'`。
- ⚪ 60 天停用:採納,README 加一句;其餘 ⚪ 不改。

## 2026-12-11 改動審查
審的版本:tree:2419a0bad4f1e7d21875ee167f661687991b0754

### diff-blind-reviewer
結論:需求大致都做到了,沒有確定的漏做或結果錯誤;但「打包失敗發通知」沒有寫專門的通知步驟,另有兩處需求以外的改動,需要你決定。

需要你決定
- 失敗通知(需求 5、AC-7):前面任何一步失敗就不會跑到部署(`.github/workflows/deploy.yml:26-33`),但沒有「發通知」步驟,只靠 GitHub 內建失敗信(寄給觸發的人;定時那次寄給最後改排程設定的人)。① 接受內建通知,README 寫清楚誰會收到(建議) ② deploy.yml 最後加 `if: failure()` 發到指定管道。
- 架構文件多了 `scripts/` 一層(`docs/architecture.md:16,24,57`)與對應 eslint 限制(`eslint.config.mjs:89-114`)。① 保留(建議) ② 拿掉。
- `.claude/project.json` 改了指令與開發伺服器設定。① 保留(建議) ② 拿掉。

⚪ 可略:lint 擋不到只寫到資料夾的引用(`~~/server`)與動態引用;commit 前檢查不管 css、json;三次以上觸發只留最後一次排隊;CSP 允許內嵌樣式與 data: 圖片。

高風險改動:deploy.yml 用 Cloudflare 金鑰部署,只在主分支(第 32-36 行);`public/_headers` 與 `scripts/csp-hash.mjs` 決定整站 CSP,腳本找不到內嵌程式會讓打包失敗(第 45 行)。

已查證:需求 1-11、AC-1～AC-13、不做都對過;AC-2、AC-3 用 Node 24 實測全部報錯(Node 20 跑 eslint 會崩潰);token 與設計規範相同;字型為分片;排程換算正確;外掛鎖雜湊、權限唯讀、有 lock 檔、Dependabot 已開;沒有金鑰。判斷不了:AC-5、AC-6、AC-8、AC-12 實機。

### arch-reviewer
結論:分層和引用方向都沒變亂,新檔都放在該放的層。有兩處要補:shared/ 的一條 lint 擋法實際上沒有作用,頁首把四個入口寫死、沒照技術設計的常數表做法。

🟡 建議
- `shared/` 的 `#app`、`#imports` 擋法無效(`group` 用 gitignore 寫法,`#` 被當註解),實測不報錯(`eslint.config.mjs:47-48`)。建議:從 group 拿掉,patterns 另加 `{ regex: '^#(app|imports)(/|$)', message: ... }`(已用 `--rule` 實測有效)。
- 頁首四個入口寫死(`app/components/layout/AppHeader.vue:5-10`),不符技術設計「加類型只改常數表」。建議建 `shared/constants/` 類型表讓頁首讀,或在 T-003 記一筆。

⚪ 可略:CSS 斷點寫死、只靠註解對應常數;各檔 300 行內;`scripts/csp-hash.mjs` 沒引用其他層。

需要你決定
- shared/ 還用得到自動引入的 `useRuntimeConfig`、`useAppConfig`:① 架構文件寫明不讀設定,lint 加 `no-restricted-globals`(建議) ② 先不管。
- 畫面斷點放在 `shared/constants/`:① 保留,架構文件寫明(建議) ② 刪掉常數與測試。

建議更新架構文件:分層表補 `app/layouts/`;「新東西放哪」加 `app/assets/css/`、`app/components/layout/`;lint 邊界補 `shared/**` 禁止 `#app`、`#imports`(用 regex)。

### diff-convention-reviewer
結論:大致照專案慣例寫,沒有資安漏洞;有幾處不照慣例(寫程式規則裡的樣式變數、資料夾說明檔、測試吞錯誤、一段過期註解)。

🟡 建議
- 等於間距變數的數值直接寫數字(`app/layouts/default.vue:22、27`;`AppHeader.vue:53、77、82、140、144、164、181-182`)→ 換成 `var(--s1)`～`var(--s6)`。
- `AppFooter.vue:1` 註解錯(頁尾沒有斷點);`default.vue:25` 有 767 卻沒標對應 → 刪第 1 行、`default.vue` 補註解。
- `app/`、`shared/constants/`、`scripts/`、`tests/` 沒有 README → 各加一份。
- `tests/e2e/headers.spec.ts:50` 空 catch 吞錯 → 只接住含 `Content Security Policy` 的錯誤,其他重新丟出。

⚪ 可略:測試裡 `as`、`!` 沒註明原因;`font.spec.ts:30` 留 console.log;`csp-hash.mjs:48` 直接覆寫;`.push` 寫兩份;`nuxt.config.ts:11` 關資源內嵌沒寫原因。

需要你決定
- 沒有對應變數的樣式值(白底、選中陰影、10/20/22/28/36px):① 保留,第二處用到再補變數(建議) ② 現在補。
- 入口代碼寫在頁首:① 等 T-002／T-003 建常數表時改(建議) ② 現在建。
- `.btn`、`.linkbtn` 寫在元件內:① 第二處用到再搬 base.css(建議) ② 現在搬。
- `BREAKPOINTS` 與 CSS 兩份數字:① 保留,靠註解互指(建議) ② 拿掉常數與測試。

建議補進專案知識:爆炸半徑(改斷點要改 layout.ts、AppHeader、default.vue);潛規則(新增內嵌程式或外部網域要改 `_headers`,generate 後一定跑 csp-hash;`assetsInlineLimit: 0` 是為了 CSP 不能拿掉);踩雷(Node 版本比 .nvmrc 舊時 eslint 崩潰,先 nvm use)。

已查證:改動的檔全部讀過;沒有 v-html、innerHTML、金鑰;workflow 唯讀權限、外掛鎖雜湊、沒有 pull_request_target;npm ci、lock 檔一起更新;prettier --check 通過;改動都在 plan 修改清單內。

### 處理
使用者決定:失敗通知用 GitHub 內建失敗信(README 寫明);這張就建類型常數表;shared/ 禁用 `useRuntimeConfig`、`useAppConfig` 並寫進架構文件。其餘照主對話建議(🟡 全改、需要決定的照「建議」選項)。
- 盲審 失敗通知:採納 ①,作法第 27 步 README。
- 盲審 `scripts/` 層、`project.json`:保留(plan 修改清單本來就有)。
- 架構 `#app`、`#imports` 擋法無效:採納,作法第 23 步。
- 架構/慣例 入口寫死:採納,作法第 22 步建 `LISTING_TYPES`。
- 架構 shared 讀設定:採納 ①,作法第 23、27 步。
- 架構 斷點放 shared/constants:保留,作法第 27 步寫進架構文件。
- 架構 更新架構文件:採納,作法第 27 步。
- 慣例 間距變數:採納,作法第 24 步(只改等值的)。
- 慣例 錯誤註解:採納,作法第 24 步。
- 慣例 資料夾 README:採納,作法第 26 步。
- 慣例 空 catch:採納,作法第 25 步。
- 慣例 ⚪ console.log、`assetsInlineLimit` 註解:採納,作法第 25 步;其餘 ⚪ 不改。
- 慣例 無對應變數的樣式值、`.btn`/`.linkbtn`、`BREAKPOINTS` 兩份:照建議保留。
- 慣例 建議補進專案知識:留到 S8 回饋時問使用者。

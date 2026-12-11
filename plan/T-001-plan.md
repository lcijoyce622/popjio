---
ticket: T-001
status: done
size: 大
mode: 陪跑
branch: feat/T-001-scaffold
verified: tree:a21e0504d132363379bb046a066ede80f40a731c
updated: 2026-12-11
---

# T-001 plan:建骨架

對應的單:T-001(單放在 `~/code/my-tickets/popjio/tickets/T-001.md`;位置用 `python3 ~/code/ai-config/hooks/scripts/card_location.py` 查)。需求、驗收條件、規格檢查都在單上,這裡只寫工程的部分。實作清單:`.git/task/T-001/brief.md`。

## 契約(工程面)

- 完成條件:單上 AC-1～AC-13 全部通過;另加:型別檢查、lint、排版檢查、單元測試、e2e 在本機與 CI 都過;`npm audit --audit-level=high` 沒有高風險;Node 版本寫死在 `.nvmrc` 與 `package.json` 的 `engines`。
- 不做(工程面):不寫任何功能頁內容與資料讀取(T-002 起);不接 GTM／GA4(T-008);不設自訂網域;不動 `docs/product.md`、`design/`;不把站名字標換成圖形。
- 分流:大(碰到套件、新流程(打包上線)、共用層(全站樣式變數、版面外框)、CI 權限)

## 上游對照

- 技術設計「工作拆分」T-001 列逐項:
  - git 與 GitHub repo → 第 18 步(建 repo 是對外動作,停下等同意)
  - Nuxt + TypeScript → 第 1、2 步
  - 型別檢查、lint(禁用 `v-html`、架構邊界)→ 第 5、6 步
  - Vitest、Playwright → 第 9～11 步
  - 打包與部署 workflow(三種觸發)→ 第 14、15 步
  - CSP → 第 13 步
  - 套件鎖定 → 第 2、16、17 步
  - 設計規範轉成 CSS 變數 → 第 3 步
  - 版面外框 → 第 4 步
- 要先試做:這張單不負責(試做 1 在 T-002)。
- 架構(`docs/architecture.md`):`app/` 放頁面、元件、樣式;`shared/constants/` 放斷點常數;`server/`、`tools/` 這張單不建(lint 邊界照樣寫好)。
- 畫面:`design/mockups/v1-visual.html`(手機頁首頁尾)、`design/mockups/v1-desktop.html`(平板、電腦);token 全部取自 `design/design-system.html` 的 `:root` 變數;logo 用 `design/logo/popjio-logo.svg`。新增元件:`AppHeader`、`AppFooter`;新增 token 檔一份。

## 作法

1. 專案根目錄｜Nuxt 專案｜用 Node 24 建 Nuxt 4.7 最小專案,`srcDir` 為 `app/`,不建範例頁｜新寫,放根目錄｜UI-01
2. `package.json`｜scripts、engines、devDependencies｜scripts:`dev`、`generate`、`preview`(wrangler dev)、`typecheck`、`lint`、`lint:fix`、`format`、`format:check`、`test:unit`、`test:e2e`、`check`;`engines.node` 為 `>=24`;`.nvmrc` 為 `24`;不用 `postinstall`(npm 11.21 預設不跑安裝腳本),改成 `setup`:`nuxt prepare && simple-git-hooks`,README 與 CI 都在 `npm ci` 後跑 `npm run setup`;`overrides` 把 `tar` 升到 `^8.1.7`(修 npm audit 的高風險,使用者決定);套件版本見實作清單｜新寫｜UI-01、ERR-05
3. `app/assets/css/tokens.css`｜全站變數｜照設計規範 `:root` 的顏色、圓角、間距、陰影、字型變數逐一搬過來,`--font-head` 改成 `"Huninn", "Yuanti TC", "PingFang TC", sans-serif`｜沿用 `design/design-system.html` 的 `:root`｜UI-04
4. `app/components/layout/AppHeader.vue`、`AppFooter.vue`、`app/layouts/default.vue`｜版面外框｜頁首:logo(連首頁)、四個入口連結(`/course`、`/model`、`/seeking`、`/space`,文字「我想學」「徵模特」「有人想學」「找空間」)、收藏(`/favorites`);頁尾:免責聲明(`/disclaimer`)、收錄與下架(`/about`)。平板、電腦照 `v1-desktop.html`;手機(767 以下)頁首兩列:第一列 logo 與收藏,第二列四個入口、`overflow-x: auto` 可左右滑(樣式照 `v1-visual.html` 的 `.tabs`),頁尾沿用電腦版並 `flex-wrap: wrap`(使用者決定)｜沿用 `design/mockups/v1-visual.html`、`v1-desktop.html`｜UI-02、UI-03
5. `eslint.config.mjs`｜lint 設定｜`@nuxt/eslint` 產生的設定加上:`vue/no-v-html: error`;`no-restricted-imports` 四組邊界,每組同時擋 `~`／`~~`／`@`／`@@` 別名與相對路徑;另加 `scripts/**` 一組,禁止引用 `app/`、`server/`、`tools/`(見實作清單);關掉與 Prettier 衝突的排版規則｜沿用 `docs/architecture.md`「寫成 lint 的邊界」｜ERR-01、ERR-02
6. `tsconfig.json`、`nuxt.config.ts`｜型別檢查｜`typecheck` 用 `nuxt typecheck`;`tsconfig.json` 用 Nuxt 4 預設的 references(`.nuxt/tsconfig.app.json`、`tsconfig.server.json`、`tsconfig.shared.json`、`tsconfig.node.json`);TypeScript 版本先用 7.0.2,`npm run typecheck` 跑不起來就換 6.0.3,再不行換 5.9.3,選定的版本與原因寫進「自己決定的事」｜新寫｜ERR-05
7. `.prettierrc.json`、`.prettierignore`｜排版｜單引號、不加分號、行寬 100;忽略 `design/`、`docs/`、`plan/`、`sandbox/`、`.output/`、`.nuxt/`、`.wrangler/`｜新寫｜ACT-06、ACT-08
8. `package.json` 的 `simple-git-hooks`、`lint-staged`｜commit 前檢查｜commit 前對暫存的 `*.{ts,vue,mjs}` 跑 `eslint` 與 `prettier --check`,不自動修;安裝後執行 `npx simple-git-hooks` 寫入 hook｜新寫｜ACT-06、ACT-07
9. `shared/constants/layout.ts`｜`BREAKPOINTS`｜`{ tablet: 768, desktop: 1100 }`(手機 767 以下)｜沿用 `design/design-system.html` 的 RWD 規則｜STATE-01
10. `vitest.config.ts`、`tests/unit/layout.test.ts`｜單元測試｜測 `BREAKPOINTS.tablet < BREAKPOINTS.desktop` 且等於 768、1100｜新寫,放 `tests/unit/`｜STATE-01
11. `playwright.config.ts`、`tests/e2e/shell.spec.ts`、`tests/e2e/headers.spec.ts`、`tests/e2e/font.spec.ts`｜e2e｜測試對象是 `npm run generate` 後用 `wrangler dev` 起的站(跟線上一樣會套 `_headers`);只跑 Chromium｜新寫,放 `tests/e2e/`｜UI-02、UI-03、ACT-03、ACT-04
12. `app/assets/css/fonts.css`｜粉圓體｜只引入 `@fontsource/huninn/400.css`(切片版,約 120 片各帶 `unicode-range`;不引入 `chinese-traditional-400.css`,那是單一整套檔);`nuxt.config.ts` 設 `vite: { build: { assetsInlineLimit: 0 } }`,字型切片維持獨立檔,不被轉成 `data:` 塞進 CSS(使用者決定)｜新寫｜ACT-04、ERR-04
13. `public/_headers`｜CSP 與安全標頭｜範本,`script-src` 留一個佔位字 `__INLINE_SCRIPT_HASHES__`:`Content-Security-Policy: default-src 'self'; script-src 'self' __INLINE_SCRIPT_HASHES__ https://www.threads.net https://www.threads.com; frame-src https://www.threads.net https://www.threads.com; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'`。`X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`、`frame-ancestors 'none'` 是單上沒要求、額外加的(防被別站嵌入與猜檔案類型)｜新寫｜ACT-03、ERR-08
13b. `scripts/csp-hash.mjs`｜打包後補 CSP 雜湊值｜讀 `.output/public` 下所有 `.html`,找出沒有 `src` 而且受 `script-src` 管的內嵌 `<script>`(沒有 `type`,或 `type` 為 `module`、`text/javascript`、`importmap`;`application/json` 不算),對內容算 `sha256` 轉 base64,去重排序後以 `'sha256-<值>'` 空格連接,取代 `.output/public/_headers` 的 `__INLINE_SCRIPT_HASHES__`;找不到佔位字或沒有任何雜湊時結束碼 1。`generate` 改成 `nuxt generate && node scripts/csp-hash.mjs`(使用者選嚴格版)｜新寫,放 `scripts/`(打包腳本,不引用 `app/`、`server/`、`tools/`)｜ACT-03、ACT-09、ERR-08
14. `wrangler.jsonc`｜Cloudflare Workers 靜態網站｜`name: "popjio"`、`assets.directory: ".output/public"`、`assets.not_found_handling: "404-page"`、`compatibility_date: "2026-12-11"`｜新寫｜ACT-01
15. `.github/workflows/deploy.yml`｜打包上線｜觸發:`push` 到 `main`、`workflow_dispatch`(workflow 的 `name` 為「更新網站」;`workflow_dispatch` 底下不加任何欄位)、`schedule: "10 16 * * *"`(台北 00:10);`concurrency: { group: deploy, cancel-in-progress: false }`;`permissions: contents: read`;步驟:checkout → setup-node(讀 `.nvmrc`、npm 快取)→ `npm ci` → `npm run setup` → `npm run check` → `npm run test:unit` → `npm run generate` → `npx wrangler deploy`(這一步加 `if: github.ref == 'refs/heads/main'`,其他分支只檢查不部署);外掛鎖雜湊值｜新寫｜ACT-01、ACT-02、STATE-02、ERR-03
16. `.github/workflows/ci.yml`｜PR 檢查｜觸發:`pull_request`;`permissions: contents: read`;步驟:checkout → setup-node → `npm ci` → `npm run setup` → `npm run check` → `npm audit --audit-level=high` → `npm run test:unit` → 安裝 Playwright Chromium → `npm run generate` → `npm run test:e2e`｜新寫｜ERR-05
17. `.github/dependabot.yml`｜自動更新檢查｜`npm` 與 `github-actions` 兩組,每週一次｜新寫｜ERR-06
18. GitHub｜公開 repo `popjio`｜【停點】建 repo 是對外動作:本機都過了以後停下,等使用者同意才 `gh repo create popjio --public --source . --push`;再請使用者在 GitHub 祕密填 `CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID`｜新寫｜ACT-01、ACT-02
19. `README.md`、`.gitignore`｜說明與忽略清單｜README 寫 Node 版本、安裝、開發、檢查、測試、更新網站怎麼按;`.gitignore` 加 `node_modules/`、`.nuxt/`、`.output/`、`dist`、`.wrangler/`、`.env*`、`test-results/`、`playwright-report/`、`sandbox/`、`.claude/settings.local.json`;README 提一句「公開 repo 連續 60 天沒有新 commit,每天的自動更新會被 GitHub 停用,要到 Actions 頁重新啟用」｜新寫｜UI-01、ERR-07
20. `.claude/project.json`｜`commands`、`devServer`｜`install: "npm ci"`、`dev: "npm run dev"`、`check: ["npm run typecheck","npm run lint","npm run format:check"]`、`test: "npm run test:unit && npm run test:e2e"`、`build: "npm run generate"`、`devServer: { port: 3000, url: "http://localhost:3000" }`｜新寫｜—

21. `.vscode/settings.json`、`.vscode/extensions.json`｜存檔自動排版｜settings:`"editor.formatOnSave": true`、`"editor.defaultFormatter": "esbenp.prettier-vscode"`、`"editor.codeActionsOnSave": { "source.fixAll.eslint": "never" }`;extensions 建議 `esbenp.prettier-vscode`、`dbaeumer.vscode-eslint`、`Vue.volar`(使用者決定用 VS Code)｜新寫｜ACT-08

### 改動審查後追加(使用者決定,2026-12-11)

22. `shared/constants/listing.ts`、`app/components/layout/AppHeader.vue`｜`LISTING_TYPES`｜新增 `LISTING_TYPES = [{ code: 'course', label: '我想學' }, { code: 'model', label: '徵模特' }, { code: 'seeking', label: '有人想學' }, { code: 'space', label: '找空間' }] as const` 與 `type ListingType = (typeof LISTING_TYPES)[number]['code']`;頁首四個入口改成由 `LISTING_TYPES` 產生,href 為 `/${code}`｜沿用技術設計「領域」的類型代碼與「擴充點」第一列｜UI-02、STATE-03
23. `eslint.config.mjs`｜`shared/**` 區塊｜`group` 拿掉 `'#app'`、`'#imports'`,`patterns` 另加 `{ regex: '^#(app|imports)(/|$)', message: 'shared/ 只能引用 shared/(docs/architecture.md)' }`;另加 `no-restricted-syntax`:`{ selector: "CallExpression[callee.name=/^use(RuntimeConfig|AppConfig)$/]", message: 'shared/ 不讀站台設定,設定由上層當參數傳入(docs/architecture.md)' }`｜沿用審查實測有效的寫法｜ERR-09
24. `app/layouts/default.vue`、`app/components/layout/AppHeader.vue`、`app/components/layout/AppFooter.vue`｜間距與註解｜數值剛好等於 `--s1`～`--s6`(4/8/12/16/24/40px)的改用變數;沒有對應變數的照舊;刪掉 `AppFooter.vue` 第 1 行錯誤註解;`default.vue` 的 767 斷點上方補註解指向 `shared/constants/layout.ts`｜沿用 `app/assets/css/tokens.css`｜UI-03、UI-04
25. `tests/e2e/headers.spec.ts`、`tests/e2e/font.spec.ts`、`nuxt.config.ts`｜測試與註解｜`headers.spec.ts` 的空 catch 改成只接住訊息含 `Content Security Policy` 的錯誤,其他重新丟出(先實跑確認實際錯誤文字);刪掉 `font.spec.ts` 的 `console.log`;`nuxt.config.ts` 的 `assetsInlineLimit: 0` 上方加註解「字型切片維持獨立檔:CSP font-src 只允許 'self',且只下載用到的字」｜—｜ERR-08、ACT-04
26. `app/README.md`、`shared/README.md`、`scripts/README.md`、`tests/README.md`｜資料夾說明｜各寫:屬於架構文件哪一層、每個檔一句話、改的時候要注意什麼(scripts:csp-hash 會替換 `_headers` 佔位字,generate 一定接著跑;shared:不碰網路、檔案、瀏覽器儲存、站台設定)｜照 coding-rules「資料夾的 README」｜—
27. `docs/architecture.md`、`README.md`｜文件｜架構文件:分層表「頁面」列位置補 `app/layouts/`;「新東西放哪」加 `app/assets/css/`(全站變數、字型、基本樣式)與 `app/components/layout/`(版面共用元件);「不能做的」加「`shared/` 不讀站台設定(`useRuntimeConfig`、`useAppConfig`),設定由上層當參數傳入」;常數說明加「畫面斷點也放 `shared/constants/layout.ts`」;lint 邊界補 `#app`、`#imports`(regex)與 `useRuntimeConfig`、`useAppConfig`。README 加「打包失敗的通知:GitHub 內建失敗信,寄給推程式或按更新網站的人;每天定時那次寄給最後改排程設定的人」｜—｜—

### 完整驗證後追加(使用者決定照設計稿補上,2026-12-11)

28. `shared/constants/listing.ts`、`app/components/layout/AppHeader.vue`｜入口圖示、愛心顏色｜`LISTING_TYPES` 每筆加 `icon`(`course: 'book'`、`model: 'hand'`、`seeking: 'ask'`、`space: 'home'`);頁首入口文字前加 18px 線條圖示(`stroke-width: 1.8`,路徑照 `design/mockups/v1-desktop.html` 的 `EICON`),1099 以下隱藏;收藏愛心 `color: var(--pri)`｜沿用 `v1-desktop.html` 第 41、157、205 行與 `EICON`｜UI-05、STATE-03

## 範圍對照

- AC-1 → 第 1、2、4、19 步;AC-2、AC-3 → 第 5 步;AC-4 → 第 9～11 步;AC-5、AC-6、AC-8 → 第 14、15、18 步;AC-7 → 第 15 步;AC-9 → 第 13、13b 步;AC-10 → 第 3、4 步;AC-11 → 第 19 步與 ERR-07;AC-12 → 第 12 步;AC-13 → 第 7、8、21 步;需求 11「存檔時自動排好」→ 第 21 步。
- 會不會改到需求以外的行為:不會。這是第一份程式;`.claude/project.json` 只補指令欄位。

## 影響範圍

- 工具查到的:還沒有程式,graphify 沒有東西可查;第 20 步把 `impact.tool` 改成 graphify,下一張單起使用。
- 人工補的:`.claude/project.json` 的 `commands` 會被 `/task`、`/verify`、`/release-check` 讀;改完要確認這些指令真的跑得起來(UI-01、ERR-05)。

## 作法選擇

- 選了:Cloudflare Workers 的靜態網站(`wrangler deploy`),由 GitHub Actions 打包後上傳。
- 沒選:Cloudflare Pages(Cloudflare 已建議新專案改用 Workers,Pages 正在併入);Cloudflare 自己連 GitHub 打包(手機 App 按不到「更新網站」,每天定時也要另外設)。
- 選了:commit 前檢查用 `simple-git-hooks` + `lint-staged`。沒選:`husky`(多一層設定檔,功能一樣)。
- 選了:CSP 用嚴格版,打包後算內嵌程式的雜湊值放行(使用者決定)。沒選:`'unsafe-inline'`(XSS 第二道防線失效)、`nuxt-security`(多一個套件,靜態網站支援要實測)。
- 選了:e2e 對 `wrangler dev` 跑。沒選:對 `nuxt preview` 跑(不會套用 `_headers`,測不到 CSP)。

## 階段紀錄

- S1 開工:先把現有文件 commit 到 main(使用者同意),從 main 切 `feat/T-001-scaffold`;大改動,檔位陪跑(預設)。
- S2 釐清:大改動;四題待問已答(Node 24 用 nvm、上線帳號之後給、現在就載入粉圓體、加 Prettier 與 commit 前檢查);單改了四處(使用者同意)。
- S4 實作:sonnet 實作;本機部分完成(第 18 步與上線相關測試待 GitHub、Cloudflare)。停下來問 1 次(CSP 擋 importmap 與字型內嵌、tar 高風險、安裝腳本不執行、暫時檔刪不掉),自己決定 3 次(TypeScript 6.0.3、元件名加 `Layout` 前綴、ACT-06b 測試資料),升級 0 次。實作者收尾時誤殺一個不是它啟動的 `next-server`(port 3000),已告知使用者。使用者決定:暫時檔由主對話刪除、CSP 雜湊加算 importmap 並關掉資產內嵌、tar 用 overrides 升 8.1.7、改用 `npm run setup`。
- S7 送出:合回前打包版全套測試已過(單元 3、e2e 12);上線類測試(STATE-02、ACT-01、ACT-02、ACT-03 線上、ERR-03、ACT-04 實機)等 GitHub repo 與 Cloudflare token,ACT-08 等使用者在 VS Code 操作。
- S8 回饋:新增 `docs/pitfalls.md`(TypeScript 7、npm 11 安裝腳本、Node 版本、CSP 內嵌程式與字型、字型整套檔);`dependabot.yml` 排除 TypeScript 大版本。上線類測試合併後驗。
- S5 驗證後追加:使用者決定照設計稿補入口圖示與愛心顏色(第 28 步),主對話實作,UI-05、STATE-03 先失敗後通過,全部檢查重跑通過。
- S3 plan:Nuxt 4 + Workers 靜態網站 + GitHub Actions;測試四類。plan 審查 🔴 七項、🟡 五項全部採納;使用者決定 CSP 嚴格版、手機頁首兩列、加 VS Code 設定。

## 自己決定的事

- 第 4 步:`app/layouts/default.vue` 用 `<LayoutAppHeader />`、`<LayoutAppFooter />`｜為什麼:Nuxt 會把資料夾名 `layout/` 當元件名前綴,寫 `<AppHeader />` 找不到元件｜錯了的代價:無,檔名照 plan
- ACT-06b:暫時檔加 `defineOptions({ name: 'BadTwo' })`｜為什麼:檔名 `Bad2.vue` 會觸發 `vue/multi-word-component-names`,不加就不是「只有格式錯」｜錯了的代價:無,只影響弄壞驗證的暫時檔
- 第 6 步:TypeScript 用 6.0.3｜為什麼:7.0.2 讓 `nuxt typecheck` 報 `ERR_PACKAGE_PATH_NOT_EXPORTED`(vue-tsc 3.4.1 找不到 `typescript/lib/tsc`),6.0.3 的 `npm run check` 結束碼 0｜錯了的代價:之後 vue-tsc 支援 7 時要再升一次,改一行版本號

## 修改檔案

正式改動:

- [新增] `package.json`、`package-lock.json`、`.nvmrc`、`nuxt.config.ts`、`tsconfig.json`
- [新增] `app/app.vue`、`app/pages/index.vue`、`app/layouts/default.vue`
- [新增] `app/components/layout/AppHeader.vue`、`app/components/layout/AppFooter.vue`
- [新增] `app/assets/css/tokens.css`、`app/assets/css/fonts.css`、`app/assets/css/base.css`
- [新增] `app/assets/images/popjio-logo.svg`(複製自 `design/logo/popjio-logo.svg`)
- [新增] `shared/constants/layout.ts`、`shared/constants/listing.ts`
- [新增] `app/README.md`、`shared/README.md`、`scripts/README.md`、`tests/README.md`
- [新增] `public/_headers`
- [新增] `scripts/csp-hash.mjs`
- [新增] `.vscode/settings.json`、`.vscode/extensions.json`
- [新增] `wrangler.jsonc`
- [新增] `eslint.config.mjs`、`.prettierrc.json`、`.prettierignore`
- [新增] `.github/workflows/deploy.yml`、`.github/workflows/ci.yml`、`.github/dependabot.yml`
- [修改] `.gitignore`
- [修改] `.claude/project.json`

測試、文件、展示:

- [新增] `vitest.config.ts`、`tests/unit/layout.test.ts`、`tests/unit/listing.test.ts`
- [新增] `playwright.config.ts`、`tests/e2e/shell.spec.ts`、`tests/e2e/headers.spec.ts`、`tests/e2e/font.spec.ts`
- [新增] `README.md`
- [修改] `docs/tech-v1.md`(共用接口段改成 `ListingType` 由 `LISTING_TYPES` 推導;決策紀錄一筆)
- [修改] `docs/architecture.md`(分層表加一列「打包腳本 `scripts/`,不引用其他層」;實際路徑與 lint 設定不同時一併更新)

## 測試項目

### 介面(UI)

- [x] **UI-01** 照 README 從零安裝並啟動(AC-1) — ✅ 主對話在乾淨 worktree(複製工作區,不含 node_modules 等產物)跑 `nvm use`(v24.24.0)→`npm ci`(結束碼 0)→`npm run setup`(結束碼 0,`Types generated in .nuxt`)→`npx nuxt dev --port 3123`(3000 改 3123 避開其他專案),`curl` 首頁取得 `<header class="hd">`、`<footer class="ft">` 與「我想學」「收錄與下架」(佐證:指令輸出;來源:真環境;dev 以記下的 PID 結束,worktree 已移除)
  - 前置:`git clone` 到新資料夾(或 `git worktree add` 一份乾淨的)
  - 預期:`nvm use` → `npm ci` → `npm run setup` → `npm run dev` 後打開 `http://localhost:3000` 看到頁首與頁尾
  - 判斷:三個指令結束碼都是 0;頁面有 `header` 與 `footer` 元素;手動
  - 佐證:指令輸出、截圖
- [x] **UI-02** 頁首頁尾內容(AC-1) — ✅ e2e 通過,四個入口、收藏、頁尾連結文字與 href 完全相等(佐證:`npm run test:e2e` 9 passed;來源:wrangler dev 打包版)。先失敗:頁首入口暫時清空後 `toHaveAttribute … failed`(2026-12-11 主對話補跑)
  - 前置:`npm run generate` 後 `wrangler dev`
  - 預期:頁首有 logo 連結(href `/`)、「我想學」「徵模特」「有人想學」「找空間」四個連結(href 依序 `/course`、`/model`、`/seeking`、`/space`)、收藏連結(href `/favorites`);頁尾有「免責聲明」(`/disclaimer`)、「收錄與下架」(`/about`)
  - 判斷:逐個用文字找到連結並比 href 完全相等;自動(`tests/e2e/shell.spec.ts`)
  - 佐證:測試輸出
- [x] **UI-03** 三種寬度外框照設計圖(AC-10) — ✅ e2e 三種寬度通過(無整頁橫向捲軸、四個入口捲進畫面後可見、375 寬入口列 `overflow-x: auto`);與設計稿並排比對,頁首排法、入口圖示、愛心顏色一致,`免費刊登` 依單留給 T-006／T-007(佐證:`npm run test:e2e` 12 passed、`/private/tmp/claude-501/s/105591127427/scratchpad/t001-shots/compare-desktop.png`、`/private/tmp/claude-501/s/105591127427/scratchpad/t001-shots/compare-tablet.png`、`/private/tmp/claude-501/s/105591127427/scratchpad/t001-shots/compare-mobile.png`;設計稿愛心是實心是因為設計稿處於「已有收藏」狀態)
  - 前置:同 UI-02;視窗寬 375、900、1280
  - 預期:三種寬度都沒有整頁橫向捲軸;四個入口都點得到;375 寬時頁首是兩列,入口列可左右滑
  - 判斷:`document.documentElement.scrollWidth <= window.innerWidth`;四個連結各自 `scrollIntoViewIfNeeded()` 後 `isVisible()` 為 true;375 寬時入口列的 `getComputedStyle(el).overflowX === 'auto'`;自動。另與設計圖並排截圖(手機頁首兩列是使用者決定的排法,設計圖沒有),手動比排版
  - 佐證:測試輸出、三張並排截圖
- [x] **UI-04** 主色與字型跟設計規範相同(AC-10) — ✅ e2e 通過,`--pri`=#f0507f、`--pri-text`=#bd2859、`--ink`=#3b2030,h1 第一字型 Huninn(佐證:`npm run test:e2e`)。先失敗:第一輪元件未掛上時 `locator.evaluate` 逾時
  - 前置:同 UI-02
  - 預期:`:root` 的 `--pri` 為 `#F0507F`、`--pri-text` 為 `#BD2859`、`--ink` 為 `#3B2030`;`h1` 的 `font-family` 第一個是 `Huninn`
  - 判斷:`getComputedStyle(document.documentElement).getPropertyValue('--pri').trim().toLowerCase() === '#f0507f'`(另兩個同法);`getComputedStyle(h1).fontFamily.split(',')[0].replace(/["']/g,'').trim() === 'Huninn'`;自動
  - 佐證:測試輸出

### 狀態(STATE)

- [x] **STATE-01** 斷點常數(AC-4) — ✅ `npm run test:unit` 通過(佐證:3 passed)。先失敗:`Cannot find module '../../shared/constants/layout'`
  - 前置:無
  - 預期:`BREAKPOINTS.tablet === 768`、`BREAKPOINTS.desktop === 1100`
  - 判斷:嚴格相等;自動(`tests/unit/layout.test.ts`)
  - 佐證:測試輸出
- [x] **STATE-03** 入口類型常數(AC-1;技術設計擴充點) — ✅ `npm run test:unit` 通過(佐證:3 passed)。先失敗:`Cannot find module '../../shared/constants/listing'`;加 `icon` 後再先失敗一次:`expected [ undefined, undefined, …(2) ] to deeply equal [ 'book', 'hand', 'ask', 'home' ]`
  - 前置:無
  - 預期:`LISTING_TYPES.map(t => t.code)` 為 `['course','model','seeking','space']`,`label` 依序為 `我想學`、`徵模特`、`有人想學`、`找空間`,`icon` 依序為 `book`、`hand`、`ask`、`home`
  - 判斷:`toEqual` 完全相等;自動(`tests/unit/listing.test.ts`)
  - 佐證:測試輸出
- [x] **UI-05** 入口圖示與愛心顏色照設計稿(AC-10;驗證後追加) — ✅ e2e 通過:1280 寬四個入口各有可見 svg,900、375 寬不可見;收藏 svg 顏色 `rgb(240, 80, 127)`(佐證:`npm run test:e2e`)。先失敗:`expect(locator).toHaveCount(expected) failed`(入口裡還沒有 svg)
  - 前置:`npm run generate` 後 `wrangler dev`
  - 預期:1280 寬時四個入口連結裡各有一個看得到的 `svg`;900、375 寬時入口裡的 `svg` 都看不到;收藏按鈕的 `svg` 顏色為 `#F0507F`
  - 判斷:`link.locator('svg').isVisible()` 依寬度為 true／false;`getComputedStyle(svg).color === 'rgb(240, 80, 127)'`;自動(`tests/e2e/shell.spec.ts`)
  - 佐證:測試輸出
- [ ] **STATE-02** 打包流程「排隊 → 執行 → 成功／失敗」(AC-8) — 測不到:要 GitHub repo 與 Cloudflare 祕密;等使用者同意建公開 repo、提供 Cloudflare token,合回 main 後驗
  - 前置:GitHub repo 已建、Cloudflare 祕密已填
  - 步驟:1. 按「更新網站」2. 10 秒內再按一次
  - 預期:第二次狀態為 Queued(Pending),第一次結束後才開始
  - 判斷:Actions 頁兩次執行的開始時間不重疊;手動
  - 佐證:Actions 頁截圖

### 行為(ACT)

- [ ] **ACT-01** 推到 main 自動上線(AC-5) — 測不到:同 STATE-02,合回 main 並推上 GitHub 後驗
  - 前置:repo 已建、祕密已填
  - 步驟:1. 改首頁一個字推到 main 2. 計時
  - 預期:5 分鐘內 Cloudflare 網址看到新字
  - 判斷:從 push 到網頁出現新字的時間 ≤ 300 秒;手動
  - 佐證:Actions 執行時間截圖、網頁截圖
- [ ] **ACT-02** 手機 App 按「更新網站」(AC-6) — 測不到:同 STATE-02,另需使用者用 GitHub 手機 App 操作
  - 前置:GitHub 手機 App 已登入
  - 步驟:1. App → repo → Actions →「更新網站」→ Run workflow(選 main)
  - 預期:5 分鐘內完成並上線
  - 判斷:執行結果 success,時間 ≤ 300 秒;手動(使用者操作,我看 Actions 紀錄)
  - 佐證:Actions 頁截圖
- [ ] **ACT-03** 內容安全政策(AC-9) — 本機打包版已過:e2e 標頭含 `default-src 'self'`、注入外部程式被擋(先失敗:CSP 標頭暫時改名後 ✘);測不到:線上 `curl -I` 要等網站上線(同 STATE-02)
  - 前置:`wrangler dev` 起的站;線上站另測一次
  - 步驟:1. 取首頁回應標頭 2. 在頁面注入 `<script src="https://example.com/x.js">`
  - 預期:標頭有 `content-security-policy` 且含 `default-src 'self'`;注入的程式沒有執行,主控台出現 CSP 違規
  - 判斷:標頭字串包含比對;`page.on('console')` 收到含 `Content Security Policy` 的錯誤;自動(`tests/e2e/headers.spec.ts`),線上手動
  - 佐證:測試輸出、線上 `curl -I` 輸出
- [ ] **ACT-04** 粉圓體在非蘋果環境(AC-12) — 自動部分已過(見 ERR-04、e2e:Huninn 已載入、請求 7 片／共 111 片);測不到:實機部分等網站上線後使用者用 Windows 或 Android 打開
  - 前置:Playwright Chromium(Linux／Windows 環境沒有內建圓體 TC);`wrangler dev` 起的站
  - 步驟:1. 打開首頁 2. 等 `document.fonts.ready`
  - 預期:Huninn 字型確實載入;下載的字型檔只有頁面用到的那幾片
  - 判斷:`[...document.fonts].some(f => f.family.replace(/["']/g,'') === 'Huninn' && f.status === 'loaded')` 為 true;字型請求數 ≥ 1 且 < 切片總數(打包後 `.output/public` 裡檔名符合 `/huninn-(\d+|latin|latin-ext|cyrillic|vietnamese)-400-normal\.[\w-]+\.woff2$/` 的檔數,檔數為 0 時測試失敗);自動(`tests/e2e/font.spec.ts`)。另用 Windows 或 Android 實機看一次,手動
  - 佐證:測試輸出(請求數／總片數)、實機截圖
- [x] **ACT-05** 單元測試與 e2e 範例通過(AC-4) — ✅ `npm run test:unit` 3 passed、`npm run test:e2e` 9 passed,結束碼 0(佐證:指令輸出)
  - 步驟:`npm run test:unit`、`npm run test:e2e`
  - 預期:全部通過
  - 判斷:結束碼 0;自動
  - 佐證:指令輸出
- [x] **ACT-06** commit 前檢查擋下 lint 錯(AC-13) — ✅ 暫存含 `v-html` 的檔後 `git commit` 被 hook 擋下,輸出含 `vue/no-v-html`,HEAD 未變(佐證:實作者實跑輸出;弄壞驗證,檔已刪;hook 設定在審查後未改)
  - 前置:hook 已安裝
  - 資料:新增 `app/components/Bad.vue`,格式正確、只含 `<div v-html="x" />`
  - 步驟:1. `git add` 2. `git commit -m test`
  - 預期:commit 失敗,輸出有 `vue/no-v-html`
  - 判斷:`git commit` 結束碼非 0,`git log -1` 不是這筆;手動(弄壞驗證,做完刪檔並 `git reset`)
  - 佐證:指令輸出
- [x] **ACT-06b** commit 前檢查擋下格式錯(AC-13) — ✅ 只有格式錯的檔 `git commit` 被擋,輸出 `Code style issues found`,HEAD 未變(佐證:實作者實跑;測試資料加 `defineOptions({ name: 'BadTwo' })` 避開元件名規則,見自己決定的事)
  - 前置:hook 已安裝
  - 資料:新增 `app/components/Bad2.vue`,lint 無錯但縮排錯亂、行尾多分號
  - 步驟:1. `git add` 2. `git commit -m test`
  - 預期:commit 失敗,輸出有 Prettier 不符的檔名
  - 判斷:`git commit` 結束碼非 0,`git log -1` 不是這筆;手動(弄壞驗證,做完刪檔並 `git reset`)
  - 佐證:指令輸出
- [x] **ACT-07** 排版指令修好格式(AC-13) — ✅ `npm run format` 後 `format:check` 結束碼 0(佐證:實作者實跑;弄壞驗證,檔已刪)
  - 資料:同 ACT-06 但拿掉 `v-html`
  - 步驟:1. `npm run format` 2. `npm run format:check`
  - 預期:格式被改好,檢查通過
  - 判斷:`format:check` 結束碼 0;手動(做完刪檔)
  - 佐證:指令輸出

- [ ] **ACT-08** VS Code 存檔自動排版(需求 11) — 測不到:要在 VS Code 介面存檔,等使用者操作
  - 前置:VS Code 打開專案,已裝建議的 Prettier 擴充
  - 資料:在 `app/pages/index.vue` 把一行縮排打亂
  - 步驟:1. 存檔
  - 預期:縮排自動修好
  - 判斷:存檔後 `npx prettier --check app/pages/index.vue` 結束碼 0;手動(做完還原)
  - 佐證:操作前後截圖
- [x] **ACT-09** 嚴格 CSP 下頁面正常運作(AC-9) — ✅ e2e 通過,首頁無 CSP 違規、`#__nuxt.__vue_app__` 存在、`_headers` 已填 2 個雜湊(佐證:`npm run test:e2e`)。先失敗:雜湊腳本暫時拿掉 importmap 後 ✘,主控台 `Executing inline script violates … Content Security Policy`(主對話補跑)
  - 前置:`npm run generate` 後 `wrangler dev`
  - 步驟:1. 打開首頁 2. 收集主控台訊息
  - 預期:沒有任何 CSP 違規訊息;Vue 已接手頁面
  - 判斷:主控台沒有含 `Content Security Policy` 的訊息;`document.querySelector('#__nuxt').__vue_app__` 存在;`.output/public/_headers` 不含 `__INLINE_SCRIPT_HASHES__` 且含至少一個 `'sha256-`;自動(`tests/e2e/headers.spec.ts`)
  - 佐證:測試輸出

### 異常與邊界(ERR)

- [x] **ERR-01** 五條架構邊界各違反一次(AC-2) — ✅ 主對話用標準輸入對 eslint 餵 38 種違規引用(五層 × 別名 `~ ~~ @ @@` 與相對路徑),全部報 `no-restricted-imports`;對照組 app 引用 `#shared` 結束碼 0(佐證:指令輸出;弄壞驗證,不寫檔)
  - 資料:暫時檔逐一試這些組合,每個組合各試別名(`~`、`~~`、`@`、`@@`)與相對路徑兩種寫法:`app/` 引用 `server/`、`app/` 引用 `tools/`;`shared/` 引用 `app/`、`server/`、`tools/`;`server/` 引用 `app/`、`tools/`;`tools/` 引用 `app/`、`server/`;`scripts/` 引用 `app/`、`server/`、`tools/`
  - 步驟:`npm run lint`
  - 預期:每個暫時檔都報 `no-restricted-imports`
  - 判斷:逐檔比對 lint 輸出有該檔路徑與規則名;手動(弄壞驗證,做完刪檔)
  - 佐證:lint 輸出
- [x] **ERR-02** `v-html` 被擋(AC-3) — ✅ 標準輸入餵 `<div v-html="x" />` 報 `vue/no-v-html`(佐證:指令輸出;弄壞驗證)
  - 資料:暫時元件含 `<div v-html="x" />`
  - 預期:lint 報 `vue/no-v-html`,等級 error
  - 判斷:`npm run lint` 結束碼非 0;手動(弄壞驗證)
  - 佐證:lint 輸出
- [ ] **ERR-03** 打包失敗時舊版照常(AC-7) — 測不到:同 STATE-02,上線後用分支觸發失敗驗
  - 前置:線上已有一版
  - 步驟:1. 在分支上讓 `npm run check` 失敗(例如型別錯)2. 用 `workflow_dispatch` 指定該分支執行
  - 預期:workflow 失敗、沒有執行 deploy 步驟;線上仍是上一版;GitHub 寄出失敗通知
  - 判斷:Actions 顯示 deploy 步驟 skipped;線上頁面內容與失敗前相同;手動(弄壞驗證)
  - 佐證:Actions 截圖、通知信截圖
- [x] **ERR-04** 字型只載切片,不載整套(AC-12) — ✅ e2e 通過,字型請求檔名都符合切片規則、沒有 `chinese-traditional`(佐證:`npm run test:e2e`;請求 7 片／共 111 片)。先失敗:暫時拿掉 fonts.css 後 ✘(主對話補跑)
  - 前置:同 ACT-04
  - 預期:沒有任何請求載入單一整套的 Huninn 字型檔
  - 判斷:所有字型請求網址符合 `/huninn-(\d+|latin|latin-ext|cyrillic|vietnamese)-400-normal\.[\w-]+\.woff2$/`,而且沒有任何請求網址含 `chinese-traditional`;自動
  - 佐證:測試輸出
- [x] **ERR-05** 檢查指令與 Node 版本(工程條件) — ✅ `npm run check` 結束碼 0;`npm audit --audit-level=high` 結束碼 0(剩 moderate,在 nuxt 依賴的 minimatch,修法要降版 nuxt,不採用);Node 20 `npm ci` 出現 `EBADENGINE … required: { node: '>=24' }`(佐證:指令輸出)
  - 步驟:`nvm use` 後 `npm run check`、`npm audit --audit-level=high`;用 Node 20 跑 `npm ci`
  - 預期:check 結束碼 0;audit 沒有 high 以上;Node 20 安裝時出現 engines 警告
  - 判斷:結束碼與輸出;手動
  - 佐證:指令輸出
- [x] **ERR-06** CI 權限與外掛鎖定(規格:安全) — ✅ 4 個 `uses:` 都是 40 碼雜湊加版本註解;兩個 workflow 頂層 `permissions: contents: read`;無 `pull_request_target`;dependabot 有 npm 與 github-actions(佐證:grep 輸出)
  - 預期:兩個 workflow 都有頂層 `permissions: contents: read`;每個 `uses:` 都是 40 碼雜湊值加版本註解;`dependabot.yml` 有 npm 與 github-actions
  - 判斷:`grep -n "uses:" .github/workflows/*.yml` 每行符合 `@[0-9a-f]{40}`;手動
  - 佐證:grep 輸出
- [x] **ERR-07** repo 沒有金鑰(AC-11) — ✅ `git grep -i` 只找到 `CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}`;`.gitignore` 有 `.env*`(佐證:指令輸出)
  - 步驟:`git grep -n -I -i -E "(api[_-]?key|token|secret|password)\s*[:=]"`,並看 `.gitignore` 有 `.env*`
  - 預期:只出現 workflow 裡 `${{ secrets.X }}` 的引用
  - 判斷:每筆輸出都是 `secrets.` 引用;手動
  - 佐證:指令輸出

- [x] **ERR-08** 被塞進頁面的內嵌程式被擋;雜湊腳本防呆(AC-9) — ✅ 1. e2e 通過,`window.__injected` 為 undefined 且有 CSP 違規(先失敗:CSP 標頭暫時改名後 ✘)2. 刪佔位字後 `node scripts/csp-hash.mjs` 結束碼 1,訊息「找不到佔位字」(佐證:e2e 輸出、指令輸出;來源:wrangler dev 打包版與實作者實跑,弄壞驗證)
  - 前置:同 ACT-09
  - 步驟:1. `page.addScriptTag({ content: 'window.__injected = 1' })` 2. 另外手動:把 `.output/public/_headers` 的佔位字先刪掉再跑 `node scripts/csp-hash.mjs`
  - 預期:1. `window.__injected` 為 undefined,主控台有 CSP 違規 2. 腳本結束碼 1 並說找不到佔位字
  - 判斷:1. 自動(`tests/e2e/headers.spec.ts`)2. 手動(弄壞驗證,做完重新打包)
  - 佐證:測試輸出、指令輸出

- [x] **ERR-09** `shared/` 不能用 Nuxt 畫面函式與站台設定(AC-2;改動審查追加) — ✅ 標準輸入餵 `#imports`、`#app/composables/state` 報 `no-restricted-imports`,`useRuntimeConfig()`、`useAppConfig()` 報 `no-restricted-syntax`(佐證:主對話指令輸出;弄壞驗證)
  - 資料:暫時檔 `shared/_tmpchk_a.ts` 寫 `import { useState } from '#imports'`;`shared/_tmpchk_b.ts` 寫 `import x from '#app/composables/state'`;`shared/_tmpchk_c.ts` 寫 `export const c = () => useRuntimeConfig()`
  - 步驟:`npx eslint shared/_tmpchk_a.ts shared/_tmpchk_b.ts shared/_tmpchk_c.ts`
  - 預期:a、b 報 `no-restricted-imports`;c 報 `no-restricted-syntax`
  - 判斷:逐檔比對輸出的檔名與規則名;手動(弄壞驗證,做完刪檔)
  - 佐證:lint 輸出

### 防呆對照

- 狀態與流程(排隊、失敗不影響線上)→ STATE-02、ERR-03
- 錯誤(打包失敗通知)→ ERR-03
- 權限(只有協作者能按更新網站)→ GitHub 預設:`workflow_dispatch` 只有有寫入權限的人能按;公開 repo 的外人 PR 拿不到祕密。由 ERR-06 一併確認 workflow 沒有 `pull_request_target`
- 顯示(三種寬度)→ UI-03
- 安全(不放金鑰、CSP、CI 最小權限)→ ERR-07、ACT-03、ACT-09、ERR-08、ERR-06

## 測試結果

結果直接勾在上方測試項目。驗證版本:tree:a21e0504d132363379bb046a066ede80f40a731c(S8 補 Dependabot 排除 TypeScript 大版本後重跑 `npm run check` 通過)。

## 驗收把關

`/task` 驗證完派 `acceptance-reviewer` 產出,原樣貼在這裡,不自己填、不改寫。把關版本:tree:1a132ee5d46fe5f5a1b271d1df3f83f396fa597b;第 1 次把關。派的依據:plan 審查有 🔴、審查後改過 plan、實作有自己決定的事。

結論:有待確認的。本機能驗的都過了;上線相關的四條(AC-5～AC-8)還沒驗;AC-1、AC-9、AC-12 各缺一部分佐證。沒有未達成的。

| 驗收條件 | 第一段(只看單和改動) | 結果 | 對應測試 | 改在哪 | 說明 |
|---|---|---|---|---|---|
| AC-1 | 不適用 | ⚠️ 待確認 | UI-01、UI-02、STATE-03 | `README.md:9-14`、`app/layouts/default.vue`、`app/components/layout/AppHeader.vue`、`AppFooter.vue` | UI-02(打包版的頁首頁尾)有 e2e 佐證。UI-01「照 README 從新資料夾啟動」只有一句「實作者實跑」,沒附指令輸出,也沒附 plan 自己要求的截圖;文字寫「三指令」,實際是四個指令 |
| AC-2 | 不適用 | ✅ 達成 | ERR-01、ERR-09 | `eslint.config.mjs:9-101` | 重跑:各層別名與相對路徑都報 `no-restricted-imports`;shared 用 `#imports` 也報;`useRuntimeConfig()` 報 `no-restricted-syntax`;對照組結束碼 0 |
| AC-3 | 不適用 | ✅ 達成 | ERR-02 | `eslint.config.mjs:5` | 重跑,報 `vue/no-v-html` |
| AC-4 | 不適用 | ✅ 達成 | STATE-01、ACT-05 | `tests/unit/*`、`tests/e2e/*`、`vitest.config.ts`、`playwright.config.ts` | 重跑 vitest 3 個測試通過;e2e 沿用 plan 佐證 |
| AC-5 | 不適用 | ⚠️ 待確認 | ACT-01 | `.github/workflows/deploy.yml:3-5,31-35` | 沒勾。要先有 GitHub repo 和 Cloudflare 祕密 |
| AC-6 | 不適用 | ⚠️ 待確認 | ACT-02 | `.github/workflows/deploy.yml:6` | 沒勾。要使用者用手機 App 操作 |
| AC-7 | 不適用 | ⚠️ 待確認 | ERR-03 | `.github/workflows/deploy.yml:26-35` | 沒勾。上線後才能驗 |
| AC-8 | 不適用 | ⚠️ 待確認 | STATE-02 | `.github/workflows/deploy.yml:10-12` | 沒勾。上線後才能驗 |
| AC-9 | 不適用 | ⚠️ 待確認 | ACT-03、ACT-09、ERR-08 | `public/_headers:2`、`scripts/csp-hash.mjs`、`tests/e2e/headers.spec.ts` | 本機打包版佐證對得上;ACT-03 寫了「線上站另測一次」,線上 `curl -I` 沒做卻已打勾 |
| AC-10 | 不適用 | ✅ 達成 | UI-03、UI-04、UI-05 | `app/assets/css/tokens.css:3,6,8,38` | 色值與設計規範一致、標題第一字型 Huninn;並排截圖只有電腦與手機,沒有平板;設計稿愛心實心、實作空心 |
| AC-11 | 不適用 | ✅ 達成 | ERR-07 | `.gitignore:7` | 另用 `grep -r` 連新檔一起掃,只有 `deploy.yml:35` 的祕密引用 |
| AC-12 | 不適用 | ⚠️ 待確認 | ACT-04(沒勾)、ERR-04 | `app/assets/css/fonts.css:1`、`tests/e2e/font.spec.ts` | 只下載用到的切片有佐證(111 片中 7 片);實機沒做 |
| AC-13 | 不適用 | ✅ 達成 | ACT-06、ACT-06b、ACT-07 | `package.json:22-31`、`.git/hooks/pre-commit` | 實作者實跑有具體輸出;hook 已裝 |

- 多做的:大改動不在這裡查
- 超出範圍:沒有
- 影響範圍少列:大改動不在這裡查
- 另外:需求 11「存檔時自動排好」(ACT-08)沒勾,不對應任何驗收條件;系統預設 Node 跑 eslint 會掛掉,README 有寫先 `nvm use`。

把關之後主對話補做(不改程式,驗證版本不變):UI-01 自己重跑從零安裝並附輸出、修正「三指令」;ACT-03 改回沒勾(線上部分等上線);補平板並排圖 `compare-tablet.png`;愛心實心是設計稿處於「已有收藏」狀態。

## 審查結果

- plan 審查:修正後可做;🔴 七項全部採納(使用者決定),詳見 review 檔
- 改動審查:沒有必修;🟡 全部採納,三項由使用者決定(失敗通知用內建信、建類型常數表、shared 禁讀設定),詳見 review 檔
- 完整紀錄:`plan/T-001-review.md`

## 備註

- 粉圓體只有一般粗細(400);標題粗體由瀏覽器合成,UI-03 並排截圖時一起看是否可以接受。
- 上線相關的 ACT-01、ACT-02、STATE-02、ERR-03 要等 GitHub repo 與 Cloudflare 祕密;本機部分先做完。

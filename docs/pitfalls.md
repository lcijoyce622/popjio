# 踩雷紀錄

每條:現象 → 原因 → 怎麼做。只寫查證過的。

## 套件與環境

- **TypeScript 7 讓型別檢查失敗**:`vue-tsc` 3.4.1 還不支援 TypeScript 7,升上去 `npm run typecheck` 就壞。→ 固定在 6.x;`dependabot.yml` 已排除 TypeScript 大版本升級,等 `vue-tsc` 支援再手動升。(T-001)
- **裝完套件沒有 commit 前檢查**:npm 11 預設不執行安裝腳本,`postinstall` 不會跑。→ `npm ci` 之後要再跑 `npm run setup`(產生型別、裝 commit 前檢查)。(T-001)
- **commit 前檢查報 `Object.groupBy is not a function`**:終端機沒切到 Node 24 就 commit,lint-staged 會用系統的舊版 Node 跑 ESLint。→ commit 前先 `nvm use`(同一個 shell)。(T-002)
- **Node 版本不夠**:Nuxt 4.7 與 wrangler 需要 Node 22.22 以上。→ 用 `.nvmrc` 的 24;`nvm use` 要在同一個 shell 裡接著跑指令,放進管線(`nvm use | tail`)會在子程序裡切換,後面的指令還是舊版。(T-001)

## 內容安全政策(CSP)

- **Nuxt 的內嵌程式被擋**:`public/_headers` 的 `script-src` 只放雜湊,Nuxt 打包出的 `<script type="importmap">` 也是內嵌程式。→ `scripts/csp-hash.mjs` 的雜湊要包含 importmap;新增別種內嵌 `<script>` 時,確認它的 `type` 有被算進去。(T-001)
- **字型被擋**:Vite 會把小檔案轉成 `data:` 網址內嵌,CSP 的 `font-src` 不允許 `data:`。→ `nuxt.config.ts` 設 `vite.build.assetsInlineLimit: 0`,不要拿掉。(T-001)
- **粉圓體載入整套字檔**:`@fontsource/huninn/chinese-traditional-400.css` 是不切片的整套。→ 只引入 `400.css`(切片版,瀏覽器只下載用到的字)。(T-001)

## 打包時讀資料

- **服務帳號金鑰被判成「不是有效的 JSON」**:Nuxt 會把內容是 JSON 的 `NUXT_` 環境變數自動轉成物件,`useRuntimeConfig()` 拿到的不是文字。→ 讀這類設定時文字和物件都要接受(`server/services/sheet-source.ts` 的 `parseServiceAccountKey`)。(T-002)

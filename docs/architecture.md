# 揪學 Popjio 架構

更新:2026-12-14(T-007)。來源:`docs/tech-v1.md`。

## 分層

| 層 | 做什麼 | 位置 | 可以引用 |
|---|---|---|---|
| 頁面 | 路由對應的畫面,組合元件 | `app/pages/`、`app/layouts/` | 元件、組合函式、規則、常數、型別 |
| 元件 | 畫面區塊,只吃 props、送事件 | `app/components/` | 組合函式、規則、常數、型別 |
| 組合函式 | 讀資料檔、瀏覽器儲存、統計、離站提醒 | `app/composables/`、`app/plugins/` | 規則、常數、型別 |
| 打包時資料 | 讀試算表、產生資料檔(只在打包時執行) | `server/` | 規則、常數、型別 |
| 規則 | 純函式:解析、檢查、篩選、日期、連結組裝 | `shared/rules/` | 常數、型別 |
| 常數與型別 | 類型、類別、縣市、上限、儲存鍵名、型別 | `shared/constants/`、`shared/types/` | 同層互相引用(型別檔只引用常數推導出的型別) |
| 本機工具 | 營運工具、收資料工具 | `tools/` | 規則、常數、型別 |
| 打包腳本 | 打包後處理(例如補 CSP 雜湊) | `scripts/` | 不引用其他層 |

不能做的:

- `app/` 不引用 `server/`、`tools/`;畫面只讀 `/data/listings.json`。
- `shared/` 不引用 `app/`、`server/`、`tools/`,也不碰網路、檔案、瀏覽器儲存。
- `shared/` 不讀站台設定(`useRuntimeConfig`、`useAppConfig`),設定由上層當參數傳入。
- `server/` 不引用 `app/`、`tools/`。
- `tools/` 不引用 `app/`、`server/`。
- `scripts/` 不引用 `app/`、`server/`、`tools/`。
- 網站不寫試算表;只有 `tools/` 會寫。

## 新東西放哪

| 要加的東西 | 放哪 | 命名 |
|---|---|---|
| 新頁面 | `app/pages/` | 路由路徑(四個入口的列表共用 `app/pages/[type]/index.vue`) |
| 全站錯誤頁(下架、找不到頁面、讀不到資料) | `app/error.vue` | 依網址和狀態碼決定顯示哪一種 |
| 全站變數、字型、基本樣式 | `app/assets/css/` | 小寫檔名 |
| 版面共用元件(頁首、頁尾) | `app/components/layout/` | `PascalCase.vue` |
| 跨頁共用的小元件(載入中、出錯 logo) | `app/components/common/` | `PascalCase.vue` |
| 刊登相關元件(卡片、篩選、類別色塊) | `app/components/listing/` | `PascalCase.vue` |
| 新元件 | `app/components/<區塊>/` | `PascalCase.vue` |
| 讀寫瀏覽器或外部服務的邏輯 | `app/composables/` | `useXxx.ts` |
| 存在瀏覽器的 `id` 清單(收藏、看過) | 一律透過 `app/composables/useStoredIds.ts`;鍵名放 `shared/constants/storage.ts`,清單的加入、移除放 `shared/rules/id-list.ts` | — |
| 進站全畫面動畫 | 元件 `app/components/common/Splash.vue` 掛在 `app/layouts/default.vue`(一般頁與錯誤頁都會播);顯示與否看 `<html>` 有沒有 `has-splash`,這個 class 由 `nuxt.config.ts` 的 `<head>` 內嵌程式加上(開減少動態效果、關掉 JavaScript 時不會有);要等動畫結束才做的事用 `useSplashDone()` | — |
| 前往外部表單前的提示框 | 元件 `app/components/common/FormLeaveDialog.vue` 只掛在 `app/layouts/default.vue`(一般頁和錯誤頁都吃得到);其他地方呼叫 `useFormLeave().request()` | — |
| 離開前確認的對話框外殼 | `app/components/common/ConfirmDialog.vue`(標題、內文用插槽;焦點處理與外觀只在這裡改),離站提醒與前往表單提示框都用它 | — |
| 彈出選單 | 開關邏輯一律用 `app/composables/usePopupMenu.ts`(Esc、點外面、換頁就關);外觀用 `app/assets/css/base.css` 的 `.popmenu`,目前頁首「更多」與詳情「⋯」在用 | — |
| 全站提示條 | 元件 `app/components/common/Toast.vue` 只掛在 `app/layouts/default.vue`;其他地方用 `useToast().show()` 呼叫(不走這個版面的頁面看不到提示) | — |
| 新判斷、計算 | `shared/rules/` | 動詞開頭的 `camelCase` 函式 |
| 新類型、類別、上限 | `shared/constants/` | 大寫常數 |
| 打包時讀外部資料、寫執行摘要、打包期間只執行一次的快取;打包時整份資料的流程(讀設定 → 讀試算表 → 規則 → 下載圖片 → 摘要) | `server/services/` | 小寫連字號檔名 |
| 打包產生的資料檔(只呼叫服務、回傳) | `server/routes/` | 輸出的路徑 |
| 詳情頁要打包哪些網址 | 由列表頁 `app/pages/[type]/index.vue` 在打包時登記;列表頁改名或不打包,詳情頁會整批消失而不報錯,由 `tests/e2e/detail.spec.ts` 的 STATE-02「每一則都有產生頁面」守住 | — |
| 打包用的範例資料 | `server/sample/` | 小寫檔名 |
| 營運指令 | `tools/ops/` | 指令名 |
| 打包後寫回試算表(正式站部署成功後執行) | `tools/ops/`;要寫什麼由打包時用 `shared/rules/` 算好、`server/services/` 寫成檔案交過去 | 指令名 |
| 打包產生的圖片(自助刊登的圖) | `server/routes/images/`;圖片網址由列表頁 `app/pages/[type]/index.vue` 一起登記,因為打包工具只從網頁讀要產生的網址 | 輸出的路徑 |

## 共用的寫法

- 外部表單網址:要帶預填的表單連結一律用 `shared/rules/links.ts` 的 `reportFormLink()` 組(會重新檢查網址);題目代號與選項文字放 `shared/constants/form.ts`,跟線上表單一起改。
- 錯誤格式:成功與失敗用 `{ ok: true, ... } | { ok: false, error }` 區分;打包錯誤為 `BuildError`(見 `docs/tech-v1.md`)。
- 常數和設定:集中在 `shared/constants/`(畫面斷點也放 `shared/constants/layout.ts`);環境變數只在 `nuxt.config` 讀。
- 狀態:流程用字串聯集表示(例如 `'loading' | 'ready' | 'empty' | 'error'`),不用多個布林值拼。
- 版面元件(頁首、頁尾)沒有上層頁面可以傳值,可以自己用 `useRuntimeConfig()` 讀公開設定(例如頁首讀刊登表單網址);一般元件仍從 props 拿(主管決議,2026-12-15)。
- 元件可以直接用讀寫瀏覽器儲存的組合函式(例如愛心按鈕用 `useFavorites`、刊登卡片用 `useSeen`),不必從頁面一層層傳 props;讀寫的細節仍集中在組合函式。
- 刊登卡片 `app/components/listing/ListingCard.vue` 有三處在用:首頁「本週新收錄」、列表頁、收藏頁。收藏頁 `app/pages/favorites.vue` 的卡片格線與斷點是從列表頁 `app/pages/[type]/index.vue` 複製的,改其中一邊的欄數或斷點,另一邊要一起改。

## 長太大的警訊

- 單一檔案超過 300 行(純資料清單不算,例如行政區清單、範例資料)。
- 一個頁面自己寫篩選或檢查,而不是呼叫 `shared/rules/`。

## 寫成 lint 的邊界

由 T-001 寫進 ESLint 設定(`no-restricted-imports`),每條用暫時檔故意違反一次確認會報錯:

- `app/**` 禁止引用 `~~/server/**`、`~~/tools/**`
- `shared/**` 禁止引用 `~/**`、`~~/server/**`、`~~/tools/**`、`#app`、`#imports`(regex),且禁止呼叫 `useRuntimeConfig`、`useAppConfig`
- `server/**` 禁止引用 `~/**`、`~~/tools/**`
- `tools/**` 禁止引用 `~/**`、`~~/server/**`
- `scripts/**` 禁止引用 `~/**`、`~~/server/**`、`~~/tools/**`
- 全專案禁用 `v-html`(`vue/no-v-html` 設為錯誤)

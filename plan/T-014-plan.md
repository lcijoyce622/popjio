---
ticket: T-014
status: done
size: 小
mode: 放手
branch: feat/T-014-logo-splash
verified: tree:f0575391ae019ad0d560d9caf9540168ef1f7645
updated: 2026-12-14
---

# T-014 plan:進站 logo 動畫與空狀態哭臉

對應的單:T-014(單放在個人資料夾,跑 `python3 ~/code/ai-config/hooks/scripts/card_location.py` 找)。實作清單:`.git/task/T-014/brief.md`。

## 契約(工程面)

- 完成條件:單上的驗收條件全部通過;`npm run check`、`npm run test:unit`、開發模式 e2e(`npm run test:e2e:dev`)全過;合併前打包版全套全過。
- 不做(工程面):不改載入中動畫 `CommonPopjioLoading`;不改出錯畫面 `app/error.vue` 的文字;頁首 logo 不做滑過播放;不改 CSP 設定(`scripts/csp-hash.mjs` 會自動把新的內嵌程式算進雜湊)。
- 分流:小(依據:沒碰到 `sizeRules` 的四種情況)。
- 工程決定:
  - 全畫面動畫寫在每頁的 HTML 裡,第一次畫出畫面就開始播,不等程式載入;播完淡出全用 CSS 計時(1.5 秒頂球 + 0.3 秒淡出),點一下跳過才用到程式。
  - 只有瀏覽器有開 JavaScript、而且沒開「減少動態效果」時才顯示:用 `<head>` 裡一行內嵌程式在 `<html>` 加上 `has-splash` class,沒有這個 class 就不顯示(AC-4、AC-8)。
  - 站內換頁不會重新產生 HTML,所以全畫面動畫天然只在整頁載入時出現(AC-2)。
  - 自動測試預設把全畫面動畫關掉(測試輔助檔在頁面載入前注入一段隱藏樣式),只有測動畫的測試打開;不在網站程式裡加測試專用的開關。

## 作法

1. `app/components/common/PopjioLogo.vue`(新)｜`CommonPopjioLogo`｜果凍 P + 小球的 SVG,prop `play: boolean` 為真時加 `play` class 播一次頂球(1.5 秒),`prefers-reduced-motion` 時不播｜SVG 與動畫照 `design/design-system.html:88-94`、`:316`;寫法沿用 `app/components/common/PopjioSad.vue`(`useId` 做漸層 id)｜SPL-05
2. 【難】`app/components/common/Splash.vue`(新)、`app/layouts/default.vue`、`nuxt.config.ts`｜`CommonSplash`｜全畫面網站底色、正中央 120px 的 `CommonPopjioLogo play`;`html.has-splash .splash` 才顯示;1.5 秒後 0.3 秒淡出、最後 `visibility: hidden`;動畫實際結束(`getAnimations().finished`)或點一下就拿掉 `<html>` 的 `has-splash`;`nuxt.config.ts` 的 `app.head.script` 加內嵌程式:沒開減少動態效果就 `document.documentElement.classList.add('has-splash')`｜新寫｜SPL-01～04、SPL-08
3. 【難】`app/components/layout/AppHeader.vue`、`app/composables/useSplashDone.ts`(新)｜頁首 logo｜`<img>` 換成 `CommonPopjioLogo`,在首頁、而且全畫面動畫已結束(`useSplashDone()` 為真,由 `Splash.vue` 收起時設定)時播一次;站內回首頁立刻播;其他頁不播｜沿用 `app/components/layout/AppHeader.vue:31-35`｜SPL-05
4. `app/pages/[type]/index.vue`、`app/pages/favorites.vue`｜沒結果、還沒有收藏｜標題上方加 `<CommonPopjioSad />`｜沿用 `app/components/common/ListingsState.vue` 的用法｜SPL-06、SPL-07
5. `app/assets/css/base.css`｜`.btn`｜加 `text-decoration: none`(連結做成的按鈕不顯示底線)｜沿用 `app/components/detail/DetailContact.vue:63-64` 的做法改成全站｜SPL-07
6. `tests/e2e/helpers/test.ts`｜共用 `test`｜新增選項 `splash`(預設 `false`):為 `false` 時用 `addInitScript` 監看 `<html>`,一出現 `has-splash` 就拿掉(不往頁面插樣式)｜新寫,接在既有 `page` 包裝上｜SPL-01～08、REG-01
7. 文件｜`app/README.md`、`tests/README.md`、`docs/pitfalls.md`(不改,S8 再判斷)｜新元件與測試輔助選項各一行｜—｜—


## 影響範圍

- `app/assets/css/base.css` 的 `.btn` 加「不顯示底線」:頁首「我的收藏」(`app/components/layout/AppHeader.vue`)、詳情頁聯絡按鈕(`app/components/detail/DetailContact.vue`,原本就自己設沒有底線)外觀不變。
- 頁首 logo 從圖片換成 `CommonPopjioLogo`,連結名稱改由 `aria-label="揪學 Popjio 首頁"` 提供,名稱不變;用這個名稱找連結的 `tests/e2e/shell.spec.ts`、`tests/e2e/home.spec.ts` 照樣通過。
- 全畫面動畫放在 `app/layouts/default.vue`,錯誤頁(`app/error.vue`)也會播。

## 作法選擇

- 選了:全畫面動畫寫進 HTML、用 CSS 計時淡出,`<head>` 一行內嵌程式決定要不要顯示。
- 沒選:程式載入後才顯示動畫(會先閃一下頁面、再蓋上動畫);在網站程式裡加「測試時跳過」開關(測試專用的程式混進正式網站)。

## 階段紀錄

- S1 開工:從 `dev`(含 T-013)切 `feat/T-014-logo-splash`;檔位放手(小改動)。
- S2 釐清:判小(沒碰到 `sizeRules`);沒有待問。
- S3 plan:作法 7 步(【難】2 步);測試 SPL 八條對到 AC-1～8,加迴歸一條。
- S4 實作:主對話自己做(兩步【難】、其餘很短);停下來問 0 次、自己決定 0 次、升級 0 次。實作中調整:全畫面動畫改放 `app/layouts/default.vue`(一個地方涵蓋一般頁與錯誤頁);`<html>` 的 class 改名 `has-splash`(跟動畫元素的 `.splash` 撞名);頁首 logo 連結的名稱改用 `aria-label`;SPL-01、SPL-03 只在打包版跑(開發站接上互動比 1.8 秒動畫還久);測試輔助改成看到 `has-splash` 就拿掉,不往頁面插樣式(太早插會讓手機版 viewport 失效)。開發模式全部 e2e:125 過、19 略過。
- S5 驗證:使用者看畫面回報重新整理看不到動畫:Vue scoped 樣式的 `:global(html.has-splash) .splash` 打包後只剩 `html.has-splash`,遮罩規則失效,改成 `:global(html.has-splash .splash)`(頁首同理);收遮罩的時機改成等實際動畫結束(`getAnimations().finished`),不再用固定 1.8 秒。開發站一開始版面未套樣式是開發模式樣式晚到,正式站不會。打包版全套 144 過。
- S5 驗收把關(第 1 次):AC-5 ⚠️,整頁載入時頁首 logo 靠 `html.has-splash` 延後 1.8 秒,遮罩收起時延後跟著消失,動畫直接跳到結束。SPL-05 加「`playState` 是 `running`」(先失敗:`Expected: "running" Received: "finished"`),改成 `useSplashDone()` 控制何時加 `play`,拿掉 `--plogo-delay`;補 `app/README.md`、`tests/README.md`。重驗:開發模式 125 過(19 略過)、打包版全套 144 過(一次 `list.spec.ts` ERR-06 偶發失敗,單獨重跑 5 次全過,是踩雷紀錄「擋網路的測試偶爾失敗」那類,本單沒動)。
- S7 送出:commit `d51e0fd`(程式與 plan);單在個人資料夾另外 commit。
- S8 回饋:寫回踩雷紀錄(`:global` 吃掉選擇器、開發站看不到進站動畫、測試太早插元素讓手機版變寬)與架構文件(進站全畫面動畫放哪、`has-splash`、`useSplashDone`)(使用者同意,2026-12-14)。

## 修改檔案

- [新增] `app/components/common/PopjioLogo.vue` — 會播頂球的 logo
- [新增] `app/components/common/Splash.vue` — 全畫面進站動畫
- [修改] `app/layouts/default.vue` — 放全畫面動畫(一般頁與錯誤頁都用這個版面)
- [修改] `nuxt.config.ts` — `<head>` 內嵌程式決定顯不顯示
- [修改] `app/components/layout/AppHeader.vue` — 頁首 logo 在首頁播一次
- [新增] `app/composables/useSplashDone.ts` — 進站動畫結束了沒
- [修改] `app/pages/[type]/index.vue`、`app/pages/favorites.vue` — 空狀態加哭臉
- [修改] `app/assets/css/base.css` — 連結按鈕不顯示底線
- [修改] `tests/e2e/helpers/test.ts` — 預設關掉全畫面動畫的選項
- [新增] `tests/e2e/splash.spec.ts` — 這張的測試
- [修改] `app/README.md`、`tests/README.md`

## 測試項目

e2e 都用 `tests/e2e/helpers/test.ts` 的 `test`;測動畫的開 `test.use({ splash: true, reducedMotion: 'no-preference' })`。

- [x] **SPL-01** 整頁載入先看到全畫面動畫,播完消失(AC-1;自動) — ✅ 0.3、0.9 秒時遮罩在、logo 頂球中,2.3 秒已淡出(佐證:打包版全套 e2e 144 passed、開發模式 125 passed(19 條上線版限定略過);來源:範例資料打包站;截圖 `sandbox/T-014-進站動畫-300ms.png`)。先失敗:`.splash` 找不到(打包版)
  - 前置:`splash: true`,寬 1280
  - 步驟:1. 打開 `/` 2. 立刻檢查 3. 等 2.5 秒
  - 預期:2. `.splash` 可見,裡面有 `svg.plogo.play` 3. `.splash` 不可見
  - 判斷:`toBeVisible`;`toBeHidden({ timeout: 2500 })`
- [x] **SPL-02** 站內換頁不再出現(AC-2;自動) — ✅ 站內換到 `/course` 後沒有遮罩(佐證:打包版全套 e2e 144 passed、開發模式 125 passed(19 條上線版限定略過);來源:範例資料打包站)。先失敗:`.splash` 找不到
  - 前置:同 SPL-01,打開 `/` 後等 `.splash` 不可見
  - 步驟:1. 按頁首「找老師」 2. 網址變 `/course` 後立刻檢查
  - 預期:`.splash` 不可見
  - 判斷:`toBeHidden({ timeout: 0 })` 換成 `isVisible()` 回 `false`
- [x] **SPL-03** 點一下跳過(AC-3;自動) — ✅ 點一下 500 毫秒內消失(佐證:打包版全套 e2e 144 passed、開發模式 125 passed(19 條上線版限定略過);來源:範例資料打包站)。先失敗:`.splash` 找不到
  - 前置:同 SPL-01
  - 步驟:1. 打開 `/` 2. 點 `.splash` 正中央
  - 預期:500 毫秒內 `.splash` 不可見
  - 判斷:`toBeHidden({ timeout: 500 })`
- [x] **SPL-04** 減少動態效果不播(AC-4;自動) — ✅ 減少動態效果時沒有遮罩、`<html>` 沒有 `has-splash`(佐證:打包版全套 e2e 144 passed、開發模式 125 passed(19 條上線版限定略過);來源:範例資料打包站)。一寫就過:防呆(還沒做動畫時本來就沒有遮罩),由 SPL-01 證明動畫存在
  - 前置:`splash: true`、`reducedMotion: 'reduce'`
  - 步驟:1. 打開 `/`
  - 預期:`.splash` 一開始就不可見;`html` 沒有 `has-splash` class
  - 判斷:`isVisible()` 回 `false`;`classList.contains('has-splash')` 回 `false`
- [x] **SPL-05** 首頁頁首 logo 播一次,其他頁不播(AC-5;自動) — ✅ 遮罩收起後首頁頁首 logo 有 `play` 且 `.pb` 動畫 `playState` 是 `running`、`/course` 沒有、點 logo 回首頁又有,`.pb` 動畫名稱開頭 `plogo-ball`(佐證:打包版全套 e2e 144 passed、開發模式 125 passed(19 條上線版限定略過);來源:範例資料打包站)。先失敗:找不到 `header .logo svg.plogo`;驗收後加的「真的在頂球」:`Expected: "running" Received: "finished"`
  - 前置:同 SPL-01
  - 步驟:1. 打開 `/` 2. 按頁首「找老師」 3. 按頁首 logo 回首頁
  - 預期:1. 全畫面動畫收起後,頁首 `svg.plogo` 有 `play` class,`.pb` 的動畫 `playState` 是 `running`(真的在頂球) 2. 在 `/course` 時沒有 `play` class 3. 回到 `/` 後又有 `play` class,`.pb` 的 `animationName` 開頭是 `plogo-ball`
  - 判斷:`toHaveClass(/play/)`、`not.toHaveClass(/play/)`;`/^plogo-ball/`
- [x] **SPL-06** 沒結果有哭臉(AC-6;自動) — ✅ 哭臉在「這個條件目前沒有刊登」上方(佐證:打包版全套 e2e 144 passed、開發模式 125 passed(19 條上線版限定略過);來源:範例資料打包站)。先失敗:`.state-empty svg.psad` 找不到
  - 前置:打開 `tests/e2e/list.spec.ts` ACT-06 用的沒結果網址
  - 預期:`.state-empty svg.psad` 可見,在「這個條件目前沒有刊登」上方
  - 判斷:`toBeVisible`;哭臉的 `boundingBox().y` 小於標題的
- [x] **SPL-07** 還沒有收藏有哭臉、去逛逛沒底線(AC-7;自動) — ✅ 哭臉出現、「去逛逛」`text-decoration-line` 是 `none`(佐證:打包版全套 e2e 144 passed、開發模式 125 passed(19 條上線版限定略過);來源:範例資料打包站)。先失敗:`.state-empty svg.psad` 找不到
  - 前置:儲存是空的,打開 `/favorites`
  - 預期:`.state-empty svg.psad` 可見;「去逛逛」計算後的 `text-decoration-line` 是 `none`
  - 判斷:`toBeVisible`;字串全等
- [x] **SPL-08** 關掉 JavaScript 內容照常看得到(AC-8;自動) — ✅ 關掉 JavaScript 時沒有遮罩、「本週新收錄」看得到(佐證:打包版全套 e2e 144 passed、開發模式 125 passed(19 條上線版限定略過);來源:範例資料打包站)。一寫就過:防呆(關掉程式時 `<head>` 內嵌程式不會跑,本來就不會有遮罩)
  - 前置:`splash: true`、`javaScriptEnabled: false`(只在打包版跑,開發站關掉程式不會畫出內容)
  - 步驟:1. 打開 `/`
  - 預期:`.splash` 不可見;「本週新收錄」標題可見
  - 判斷:`isVisible()` 回 `false`;`toBeVisible`
- [x] **REG-01** 既有 e2e 全過(影響範圍;自動) — ✅ 開發模式 125 過(19 略過)、打包版全套 144 過、單元 153 過、`npm run check` 過(佐證:打包版全套 e2e 144 passed、開發模式 125 passed(19 條上線版限定略過);來源:範例資料打包站)
  - 預期:開發模式 `npm run test:e2e:dev` 與合併前打包版全套都全過(全畫面動畫預設關掉,不擋既有測試)
  - 判斷:通過數

## 測試結果

結果直接勾在上方測試項目。驗證版本:tree:f0575391ae019ad0d560d9caf9540168ef1f7645。

## 驗收把關

派 `acceptance-reviewer`(小改動)。把關版本:tree:f0575391ae019ad0d560d9caf9540168ef1f7645;第 2 次把關(第 1 次 AC-5 ⚠️:整頁載入時頁首 logo 沒真的頂球,已修並補測試)。

| 驗收條件 | 第一段(只看單和改動) | 結果 | 對應測試 | 改在哪 | 說明 |
|---|---|---|---|---|---|
| AC-1 | 有做到 | ✅ 達成 | SPL-01 | `app/layouts/default.vue:3`、`app/components/common/Splash.vue:30-57`、`nuxt.config.ts:11-18` | 動畫寫在共用版面裡,一般頁和錯誤頁(`app/error.vue:40`)都會播。播放 1.5 秒,接著 0.3 秒淡出。截圖 `sandbox/T-014-進站動畫-300ms.png` 是全畫面置中的 logo |
| AC-2 | 有做到 | ✅ 達成 | SPL-02 | `app/components/common/Splash.vue:9-12` | 播完或點掉後,程式會把 `<html>` 上「顯示動畫」的標記拿掉。站內換頁不會重新產生頁面,所以不會再出現 |
| AC-3 | 有做到 | ✅ 達成 | SPL-03 | `app/components/common/Splash.vue:24` | 只在打包版測。頁面還沒接上互動之前點一下不會跳過;正式站接上互動比 1.8 秒的動畫快,影響很小(推測) |
| AC-4 | 有做到 | ✅ 達成 | SPL-04 | `nuxt.config.ts:16`、`app/components/common/PopjioLogo.vue:172-177` | 開了減少動態效果就不加顯示標記,頁首 logo 的動畫也一起關掉 |
| AC-5 | 有做到 | ✅ 達成 | SPL-05 | `app/components/layout/AppHeader.vue:23-25,35`、`app/components/common/Splash.vue:16-20`、`app/composables/useSplashDone.ts:3-5` | 現在等全畫面動畫真的結束才讓頁首 logo 開始頂球。測試在遮罩收起後檢查到動畫「正在跑」,也測了換到 `/course` 不播、點 logo 回首頁會播。動畫最後一格是原本的樣子(`PopjioLogo.vue:139-141`) |
| AC-6 | 有做到 | ✅ 達成 | SPL-06 | `app/pages/[type]/index.vue:118` | 測試有比對哭臉的位置確實在標題上方 |
| AC-7 | 有做到 | ✅ 達成 | SPL-07 | `app/pages/favorites.vue:54`、`app/assets/css/base.css:114-115` | 測試檢查「去逛逛」算出來的底線設定是「沒有」 |
| AC-8 | 有做到 | ✅ 達成 | SPL-08 | `app/components/common/Splash.vue:31,42-44` | 預設就是不顯示;只有 `<head>` 那行程式有跑時才會出現,關掉 JavaScript 就不會跑 |

- 多做的:沒有。
- 超出範圍:沒有(腳本結果)。
- 影響範圍少列:plan 原本沒有「影響範圍」段,已補(按鈕底線、頁首 logo 連結名稱、錯誤頁也會播)。
- 寫死:`Splash.vue` 的底色漸層照抄 `base.css` 整頁背景,專案沒有共用變數,屬於重複但不算違規。

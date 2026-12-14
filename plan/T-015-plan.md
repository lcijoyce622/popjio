---
ticket: T-015
status: done
size: 小
mode: 放手
branch: feat/T-015-dialog-og
verified: tree:ee726fbc8b1f56af0a554a4c2ee268febcb83a17
updated: 2026-12-14
---

# T-015 plan:離站提醒黑框與分享預覽更新

對應的單:T-015(單放在個人資料夾,跑 `python3 ~/code/ai-config/hooks/scripts/card_location.py` 找)。

## 契約(工程面)

- 完成條件:單上的驗收條件全部通過;`npm run check`、`npm run test:unit`、開發模式 e2e 全過;合併前打包版全套全過。
- 不做(工程面):不改 `useLeaveConfirm` 的流程與一天一次的規則;不改預覽圖版面;詳情頁的分享預覽描述不動。
- 分流:小(依據:沒碰到 `sizeRules` 的四種情況)。

## 根因

- 根因:離站提醒打開時,程式一律把焦點移到「我知道了,前往」(`app/components/detail/DetailLeaveDialog.vue:14`);手機 Safari 把程式移過去的焦點當成要顯示焦點框,全站的 `:focus-visible` 樣式(`app/assets/css/base.css:87`)就畫出黑框。
- 類型:前端
- 最小重現條件:iPhone Safari 點聯絡按鈕打開離站提醒。

## 作法

1. `app/components/detail/DetailLeaveDialog.vue`｜打開時的焦點｜打開前看觸發的按鈕是不是用鍵盤選到的(`document.activeElement` 符合 `:focus-visible`):是 → 焦點移到「我知道了,前往」(照舊);不是(手指、滑鼠點)→ 焦點放在對話框本身(`tabindex="-1"`,對話框本身不畫焦點框)｜沿用原本的 `goBtn.focus()`｜DLG-01、DLG-02(AC-1、AC-2)
2. `design/og/v1.html`、`design/og/popjio-og.png`、`public/og.png`｜預覽圖｜泡泡名稱 `learn` 改「找老師」、`ask` 改「找學生」;用定案版 `#d3` 重新輸出 1200×630,覆蓋兩個 png｜沿用 `design/og/v1.html` 的 `#d3`｜OG-01(AC-3)
3. `app/composables/usePageSeo.ts`、`shared/rules/seo.ts`｜標題｜新增 `pageTitle(title)`:等於站名就回站名,否則回「<頁名>｜揪學 Popjio」;`usePageSeo` 的 `title`、`ogTitle` 都用它;`app/app.vue` 加 `titleTemplate` 讓沒呼叫 `usePageSeo` 的頁(詳情、錯誤頁)分頁標題也一致｜沿用 `shared/constants/seo.ts` 的 `SITE_NAME`｜UNIT-01、TTL-01(AC-4)
4. T-006 補記｜`plan/T-006-plan.md`、單 T-006｜SEO-02、DEP-01 與 AC-4、AC-7 勾上,附上線佐證｜—｜AC-5
5. 文件｜`app/README.md`、`shared/README.md`、`tests/README.md`｜—｜—

## 影響範圍

- `app/app.vue` 的 `titleTemplate`:所有頁面的分頁標題都帶站名,包括詳情頁(「找老師 刊登內容｜揪學 Popjio」)與錯誤頁。
- `usePageSeo` 的 `og:title`:四個入口列表、收藏頁、收錄與下架、免責聲明的分享預覽標題都帶站名;`tests/e2e/info.spec.ts` SEO-01 用「含有」比對,照樣通過。
- `DetailLeaveDialog` 只有詳情頁 `app/pages/p/[id].vue` 在用,`detail.spec.ts` ACT-05、ACT-10 已涵蓋。

## 作法選擇

- 選了:依觸發方式決定焦點放哪(鍵盤 → 按鈕;點擊 → 對話框本身)。
- 沒選:拿掉打開時移焦點的程式(鍵盤使用者要多按 Tab 才到按鈕,T-004 的 ACT-10 也會壞);把按鈕的焦點框整個拿掉(鍵盤使用者看不到焦點在哪)。

## 階段紀錄

- S1 開工:從 `dev`(含 T-006)切 `feat/T-015-dialog-og`;檔位放手(小改動)。
- S2 釐清:判小;沒有待問。
- S3 plan:作法 5 步;測試 UNIT、DLG、OG、TTL、REG。
- S4 實作:主對話自己做;問 0 次、自己決定 0 次、升級 0 次。實作中調整:分頁標題改由 `app.vue` 的 `titleTemplate` 統一加站名(`usePageSeo` 只替 `og:title` 加,避免加兩次);預覽圖用 `design/og/v1.html#d3` 重新輸出。
- S7 送出:commit `bad31a5`;使用者要求上預覽站與正式站(2026-12-14)。
- 上線後:使用者上線後在 Threads 貼 `https://popjio.com`、`https://popjio.com/course`,預覽標題分別是「揪學 Popjio」「找老師｜揪學 Popjio」,預覽圖是新名稱(使用者回報,2026-12-14);iPhone 實機點離站提醒沒有黑框(使用者回報,2026-12-14)。TTL-01、DOC-01 補勾,AC-4、AC-5 達成。
- S8 回饋:寫回踩雷紀錄「程式移過去的焦點,手機 Safari 也畫焦點框」(使用者同意,2026-12-14);TTL-01 手動、DOC-01 等上線後 Threads 實測。

## 修改檔案

- [修改] `app/components/detail/DetailLeaveDialog.vue` — 打開時的焦點依觸發方式
- [修改] `design/og/v1.html`、`design/og/popjio-og.png`、`public/og.png` — 預覽圖泡泡名稱
- [修改] `shared/rules/seo.ts`、`app/composables/usePageSeo.ts`、`app/app.vue` — 標題帶站名
- [修改] `plan/T-006-plan.md` — T-006 上線後驗收補記
- [新增] `tests/e2e/dialog-og.spec.ts`;[修改] `tests/unit/rules/seo.test.ts`
- [修改] `app/README.md`、`shared/README.md`、`tests/README.md`

## 測試項目

- [x] **UNIT-01** 標題組法(AC-4;自動) — ✅ 兩種情況字串全等(佐證:單元 166 passed、開發模式 e2e 136 passed、打包版全套 159 passed;來源:範例資料打包站)。先失敗:`pageTitle is not a function`
  - 預期:`pageTitle('揪學 Popjio')` → `揪學 Popjio`;`pageTitle('找老師')` → `找老師｜揪學 Popjio`
  - 判斷:字串全等
- [x] **DLG-01** 點擊打開時焦點不在按鈕上(AC-1;自動＋手動) — ✅ 滑鼠點開時焦點在 `dialog`、「我知道了,前往」沒有焦點、對話框 `outline-style` 是 `none`(佐證:單元 166 passed、開發模式 e2e 136 passed、打包版全套 159 passed;來源:範例資料打包站);手動:iPhone 15 模擬器(iOS 17)Safari 打開本機打包版 `/p/SAMPLE01` 點聯絡按鈕,離站提醒兩顆按鈕都沒有黑框(截圖 `sandbox/T-015-iPhone-離站提醒.png`)。先失敗:`not.toBeFocused` 失敗(Received: focused)
  - 前置:`mockThreads(page)`,打開 `/p/SAMPLE01`
  - 步驟:1. 滑鼠點「看原貼文,在 Threads 聯絡對方」
  - 預期:對話框打開;`document.activeElement` 是 `dialog`,不是「我知道了,前往」;對話框計算後 `outline-style` 是 `none`
  - 判斷:全等;手動:iPhone 模擬器 Safari 打開預覽站點聯絡按鈕,截圖沒有黑框
- [x] **DLG-02** 鍵盤打開時焦點在按鈕上、有焦點框(AC-2;自動) — ✅ Tab 到聯絡按鈕按 Enter,「我知道了,前往」取得焦點、`outline-style` 是 `solid`(佐證:單元 166 passed、開發模式 e2e 136 passed、打包版全套 159 passed;來源:範例資料打包站)。一寫就過:防迴歸(鍵盤操作原本就正常,這張不能改壞)
  - 前置:同 DLG-01
  - 步驟:1. Tab 到聯絡按鈕 2. 按 Enter
  - 預期:「我知道了,前往」取得焦點,計算後 `outline-style` 是 `solid`
  - 判斷:`toBeFocused`、全等
- [x] **OG-01** 預覽圖泡泡是新名稱(AC-3;手動) — ✅ `public/og.png` 1200×630,四顆泡泡是找老師、徵模特、找學生、找空間;`cmp` 與 `design/og/popjio-og.png` 相同(佐證:看圖、`file`、`cmp` 輸出)
  - 預期:`public/og.png` 為 1200×630,四顆泡泡寫找老師、徵模特、找學生、找空間;`public/og.png` 與 `design/og/popjio-og.png` 內容相同
  - 判斷:看圖;`cmp` 兩檔相同
- [x] **TTL-01** 頁面與預覽標題帶站名(AC-4;自動＋手動) — ✅ 自動部分:`course.html` 的 `<title>` 與 `og:title` 都是「找老師｜揪學 Popjio」,首頁都是「揪學 Popjio」(先失敗:Received \"找老師\")。手動部分:使用者上線後在 Threads 貼 `https://popjio.com`、`https://popjio.com/course`,預覽標題分別是「揪學 Popjio」「找老師｜揪學 Popjio」(使用者回報,2026-12-14)
  - 前置:打包後讀 `course.html`、`index.html`
  - 預期:`course.html` 的 `<title>` 與 `og:title` 都是「找老師｜揪學 Popjio」;`index.html` 都是「揪學 Popjio」;手動:合併後把 `https://popjio.com/course` 貼到 Threads 看預覽標題
  - 判斷:字串全等;手動截圖
- [x] **DOC-01** T-006 上線後驗收補記(AC-5;手動) — ✅ T-006 的 DEP-01、SEO-02 與單上 AC-4、AC-7 都已勾:使用者上線後在 Threads 貼 `https://popjio.com`、`https://popjio.com/course`,預覽標題分別是「揪學 Popjio」「找老師｜揪學 Popjio」,預覽圖是新名稱(使用者回報,2026-12-14);DEP-01 佐證為部署紀錄與 `curl` 狀態碼
  - 預期:T-006 plan 沒有未勾的測試項目;單 T-006 的 AC-4、AC-7 已勾
  - 判斷:檔案內容
- [x] **REG-01** 既有 e2e 全過(影響範圍;自動) — ✅ 開發模式 136 過、打包版全套 159 過,含 `detail.spec.ts` ACT-05、ACT-10(佐證:單元 166 passed、開發模式 e2e 136 passed、打包版全套 159 passed;來源:範例資料打包站)
  - 預期:`detail.spec.ts` 的 ACT-10(鍵盤操作彈窗)、ACT-05(Esc 關閉焦點回按鈕)與全套都過
  - 判斷:通過數

## 測試結果

結果直接勾在上方測試項目。驗證版本:tree:ee726fbc8b1f56af0a554a4c2ee268febcb83a17。

## 驗收把關

派 `acceptance-reviewer`(小改動)。把關版本:tree:ee726fbc8b1f56af0a554a4c2ee268febcb83a17;第 1 次把關。

| 驗收條件 | 第一段(只看單和改動) | 結果 | 對應測試 | 改在哪 | 說明 |
|---|---|---|---|---|---|
| AC-1 | 看不出來(程式邏輯是對的:點擊打開時焦點放在對話框本身,對話框不畫框;實機長相光看程式無法確定) | ✅ 達成 | DLG-01 | `app/components/detail/DetailLeaveDialog.vue:15-18`、`:36`、`:63-65` | 自動測試確認點擊打開後焦點在對話框、外框是 none。我打開了 iPhone 模擬器截圖 `sandbox/T-015-iPhone-離站提醒.png`,兩顆按鈕都沒有黑框。註:截圖是模擬器不是實機;單的規格檢查要求手機、平板、電腦三種寬度,佐證只有手機和電腦,沒有平板 |
| AC-2 | 有做到(用鍵盤打開時焦點移到「我知道了,前往」,全站的鍵盤焦點框樣式照樣會套上) | ✅ 達成 | DLG-02、REG-01 | `DetailLeaveDialog.vue:15,17`;焦點框樣式 `app/assets/css/base.css:87` | 測試按 Tab 到聯絡按鈕再按 Enter,確認按鈕取得焦點、外框是 solid |
| AC-3 | 有做到(設計檔的泡泡名稱已改;看圖四顆泡泡是找老師、徵模特、找學生、找空間) | ✅ 達成 | OG-01 | `design/og/v1.html:92`、`public/og.png` | 我開圖看過;重跑比對,兩張 png 內容相同;尺寸 1200×630 |
| AC-4 | 有做到(og:title 用 `pageTitle` 加站名;首頁標題就是站名,不會重複) | ⚠️ 待確認 | UNIT-01、TTL-01(沒勾)、DOC-01 | `shared/rules/seo.ts:4-6`、`app/composables/usePageSeo.ts:12`、`app/app.vue:8` | 打包產物已經是「找老師｜揪學 Popjio」和「揪學 Popjio」。驗收條件要的是貼到 Threads 看預覽標題,這部分要合併、正式站部署後才測得到 |
| AC-5 | 有做到(T-006 的 plan 與單都勾了,也附了佐證文字) | ⚠️ 待確認 | DOC-01 | `plan/T-006-plan.md:103`、`:115`;T-006 單第 40、43 行 | T-006 的 AC-4 要的是首頁網址;補上的佐證只有 `/course`,也沒附截圖路徑。AC-7 重跑狀態碼對得上 |

- 多做的:沒有。
- 超出範圍:沒有(腳本結果)。
- 寫死:沒有。
- 影響範圍少列:plan 原本沒有「影響範圍」段,已補(分頁標題全站帶站名、各頁 og:title、離站提醒只在詳情頁)。
- 處理:AC-5 依把關意見把截圖存成 `sandbox/T-006-Threads預覽-course.png` 並寫進 T-006 plan;T-006 的 SEO-02 與 AC-4 改回未勾,等 T-015 上線後用首頁網址一起測。

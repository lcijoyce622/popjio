---
ticket: T-006
status: done
size: 小
mode: 放手
branch: feat/T-006-info-seo
verified: tree:6c6d4c90a7f3ed5d079791c9cdc69870af099289
updated: 2026-12-14
---

# T-006 plan:說明頁與 SEO

對應的單:T-006(單放在個人資料夾,跑 `python3 ~/code/ai-config/hooks/scripts/card_location.py` 找)。

## 契約(工程面)

- 完成條件:單上的驗收條件全部通過;`npm run check`、`npm run test:unit`、開發模式 e2e 全過;合併前打包版全套全過。
- 不做(工程面):不改詳情頁既有的檢舉入口(T-004 已用 `formUrlReport`);不改 CSP;正式條文定稿不在程式範圍。
- 分流:小(依據:沒碰到 `sizeRules` 的四種情況;表單在外部,不是外人送資料進網站)。
- 工程決定:
  - 正式網址集中成一個設定 `runtimeConfig.public.siteUrl`(預設 `https://popjio.com`),分享預覽圖、每頁網址、sitemap 都從這裡組;預覽站部署時用環境變數換成預覽站網址,預覽站的分享預覽圖才看得到。
  - 下架與檢舉共用一個表單 `formUrlReport`(T-004 決定);自助刊登表單新增 `formUrlPost`(T-007 建表單後填)。網址沒設定時入口隱藏。
  - sitemap 在打包時產生固定檔 `sitemap.xml`,加 `robots.txt` 指向它;詳情頁沿用 noindex。

## 階段紀錄

- S1 開工:從 `dev`(含 T-014)切 `feat/T-006-info-seo`;檔位放手(小改動)。
- S2 釐清:判小;問「這張要不要接 popjio.com」→ 使用者決定這張就接(2026-12-14),單加需求 7、AC-7、不做 `www` 轉址(使用者同意改單)。表單網址還沒有,入口照單上規格先隱藏。
- S3 plan:作法 11 步;測試 UNIT、INFO、SEO、DEP、REG 五類。
- S4 實作:主對話自己做;問 0 次、自己決定 0 次、升級 0 次。實作中調整:首頁不另外改,用 `app.vue` 的全站預設;說明頁卡片抽成 `InfoCard`;預覽站部署指令加 `--env ""`(明確指定不用 production 設定,`wrangler` 不再警告);詳情頁 ERR-04 的外部連結格式加上設定的表單網址(T-004 AC-11「設定提供的表單網址除外」)。`wrangler deploy --dry-run` 正式站與預覽站兩種都讀得到打包檔。開發模式 e2e 133 過、打包版全套 156 過(第一次全套 `list.spec.ts` ERR-06 偶發失敗,重跑全過)。
- S5 驗收把關(第 1 次):AC-6 ❌(正式站部署設定另外寫死 `https://popjio.com`,改設定那一處正式站不會換;SEO-04 用環境變數打包繞過了),同時列在兩段判定不一樣,把關判對。多做的 `robots.txt`、「看到可疑內容」段:使用者決定保留並改單需求 1、5(2026-12-14)。修:`deploy.yml` 正式站不設網址、UNIT-03 加「不含 `https://popjio.com`」(先失敗);SEO-04 改成只改 `nuxt.config.ts` 實測;補 `app/README.md`(含 T-005 遺留的灰色列舊說明)、`server/README.md`、`shared/README.md`、`tests/README.md`、`docs/tech-v1.md`。重驗:單元 165、開發模式 e2e 134、打包版全套 156 全過。
- S7 送出:commit `421f5ba`(程式與 plan)、`7ae89c9`(技術設計);使用者要求上預覽站與正式站(2026-12-14)。
- S8 回饋:這次沒有要寫回專案知識的(部署拆正式站與預覽站已寫進技術設計決策紀錄);SEO-02 手動、DEP-01 在上線後驗。

## 作法

1. `shared/constants/seo.ts`(新)｜`SITE_NAME`、`OG_IMAGE_PATH`、`PAGE_DESCRIPTIONS`、`SITEMAP_PATHS`｜站名「揪學 Popjio」、預覽圖 `/og.png`、首頁／四入口／兩說明頁的描述文字;sitemap 只列 `/`、`/course`、`/model`、`/seeking`、`/space`、`/about`、`/disclaimer`｜入口沿用 `shared/constants/listing.ts` 的 `LISTING_TYPES`｜UNIT-01
2. `shared/rules/seo.ts`(新)｜`absoluteUrl(siteUrl, path)`、`sitemapXml(siteUrl, paths)`、`robotsTxt(siteUrl)`｜網址去掉結尾斜線後接路徑;sitemap 照 sitemaps.org 0.9 格式;robots 允許全部並寫 `Sitemap:`｜新寫,放 `shared/rules/`｜UNIT-01、UNIT-02
3. `nuxt.config.ts`｜`runtimeConfig.public`｜加 `siteUrl: 'https://popjio.com'`、`formUrlPost: ''`;`prerender.routes` 加 `/about`、`/disclaimer`、`/sitemap.xml`、`/robots.txt`｜沿用 `formUrlReport` 的寫法｜SEO-03、SEO-04
4. `server/routes/sitemap.xml.ts`、`server/routes/robots.txt.ts`(新)｜打包時產生固定檔｜讀 `useRuntimeConfig().public.siteUrl`,回 `sitemapXml`／`robotsTxt`,設 `content-type`｜沿用 `server/routes/data/listings.json.ts` 的寫法(路由只接設定、呼叫規則)｜SEO-03
5. `app/composables/usePageSeo.ts`(新)、`app/app.vue`｜`usePageSeo({ title, description })`｜`useSeoMeta` 設標題、描述、`og:title`、`og:description`、`og:url`(正式網址 + 目前路徑)、`og:image`(正式網址 + `/og.png`)、`og:site_name`、`twitter:card=summary_large_image`;`app.vue` 先用首頁描述設全站預設｜新寫｜SEO-01、SEO-02
6. `app/pages/[type]/index.vue`、`app/pages/favorites.vue`｜各頁(首頁用 `app.vue` 的全站預設)｜改用 `usePageSeo`,描述取 `PAGE_DESCRIPTIONS`｜沿用各頁既有 `useHead` 的標題｜SEO-01
7. `public/og.png`(新)｜分享預覽圖｜複製 `design/og/popjio-og.png`｜—｜SEO-02
8. `app/pages/about.vue`、`app/pages/disclaimer.vue`、`app/components/info/InfoCard.vue`(新)｜兩個說明頁｜每段一張白色卡片 `InfoCard`(`--card`、`--r-card`、`--sh-card`);收錄與下架六段:資料怎麼來的、收錄標準、不收錄的、下架或修改(三天內處理,按鈕開 `formUrlReport`)、自己刊登(按鈕開 `formUrlPost`)、看到可疑內容;免責聲明六段:平台的角色、內容來源與真實性、交易風險自負、按摩整復類特別說明、檢舉與下架、個人資料;按鈕新分頁開(`target="_blank" rel="noopener noreferrer"`),網址經 `reportLink` 檢查,不合格就不顯示｜文字照 `design/mockups/v1-visual.html:446-470`;連結檢查沿用 `shared/rules/links.ts` 的 `reportLink`｜INFO-01～INFO-04
9. `wrangler.jsonc`、`.github/workflows/deploy.yml`｜正式站接網域(驗收後修正:正式站打包不設 `NUXT_PUBLIC_SITE_URL`,只有預覽站在打包指令裡設)｜`wrangler.jsonc` 加 `env.production`(`name: "popjio"`、`routes: [{ "pattern": "popjio.com", "custom_domain": true }]`);`deploy.yml` 正式站改 `wrangler deploy --env production`,預覽站維持 `--name popjio-dev`;預覽站打包時設 `NUXT_PUBLIC_SITE_URL=https://popjio-dev.lcijoyce622.workers.dev`｜沿用 `.github/workflows/deploy.yml:34-46`｜UNIT-03、DEP-01
10. `playwright.config.ts`、`tests/e2e/detail.spec.ts`｜e2e 設定｜打包時帶測試用表單網址 `NUXT_PUBLIC_FORM_URL_REPORT`、`NUXT_PUBLIC_FORM_URL_POST`(`https://docs.google.com/forms/d/e/TEST-REPORT/viewform`、`…/TEST-POST/viewform`);詳情頁 UI-08 改成「有設定就有檢舉入口、新分頁開到該網址」｜「沒設定就隱藏」由單元測試 `reportLink('')` 守住｜INFO-02、REG-01
11. 文件｜`app/README.md`、`server/README.md`、`shared/README.md`、`tests/README.md`、`docs/tech-v1.md`(SEO 與部署段)｜—｜—

## 影響範圍

- `app/app.vue` 設的全站預設(標題「揪學 Popjio」、首頁描述)也會套到沒有自己呼叫 `usePageSeo` 的詳情頁 `app/pages/p/[id].vue` 與錯誤頁 `app/error.vue`:分享詳情頁時預覽是站名加首頁描述。詳情頁不給搜尋引擎收錄,這張不另外處理。
- `tests/e2e/detail.spec.ts` UI-08、ERR-04:e2e 帶測試用表單網址後,檢舉入口會出現,斷言已更新。

## 作法選擇

- 選了:sitemap、robots 用打包時產生的固定檔(打包時讀設定);網域寫進 `wrangler.jsonc` 的正式站設定,跟著程式碼走。
- 沒選:在 Cloudflare 後台手動綁網域(設定不在程式碼裡,換帳號或重建容易漏);sitemap 手寫在 `public/`(網址寫死,違反「換網址只改一處」)。

## 修改檔案

- [新增] `shared/constants/seo.ts`、`shared/rules/seo.ts`
- [新增] `server/routes/sitemap.xml.ts`、`server/routes/robots.txt.ts`
- [新增] `app/composables/usePageSeo.ts`、`app/pages/about.vue`、`app/pages/disclaimer.vue`、`public/og.png`
- [修改] `app/app.vue`、`app/pages/[type]/index.vue`、`app/pages/favorites.vue`
- [新增] `app/components/info/InfoCard.vue` — 說明頁的白色卡片段落(兩頁共用)
- [修改] `nuxt.config.ts`、`wrangler.jsonc`、`.github/workflows/deploy.yml`
- [修改] `playwright.config.ts`、`tests/e2e/detail.spec.ts`
- [新增] `tests/unit/rules/seo.test.ts`、`tests/unit/deploy-config.test.ts`、`tests/e2e/info.spec.ts`
- [修改] `app/README.md`、`server/README.md`、`shared/README.md`、`tests/README.md`、`docs/tech-v1.md`

## 測試項目

- [x] **UNIT-01** 網址組法與 sitemap(AC-5、AC-6;自動) — ✅ 網址組法、sitemap 格式與七個固定路徑都對(佐證:單元 165 passed、開發模式 e2e 134 passed、打包版全套 156 passed;來源:範例資料打包站)。先失敗:`Cannot find module ../../../shared/constants/seo`
  - 預期:`absoluteUrl('https://popjio.com/', '/about')` → `https://popjio.com/about`;`absoluteUrl('https://popjio.com', '/')` → `https://popjio.com/`;`sitemapXml('https://x.test', ['/', '/about'])` 含 `<loc>https://x.test/</loc>`、`<loc>https://x.test/about</loc>`,開頭 `<?xml version="1.0" encoding="UTF-8"?>`,`urlset` 用 `http://www.sitemaps.org/schemas/sitemap/0.9`;`SITEMAP_PATHS` 等於 `['/', '/course', '/model', '/seeking', '/space', '/about', '/disclaimer']`
  - 判斷:字串全等、`toContain`、`toEqual`
- [x] **UNIT-02** robots(AC-5;自動) — ✅ robots 文字全等(佐證:單元 165 passed、開發模式 e2e 134 passed、打包版全套 156 passed;來源:範例資料打包站)。先失敗:同 UNIT-01,找不到模組
  - 預期:`robotsTxt('https://popjio.com')` 等於 `User-agent: *\nAllow: /\nSitemap: https://popjio.com/sitemap.xml\n`
  - 判斷:字串全等
- [x] **UNIT-03** 部署設定:網域只在正式站(AC-7;自動) — ✅ 網域只在 `env.production`、`deploy.yml` 分正式站與預覽站(佐證:單元 165 passed、開發模式 e2e 134 passed、打包版全套 156 passed;來源:範例資料打包站;`wrangler deploy --dry-run` 兩種都讀得到打包檔)。先失敗:`expected undefined to be 'popjio'`;驗收後加的「不含 `https://popjio.com`」:`expected ... not to contain 'https://popjio.com'`
  - 前置:讀 `wrangler.jsonc`(去掉 `//` 註解後 `JSON.parse`)、`.github/workflows/deploy.yml` 文字
  - 預期:最上層沒有 `routes`;`env.production.name` 是 `popjio`、`env.production.routes` 等於 `[{ pattern: 'popjio.com', custom_domain: true }]`;`deploy.yml` 含 `--env production` 與 `--name popjio-dev`,而且不含 `https://popjio.com`(正式網址只寫在 `nuxt.config.ts`)
  - 判斷:`toBeUndefined`、`toEqual`、`toContain`
- [x] **INFO-01** 從頁首選單打開收錄與下架(AC-1;自動) — ✅ 頁首選單進 `/about`,六段標題依序、有「三天內處理」(佐證:單元 165 passed、開發模式 e2e 134 passed、打包版全套 156 passed;來源:範例資料打包站)。先失敗:`.info-card h2` 找不到
  - 步驟:1. 打開 `/` 2. 按頁首「更多」選單 3. 按「收錄與下架」
  - 預期:網址 `/about`;`h1` 是「收錄與下架」;`.info-card h2` 依序是「這裡的資料怎麼來的」「收錄標準」「我們不收錄的」「這是我的貼文,我想下架或修改」「我想自己刊登」「看到可疑內容」;「三天內處理」字樣出現
  - 判斷:文字全等、陣列全等
- [x] **INFO-02** 下架與刊登入口開到設定的表單(AC-3;規格:安全;自動) — ✅ 兩個表單連結 `href` 等於設定、新分頁、`rel` 含 `noopener`(佐證:單元 165 passed、開發模式 e2e 134 passed、打包版全套 156 passed;來源:範例資料打包站;來源:e2e 測試用表單網址)。先失敗:找不到連結
  - 前置:e2e 帶測試表單網址(作法 10)
  - 預期:「填寫下架／修改申請」連結 `href` 是 `https://docs.google.com/forms/d/e/TEST-REPORT/viewform`、`target="_blank"`、`rel` 含 `noopener`;「填寫刊登表單」`href` 是 `…/TEST-POST/viewform`,同樣新分頁
  - 判斷:屬性全等
- [x] **INFO-03** 免責聲明六段(AC-2;自動) — ✅ `/disclaimer` 六段標題依序(佐證:單元 165 passed、開發模式 e2e 134 passed、打包版全套 156 passed;來源:範例資料打包站)。先失敗:`.info-card h2` 找不到
  - 步驟:1. 打開 `/disclaimer`
  - 預期:`h1` 是「免責聲明」;`.info-card h2` 依序是「一、平台的角色」「二、內容來源與真實性」「三、交易風險自負」「四、按摩、整復類特別說明」「五、檢舉與下架」「六、個人資料」
  - 判斷:陣列全等
- [x] **INFO-04** 三種寬度沒有左右捲動(規格:顯示;自動) — ✅ 375、768、1280 三種寬度兩頁都沒有左右捲動(佐證:單元 165 passed、開發模式 e2e 134 passed、打包版全套 156 passed;來源:範例資料打包站)。先失敗:`h1` 找不到(頁面 404)
  - 前置:寬 375、768、1280 各開 `/about`、`/disclaimer`
  - 預期:`document.documentElement.scrollWidth` 不大於 `window.innerWidth`
  - 判斷:數值比較
- [x] **SEO-01** 每頁有自己的標題與描述(需求 4;自動) — ✅ 首頁、找老師、收錄與下架、免責聲明四頁的標題含各自名稱,描述都有值且不同(佐證:單元 165 passed、開發模式 e2e 134 passed、打包版全套 156 passed;來源:範例資料打包站)。先失敗:`expect(received).toBeTruthy()`(拿掉程式補跑)
  - 前置:打包後讀 `.output/public` 的 `index.html`、`course.html`、`about.html`、`disclaimer.html`
  - 預期:四頁的 `<meta name="description">` 都有值、彼此不同;`<title>` 分別含「揪學」「找老師」「收錄與下架」「免責聲明」
  - 判斷:正規表示式取值後比對;只在打包版跑
- [x] **SEO-02** 分享預覽(AC-4;自動＋手動) — ✅ 自動部分 ✅:`og:image`、`og:site_name`、`og:url`、`twitter:card` 都對、`og.png` 存在(佐證:打包版全套 156 passed;先失敗:`og:image` 不符)。手動部分只測了列表頁:上線後把 `https://popjio.com/course` 貼到 Threads,預覽出現預覽圖(圖上有「揪學 Popjio」)與 `popjio.com`(截圖 `sandbox/T-006-Threads預覽-course.png`,2026-12-14);T-015 上線後首頁網址也實測:使用者上線後在 Threads 貼 `https://popjio.com`、`https://popjio.com/course`,預覽標題分別是「揪學 Popjio」「找老師｜揪學 Popjio」,預覽圖是新名稱(使用者回報,2026-12-14)
  - 前置:打包後讀 `index.html`
  - 預期:`og:image` 是 `https://popjio.com/og.png`、`og:site_name` 是「揪學 Popjio」、`og:url` 是 `https://popjio.com/`、`twitter:card` 是 `summary_large_image`;`.output/public/og.png` 存在;手動:合併後把預覽站網址貼到 LINE 或 Threads,看到站名與預覽圖
  - 判斷:屬性全等、`fs.existsSync`;手動截圖
- [x] **SEO-03** sitemap 與 robots(AC-5;自動) — ✅ sitemap 正好七個 `<loc>` 都是 `https://popjio.com` 開頭、沒有 `/p/` 和 `/favorites`;robots 指向 sitemap(佐證:單元 165 passed、開發模式 e2e 134 passed、打包版全套 156 passed;來源:範例資料打包站)。先失敗:`ENOENT ... sitemap.xml`(拿掉程式補跑)
  - 前置:打包後讀 `.output/public/sitemap.xml`、`robots.txt`
  - 預期:sitemap 的 `<loc>` 正好七個,都是 `https://popjio.com` 開頭,沒有 `/p/`、`/favorites`;robots 有 `Sitemap: https://popjio.com/sitemap.xml`
  - 判斷:數量全等、`not.toContain`
- [x] **SEO-04** 換網址只改一處(AC-6;自動) — ✅ 只改 `nuxt.config.ts` 的 `siteUrl` 為 `https://example.test` 打包(驗完改回):`og:url` `https://example.test/`、`og:image` `https://example.test/og.png`、sitemap 與 robots 都換成 `https://example.test`(佐證:指令輸出;來源:範例資料打包)
  - 前置:暫時把 `nuxt.config.ts` 的 `siteUrl` 改成 `https://example.test` 打包一次,驗完改回(驗證時手動跑一次,不放進全套)
  - 預期:`index.html` 的 `og:image`、`og:url` 與 `sitemap.xml` 的網址都變成 `https://example.test` 開頭
  - 判斷:`toContain`;佐證附指令輸出
- [x] **DEP-01** 正式站接上 popjio.com(AC-7;手動) — ✅ 正式站部署紀錄 `Deployed popjio triggers … popjio.com (custom domain)`;`https://popjio.com` 首頁、列表、說明頁、sitemap、robots、`og.png` 都回 200,讀真試算表資料;預覽站仍是 `popjio-dev` 並帶 `noindex`(佐證:GitHub Actions 部署紀錄、`curl` 狀態碼,2026-12-14;T-015 補記)
  - 前置:這張的設定進到 main 並部署
  - 預期:`https://popjio.com` 回 200、內容是正式站;預覽站部署後 `popjio.com` 仍是正式站
  - 判斷:`curl -sI` 狀態碼;手動截圖。進 main 之前測不到,在等使用者決定上線時間
- [x] **REG-01** 既有 e2e 全過(影響範圍;自動) — ✅ 開發模式 133 過(22 略過)、打包版全套 156 過(第一次 `list.spec.ts` ERR-06 偶發失敗,重跑全過);`detail.spec.ts` UI-08、ERR-04 依 T-006 改成有設定表單網址(佐證:單元 165 passed、開發模式 e2e 134 passed、打包版全套 156 passed;來源:範例資料打包站)
  - 預期:開發模式與打包版全套都過;`detail.spec.ts` UI-08 改成有設定時顯示檢舉入口
  - 判斷:通過數

## 測試結果

結果直接勾在上方測試項目。驗證版本:tree:6c6d4c90a7f3ed5d079791c9cdc69870af099289。

## 驗收把關

派 `acceptance-reviewer`(小改動)。把關版本:tree:6c6d4c90a7f3ed5d079791c9cdc69870af099289;第 2 次把關(第 1 次 AC-6 ❌:正式站部署設定另外寫死網址,已修)。

| 驗收條件 | 第一段(只看單和改動) | 結果 | 對應測試 | 改在哪 | 說明 |
|---|---|---|---|---|---|
| AC-1 | 有做到 | ✅ 達成 | INFO-01 | `app/components/layout/HeaderMenu.vue:66`(頁首選單本來就有)、`app/pages/about.vue:18-59` | 五項說明都在。下架按鈕只在表單網址有設定時才出現(`about.vue:37`),符合單上「沒設定就隱藏」 |
| AC-2 | 有做到 | ✅ 達成 | INFO-03 | `app/pages/disclaimer.vue:12-42` | 六段標題、順序都對得上設計稿 |
| AC-3 | 有做到 | ✅ 達成 | INFO-02 | `app/pages/about.vue:10,37`、`nuxt.config.ts:32` | 用新分頁開,並加 `noopener`;網址經過 `reportLink` 檢查,只收 https |
| AC-4 | 看不出來 | ⚠️ 待確認 | SEO-02(沒勾) | `app/composables/usePageSeo.ts:8-18`、`app/app.vue:5`、`public/og.png` | 自動檢查的部分我在現有打包檔上核對過:`index.html` 的 og:image 是 `https://popjio.com/og.png`,站名是「揪學 Popjio」,`og.png` 跟 `design/og/popjio-og.png` 一模一樣。還差實際貼到 LINE 或 Threads 看預覽,要合併後預覽站部署才能做 |
| AC-5 | 有做到 | ✅ 達成 | UNIT-01、UNIT-02、SEO-03 | `shared/constants/seo.ts:23-31`、`server/routes/sitemap.xml.ts:7`、`nuxt.config.ts:36` | 直接看了打包出來的 `sitemap.xml`:正好列七個固定頁,全部是 `https://popjio.com` 開頭,沒有詳情頁也沒有收藏頁;`robots.txt` 有指向 sitemap |
| AC-6 | 有做到 | ✅ 達成 | UNIT-01、SEO-04 | `nuxt.config.ts:36`、`usePageSeo.ts:15-16`、`sitemap.xml.ts:7`、`robots.txt.ts:6`、`.github/workflows/deploy.yml:35-39` | 預覽圖、每頁網址、sitemap、robots 都只從 `siteUrl` 取網址。正式站部署已經不另外寫死網址,只有預覽站會換成預覽站網址。SEO-04 的佐證寫「指令輸出」,但 plan 只寫了結果,沒附原始輸出;要重跑得先改 `nuxt.config.ts`,我不能改檔,所以沒重跑,是靠讀程式確認的 |
| AC-7 | 看不出來 | ⚠️ 待確認 | UNIT-03、DEP-01(沒勾) | `wrangler.jsonc:5-11`、`.github/workflows/deploy.yml:47-59` | 設定是對的:popjio.com 只綁在正式站那組設定,預覽站部署用 `--env ""`,不會帶到網域。但實際打開 `https://popjio.com` 要等進 main 部署後才能測 |

- 多做的:沒有(`robots.txt`、「看到可疑內容」已寫進單的需求 5、需求 1)。
- 超出範圍:沒有(腳本結果)。
- 寫死:`nuxt.config.ts:10` 的 `app.head.title: '揪學 Popjio'` 跟新常數 `SITE_NAME` 重複。
- 影響範圍少列:詳情頁、錯誤頁的分享預覽會用全站預設(站名加首頁描述),已補進「影響範圍」段。

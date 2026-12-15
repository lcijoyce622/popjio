---
ticket: T-017
status: shipped
size: 大
mode: 陪跑
branch: feat/T-017-report-form
verified: tree:99951fb99705cf9d0712b740e75380fbc2a250c5
updated: 2026-12-15
---

# T-017 plan:下架與檢舉表單

對應的單:T-017(放在個人資料夾 `~/code/my-tickets/popjio/tickets/T-017.md`)。需求、驗收條件、規格檢查都在單上,這裡只寫工程的部分。

## 契約(工程面)

- 完成條件:單上的驗收條件全部通過,加上 `npm run check`、`npx vitest run`、開發模式 e2e(`npm run test:e2e:dev`)都過;合回前打包版全套過。
- 不做(工程面):不改分享、收藏按鈕本身的行為與樣式;不改頁首「⋯ 更多」選單的行為(只把它的開關邏輯抽成共用,行為不變);不改自助刊登表單;不做表單回覆的讀取或處理(營運者在試算表看)。
- 分流:大(碰到 sizeRules「外人送資料進來」:表單回覆寫進同一份試算表)。

## 上游對照

- 技術設計:`docs/tech-v1.md` 第 390 行「公開設定 `NUXT_PUBLIC_FORM_URL_*`(下架、檢舉、自助刊登)」;這張照這個做法,把 `FORM_URL_REPORT` 接進部署設定(作法第 9 步)。
- 架構(`docs/architecture.md`):預填網址的組法是純函式,放 `shared/rules/links.ts`;表單題目代號與選項文字是表單的設定,放 `shared/constants/form.ts`(跟自助刊登表單的題目名稱同一處);選單開關邏輯放 `app/composables/`。
- 畫面:詳情頁卡片右上角(`app/pages/p/[id].vue` 的 `.card-actions`)。用既有的 `.iconbtn`(38×38)、頁首選單 `HeaderMenu.vue` 的選單樣式(白底、圓角 `--r-box`、陰影、項目 hover `--pri-soft`);提案截圖在 `sandbox/T-017/`(電腦、手機各三張,使用者選「甲:分享、收藏、三個點」,2026-12-15)。

## 作法選擇

- 範圍擴大(使用者決定,2026-12-15):首頁刊登入口用「依類別逛」下方一行 + 晃動的 P logo(截圖 `sandbox/T-017/晃動P加彈球-*.gif`);其他頁頁首放「我要刊登」;收錄與下架頁維持原排版只改文案。沒選:滿版橫幅(果凍、白卡、霧面、漸層邊框各版都太寬、失衡)、第五顆貼紙、便利貼、深色膠囊、浮動按鈕、泡泡群下方、本週新收錄標題列。
- logo 動畫寫進既有 `PopjioLogo.vue`(新增 `idle` 模式),不另寫一份,之後別處要用會動的 logo 直接用這個元件(使用者要求,2026-12-15)。

- 定案(使用者決定,2026-12-15):詳情頁卡片右上角「分享、收藏、⋯」,⋯ 點開三項「檢舉這則內容」「申請下架這則」「申請修改這則」,每項開表單時預填「是哪一則」和「申請類型」。
- 沒選:詐騙提醒下方小字(現況,太難找);卡片右上角直接放「檢舉」字樣(本人申請下架不直覺);詐騙提醒框最後一行(本人不會去那裡找);主要按鈕下方第二顆按鈕(搶主要按鈕的注意力);選單兩項(本人還要在表單裡自己選下架或修改,多一步);排列乙「收藏、分享、⋯」(收藏位置跟現在不同)。
- 預填用 Google 表單的網址參數(`usp=pp_url&entry.<題目代號>=<值>`),表單分岔設定不用改。題目代號:申請類型 `entry.912360268`、是哪一則 `entry.1338877597`(2026-12-15 從表單預覽頁讀出)。

## 作法

| 步 | 改哪個檔 | 元件或函式 | 改成什麼 | 沿用 | 測試 |
|---|---|---|---|---|---|
| 1 | `shared/constants/form.ts` | 新增 `REPORT_FORM` | `entries: { type: 'entry.912360268', listing: 'entry.1338877597' }`;`types: { report: '檢舉不當內容或疑似詐騙', takedown: '下架我的貼文', edit: '修改我的貼文' }`;`menu: [{ kind: 'report', label: '檢舉這則內容' }, { kind: 'takedown', label: '申請下架這則' }, { kind: 'edit', label: '申請修改這則' }]` | 跟 `FORM_QUESTIONS` 同檔 | UNIT-01 |
| 2 | `shared/rules/links.ts` | 新增 `reportFormLink(base, listingUrl, kind)` | `reportLink(base)` 是 null 就回 null;否則用 `URL` 加 `usp=pp_url`、`REPORT_FORM.entries.type=<types[kind]>`、`REPORT_FORM.entries.listing=<listingUrl>`(`searchParams.set`,原網址已有的參數保留) | `reportLink` | UNIT-01～03 |
| 3 | `app/composables/usePopupMenu.ts`(新) | `usePopupMenu()` | 從 `HeaderMenu.vue` 抽出:`open`、`button`、`box` 三個 ref,`toggle()`、`close(focusButton)`;開著時聽 `keydown`(Esc 關並把焦點還給按鈕)、`pointerdown`(點外面關);換頁關;卸載時拿掉監聽 | `HeaderMenu.vue` 現有邏輯原樣搬 | REG-01、E2E-04 |
| 4 | `app/components/layout/HeaderMenu.vue` | 腳本段 | 改用 `usePopupMenu()`,模板與樣式不動 | 步驟 3 | REG-01 |
| 5 | `app/components/detail/DetailMoreMenu.vue`(新)【難】 | props `listingUrl: string`、`formUrl: string` | 按鈕 `.iconbtn`、`aria-label="這則的更多選項"`(不用「更多」,避免跟頁首選單按鈕同名)、`aria-expanded`、`aria-controls="detail-more-menu"`,直的三個點圖示(三個 `circle r=1.9`,`cx=12`、`cy=5/12/19`,`fill=currentColor`);`<ul id="detail-more-menu" class="menu">` 三個 `<li><a target="_blank" rel="noopener noreferrer" :href="reportFormLink(formUrl, listingUrl, kind)">`,點了關選單(不搶焦點);每項左邊 18px 圖示(檢舉:旗子;下架:向下箭頭加底線;修改:鉛筆);選單 `right:0; top: calc(100% + 6px); min-width: 200px`,樣式照 `HeaderMenu.vue` 的 `.menu`;項目文字 `white-space: nowrap` | `usePopupMenu`、`HeaderMenu.vue` 樣式 | E2E-01～05 |
| 6 | `app/pages/p/[id].vue` | `.card-actions`、`.report`、`.fields` | `.card-actions` 在收藏後面加 `<DetailMoreMenu v-if="reportUrl" :form-url="reportUrl" :listing-url="absoluteUrl(siteUrl, listingPath(listing.id))" />`(import 加 `listingPath`);刪掉 `.report` 區塊和它的樣式;`.fields` 的 `padding-right` 由 84px 改成 130px(三顆按鈕 3×38 加兩個間距),註解改「三顆按鈕」 | `absoluteUrl`、`siteUrl`(同檔已有)、`listingPath`(`shared/rules/links.ts:14`,會編碼 id) | E2E-01、E2E-06、E2E-07 |
| 7 | `app/pages/about.vue` | 「這是我的貼文」「看到可疑內容」兩張 `InfoCard` | 不放任何表單按鈕(需求 4);文字以第 19 步為準 | `InfoCard` | E2E-08、E2E-16 |
| 8 | `app/pages/disclaimer.vue` | 「五、檢舉與下架」 | 「可在每則刊登下方申請」改「可在每則刊登右上角的「⋯」申請」;「三天內處理」改「盡快處理」 | — | E2E-09 |
| 9 | `.github/workflows/deploy.yml` | 打包步驟 env | 加 `NUXT_PUBLIC_FORM_URL_REPORT: ${{ vars.FORM_URL_REPORT }}`(放在 `NUXT_PUBLIC_FORM_URL_POST` 上一行) | 同 `FORM_URL_POST` | UNIT-04 |
| 10 | `docs/product.md` | 第 33、86 行;第 72 行;「## 決策紀錄」 | 第 33、86 行「三天內處理」改「盡快處理」;第 72 行首頁內容補「依類別逛下方的免費刊登一行、其他頁頁首「我要刊登」」;決策紀錄舊句不動,第一條之前加兩條:「- 2026-12-15(T-017):下架與檢舉申請由固定天數改為盡快處理,使用者決定。詳情頁入口改成卡片右上角「⋯」三項(檢舉、申請下架、申請修改),點了開表單並預填是哪一則與申請類型;原本詐騙提醒下方的小字連結與收錄與下架頁的下架按鈕拿掉。」「- 2026-12-15(T-017):自助刊登入口定案:首頁「依類別逛」下方一行(會微微晃動的 P logo + 問句 + 免費刊登按鈕),其他頁頁首「我要刊登」;不採用滿版橫幅、浮動按鈕等。」 | 決策紀錄寫法 | UNIT-05 |
| 11 | `docs/operations.md` | 新增第 12、13 段 | 12「收到下架與檢舉申請怎麼處理」:回覆在「下架申請」分頁;三種申請各一段(檢舉／要求下架 → 自助刊登到已處理取消勾選、整理收錄到總表狀態改已下架;整理收錄想修改 → 照下架處理,對方再用自助刊登表單刊;自己刊登想修改 → 改「已處理」那列的格子,下次更新生效);確認可疑的帳號加進排除名單。13「下架與檢舉表單的設定」:要登入、回覆連到試算表「下架申請」分頁、網址設 GitHub 變數 `FORM_URL_REPORT`、換表單時題目代號會變要改 `shared/constants/form.ts` 的 `REPORT_FORM.entries` | 第 5 段寫法 | DOC-01 |
| 12 | `app/README.md`、`shared/README.md` | 說明 | `app/README.md` 補 `DetailMoreMenu`、`usePopupMenu`、components/home 的 `PostCta.vue`、`PopjioLogo.vue` 的 prop `idle`、`AppHeader.vue` 的「我要刊登」(首頁不放);`shared/README.md` 補 `reportFormLink`、`REPORT_FORM`。`docs/tech-v1.md` 第 63、390 行查過已正確,不改;`docs/manual.md` 不存在,不建 | — | DOC-02 |
| 12b | `app/components/detail/DetailLeaveDialog.vue` | 第 50 行提醒文字 | 「覺得可疑,回來按「檢舉」告訴我們。」改「覺得可疑,回來按右上角「⋯」檢舉。」 | — | E2E-10 |
| 13 | `tests/unit/rules/links.test.ts`、`tests/unit/deploy-config.test.ts`、新增 `tests/unit/copy.test.ts` | 單元測試 | UNIT-01～05 | 既有寫法 | — |
| 14 | `tests/e2e/detail.spec.ts`、`tests/e2e/info.spec.ts`、`tests/e2e/shell.spec.ts`、`tests/README.md` | e2e | UI-08 的檢舉連結斷言改成 E2E-01;INFO-01 的「三天內處理」斷言改「盡快處理」;新增 E2E-02～10;`shell.spec.ts` 補 REG-01 點空白處關閉;`tests/README.md` 補 `copy.test.ts` | `tests/e2e/helpers/test.ts` | — |
| 15 | `app/components/common/PopjioLogo.vue`【難】 | props、樣式 | 加 prop `idle?: boolean`(class `idle`);新增兩組 keyframes:`plogo-idle-p`(P 群組 `.pp` 以底部為軸 rotate -5deg ↔ 5deg,2.4s ease-in-out infinite)、`plogo-idle-ball`(小球 `.pb`:0% 原位 → 10% translate(0,-26px) → 20% 落地壓扁 scale(1.14,.86) → 29% (0,-13px) → 37% 落地 scale(1.08,.92) → 43% (0,-5px) → 49% 落地 → 53%～100% 靜止,2.4s infinite,上升 ease-out、下降 ease-in);`prefers-reduced-motion: reduce` 時 `.idle .pp`、`.idle .pb` 也 `animation: none`。`play` 與 `idle` 同時給時以 `play` 為準 | 既有 `play` 頂球動畫、`.pp`/`.pb` 的 transform-origin | UNIT-06、E2E-13 |
| 16 | `app/components/home/PostCta.vue`(新) | props `formUrl: string` | 一行:`<CommonPopjioLogo idle class="mark" />`(34px,手機 30px,`position:relative; top:-2px`)+ 文字「你也在招生、徵模特或出租空間？」(粉圓字型 700、16px,手機 15px)+「＋ 免費刊登」膠囊按鈕(`.btn.primary`,新分頁開 `formUrl`)。電腦版三樣同一行;手機(767 以下)logo 與文字一行、按鈕下一行,兩行置中。上方一條 `1px dashed rgba(240,80,127,.25)` 分隔線、上下留 `var(--s5)` | `CommonPopjioLogo`、`.btn.primary` | E2E-11、E2E-12 |
| 17 | `app/pages/index.vue` | `.browse` 區塊 | 在 `.browse` 最後放 `<HomePostCta v-if="postUrl" :form-url="postUrl" />`;`postUrl = reportLink(useRuntimeConfig().public.formUrlPost)` | `reportLink` | E2E-11 |
| 18 | `app/components/layout/AppHeader.vue` | 「我的收藏」前面 | `const showPost = computed(() => !!postUrl && route.path !== '/')`;加 `<a v-if="showPost" class="btn post push" :href="postUrl" target="_blank" rel="noopener noreferrer" aria-label="我要刊登">`(白底,跟收藏同一套 `.btn` 頁首樣式,使用者決定 2026-12-15);收藏改成 `:class="{ push: !showPost }"` 並加 `margin-left: var(--s2)`;電腦版(1100 以上)加號 + 「我要刊登」;1099 以下(平板與手機)跟 `.fav` 一樣只留加號,`width:42px; height:42px; padding:0; gap:0`,`.post-text{display:none}`;手機把 `.post` 加進 `.fav,.menu-wrap{order:2}` 那組 | `.btn`、`.fav` 頁首樣式 | E2E-14、E2E-15、REG-04 |
| 19 | `app/pages/about.vue` | 「這是我的貼文」「我想自己刊登」「看到可疑內容」三張卡 | 「這是我的貼文」第一句保留、改全形:「到那則貼文右上角的「⋯」，選「申請下架這則」或「申請修改這則」，我們會盡快處理。」;三點改成:「想下架：我們會直接下架。」「自己刊登的想修改：在表單寫要改成什麼，我們幫你改。」「我們整理收錄的貼文想修改：沒辦法直接改，請先申請下架，再用自助刊登表單自己刊登。」;「我想自己刊登」改成「填表選類型、類別、地區，寫一段簡短說明，留下你的 Threads 或 IG 帳號，可以附最多 5 張圖。我們看過後才會上架，通常在每週更新時出現。」;「看到可疑內容」改成「到那則貼文右上角的「⋯」，選「檢舉這則內容」告訴我們，確認後我們會直接下架。」(使用者決定,2026-12-15) | `InfoCard` | E2E-08、E2E-16 |
| 20 | `shared/constants/form.ts`、`app/composables/useFormLeave.ts`(新)、`app/components/common/FormLeaveDialog.vue`(新)、`app/app.vue` | 前往表單提示框 | 常數 `FORM_LEAVE`(post、report 兩組標題、三點、按鈕字,全形標點);`useFormLeave()` 用 `useState` 存 `{ state: 'closed'\|'open', kind, url }`,`request(event, url, kind)` 擋下預設開啟並打開提示框、`confirm()` 用 `window.open(url, '_blank', 'noopener,noreferrer')` 後關閉、`cancel()` 關閉並把焦點還給原按鈕;對話框外觀、焦點、Esc 處理照 `DetailLeaveDialog.vue`,標題用 `--pri-text` 色加外連圖示;在 `app/layouts/default.vue` 放一個 `<CommonFormLeaveDialog />`(改動審查後從 `app.vue` 移過來,錯誤頁也吃得到)。每次點都跳 | `DetailLeaveDialog.vue`、`useLeaveConfirm.ts` 寫法 | E2E-17、E2E-18 |
| 21 | `AppHeader.vue`、`PostCta.vue`、`about.vue`、`DetailMoreMenu.vue` | 四個入口的點擊 | 連結保留 `href`(沒開 JavaScript 照常開),`@click` 改成 `formLeave.request($event, url, 'post' 或 'report')`;選單項目點了同時關選單 | 步驟 20 | E2E-05、E2E-17、E2E-18 |
| 22 | `app/pages/p/[id].vue` | `.card-actions` | 按鈕間距 0、按鈕寬 34px;`.fields` 讓出 112px(使用者決定,2026-12-15) | — | E2E-06 |
| 23 | `app/components/listing/ListingCard.vue` | 卡片底部 `.account` | 改用 `accountLinks(listing)`(只取 kind、name,不做連結)逐個顯示 `<CommonBrandIcon :kind size=13 />` + 帳號名(不加 @,跟詳情頁一樣);沒有帳號時顯示「自助刊登」 | `accountLinks`、`CommonBrandIcon`、詳情頁 `.accounts` 寫法 | E2E-19 |
| 24 | `AppHeader.vue`、`layout/HeaderPostButton.vue`(新)、`layouts/default.vue`、`app.vue`、`shared/rules/listing-card.ts`、`tests/unit/rules/listing-card.test.ts`、`app/README.md`、`shared/README.md`、`docs/architecture.md`、`docs/tech-v1.md`、`disclaimer.vue`、`DetailLeaveDialog.vue` | 改動審查建議 | 「我要刊登」拆成 `HeaderPostButton.vue`(頁首降到 300 行內);提示框移到 `layouts/default.vue`;刪 `describeListing` 沒人用的 `account` 與測試;README、架構文件(新東西放哪三列、版面元件可讀公開設定)、技術設計模組表補齊;免責聲明與離站提醒那兩句改全形 | 審查建議 | REG-05 |
| 25 | `common/ConfirmDialog.vue`(新)、`DetailLeaveDialog.vue`、`FormLeaveDialog.vue` | 對話框抽共用 | 外殼(焦點處理、樣式、兩顆按鈕)抽成 `ConfirmDialog.vue`,標題與內文用插槽、`tone` 決定標題顏色;兩個提示框改用它(使用者決定,2026-12-15) | 原 `DetailLeaveDialog.vue` | REG-05、E2E-17、E2E-18 |
| 26 | `assets/css/base.css`、`HeaderMenu.vue`、`DetailMoreMenu.vue` | 選單外觀抽共用 | 選單外觀抽成全站 `.popmenu`,兩個選單只留各自差異(使用者決定,2026-12-15) | 原 `HeaderMenu.vue` 的 `.menu` | REG-05、REG-01 |

## 範圍對照

- 頁首「⋯ 更多」選單:只把開關邏輯搬到共用函式,行為不變(Esc、點外面、換頁關閉,焦點回按鈕),由既有 e2e 守住(REG-01)。避不開的原因:詳情頁選單要同一套開關邏輯,不共用就是重複一份。
- 詳情頁:拿掉詐騙提醒下方的小字連結(單上需求 4 要求)。
- 收錄與下架頁、免責聲明頁:只改文字。
- logo 元件:新增 `idle` 動畫,既有 `play`(頁首、進站遮罩)不變,由既有 shell、splash 測試守住(REG-03)。
- 頁首:多一顆「我要刊登」;收藏往右推的方式改成「有我要刊登時由它推、沒有時收藏自己推」(避不開:要讓整組靠右);平板與手機只留加號;REG-04 實際量三種寬度。

## 影響範圍

- `reportLink`:呼叫點 `app/pages/about.vue`、`app/pages/p/[id].vue`;不改它,新函式包在它外面。
- `HeaderMenu.vue`:只在 `AppHeader.vue` 用;e2e `tests/e2e/` 有頁首選單測試(搜「更多」)。
- `.fields` 的 `padding-right`:只在詳情頁。
- 既有測試寫死舊行為:`tests/e2e/detail.spec.ts` UI-08(找「檢舉／這是我的貼文,申請下架」連結)、`tests/e2e/info.spec.ts` INFO-01(「三天內處理」)。
- 部署設定:`tests/unit/deploy-config.test.ts`。
- `PopjioLogo.vue`:用在 `AppHeader.vue`(`:play`)、`Splash.vue`(`play`);新 prop 不影響這兩處。
- `AppHeader.vue`:全站每頁;既有 `tests/e2e/shell.spec.ts` 頁首測試(兩種寬度、收藏按鈕顏色)要照跑。

## 測試項目

e2e 用 `playwright.config.ts` 已設的測試表單網址 `https://docs.google.com/forms/d/e/TEST-REPORT/viewform`、範例資料 `SAMPLE01`。

### 規則(自動)

- [x] **UNIT-01** 三種申請類型的預填網址(AC-2、需求 5)— 自動 — ✅ 三種類型各自帶對 entry 參數(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:`TypeError: reportFormLink is not a function`
  - 前置:`reportFormLink('https://docs.google.com/forms/d/e/X/viewform', 'https://popjio.lcijoyce622.workers.dev/p/ABC', kind)`
  - 預期:kind=`report` 的結果用 `new URL()` 解析後,`searchParams.get('usp')==='pp_url'`、`get('entry.912360268')==='檢舉不當內容或疑似詐騙'`、`get('entry.1338877597')==='https://popjio.lcijoyce622.workers.dev/p/ABC'`;`takedown` → `下架我的貼文`;`edit` → `修改我的貼文`;pathname 是 `/forms/d/e/X/viewform`
  - 判斷:`toBe` 逐一比對
- [x] **UNIT-02** 表單網址沒設定或不是 https → 回 null(規格:錯誤)— 自動 — ✅ 空字串、http 開頭都回 null(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:`TypeError: reportFormLink is not a function`
  - 前置:base 為 `''`、`'http://forms.gle/x'`
  - 預期:`null`
  - 判斷:`toBeNull`
- [x] **UNIT-03** 原網址已帶參數時保留(例如 `?hl=zh-TW`)— 自動 — ✅ 原有 `hl=zh-TW` 保留,三個預填參數都在(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:`TypeError: reportFormLink is not a function`
  - 前置:base `https://docs.google.com/forms/d/e/X/viewform?hl=zh-TW`
  - 預期:`get('hl')==='zh-TW'`,且三個預填參數都在
  - 判斷:`toBe`
- [x] **UNIT-04** 部署設定把 `FORM_URL_REPORT` 接進打包(AC-5)— 自動 — ✅ deploy.yml 含 `NUXT_PUBLIC_FORM_URL_REPORT: ${{ vars.FORM_URL_REPORT }}`(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:`expected 'name: 更新網站…' to contain 'NUXT_PUBLIC_FORM_URL_REPORT…'`
  - 前置:讀 `.github/workflows/deploy.yml`
  - 預期:含 `NUXT_PUBLIC_FORM_URL_REPORT: ${{ vars.FORM_URL_REPORT }}`
  - 判斷:`toContain`
- [x] **UNIT-05** 網站文字與產品規劃沒有「三天內」(AC-9)— 自動 — ✅ app/ 與產品規劃(決策紀錄前)沒有「三天內」,about、disclaimer 含「盡快處理」(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:`about.vue` 含「三天內」
  - 前置:讀 `app/` 底下所有 `.vue`、`.ts` 檔,和 `docs/product.md` 從開頭到「## 決策紀錄」之前那段(決策紀錄保留歷史原句)
  - 預期:都不含 `三天內`;`docs/product.md` 決策紀錄含 `2026-12-15(T-017)`;`app/pages/about.vue`、`app/pages/disclaimer.vue` 含 `盡快處理`
  - 判斷:`not.toContain`、`toContain`

### 畫面(自動,e2e)

- [x] **E2E-01** 詳情頁右上角三個點有三項,各自預填(AC-2、AC-5)— 自動 — ✅ 「⋯」三項名稱、target、noopener、預填參數都對(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:`locator.click` 逾時,找不到「這則的更多選項」
  - 前置:`/p/SAMPLE01`
  - 步驟:點 `.card-actions` 裡 `aria-label="這則的更多選項"` 的按鈕
  - 預期:選單三個連結,名稱依序「檢舉這則內容」「申請下架這則」「申請修改這則」;每個 `target="_blank"`、`rel` 含 `noopener`;`href` 用 `new URL()` 解析後 `entry.912360268` 分別是三種類型、`entry.1338877597` 是 `<siteUrl>/p/SAMPLE01`(siteUrl 用測試設定的值)
  - 判斷:`toHaveText`、`toHaveAttribute`、解析後 `toBe`
- [x] **E2E-02** 三顆按鈕的順序是分享、收藏、更多(使用者決定)— 自動 — ✅ aria-label 依序分享、收藏、這則的更多選項(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:按鈕清單不等於三顆
  - 前置:`/p/SAMPLE01`
  - 預期:`.card-actions` 底下按鈕的 `aria-label` 依序 `分享`、`收藏`、`這則的更多選項`
  - 判斷:`toEqual`
- [x] **E2E-03** 詐騙提醒下方的小字連結拿掉(需求 4)— 自動 — ✅ 舊的小字連結與 `.report` 數量 0(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:連結數量不是 0
  - 前置:`/p/SAMPLE01`
  - 預期:找不到名稱「檢舉／這是我的貼文,申請下架」的連結;`.report` 數量 0
  - 判斷:`toHaveCount(0)`
- [x] **E2E-04** 選單 Esc 關閉、焦點回按鈕;點外面關閉 — 自動 — ✅ Esc 關閉且焦點回按鈕、點外面關閉(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:`locator.click` 逾時,找不到按鈕
  - 前置:`/p/SAMPLE01` 打開選單
  - 步驟:按 Esc;再打開,點頁面標題「刊登內容」
  - 預期:按 Esc 後選單隱藏、`document.activeElement` 是「這則的更多選項」按鈕、`aria-expanded="false"`;點外面後選單隱藏
  - 判斷:`toBeHidden`、`toBeFocused`、`toHaveAttribute`
- [x] **E2E-05** 點選單裡的項目後選單關閉 — 自動 — ✅ 點「申請下架這則」後選單收起、跳出「要前往申請表單」(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:拿掉提示框時 `toBeVisible` 失敗(第二輪改成先跳提示框)
  - 前置:`/p/SAMPLE01` 打開選單;先 `context.route('https://docs.google.com/**', r => r.abort())`,攔下新分頁(`context.waitForEvent('page')` 後關掉)
  - 步驟:點「申請下架這則」
  - 預期:開出新分頁,原頁選單隱藏
  - 判斷:`toBeHidden`
- [x] **E2E-06** 手機版標籤不被三顆按鈕壓到(AC-12、AC-21)— 自動 — ✅ 360 寬標籤右邊界 ≤ 按鈕左邊界,至少一個同列(按鈕寬 34、讓出 112px 後重跑仍過)(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:一寫就過;弄壞驗證:padding 改回 84px → `Expected <= 213, Received 234.28`,已還原
  - 前置:viewport 360×800,`/p/SAMPLE01`;標籤選擇器 `.fields .tags > *`(`app/components/detail/DetailFields.vue`)
  - 預期:每個跟 `.card-actions` 垂直範圍重疊的標籤,`boundingBox` 右邊界 ≤ `.card-actions` 左邊界
  - 判斷:數值 `toBeLessThanOrEqual`;至少要有一個標籤跟按鈕同一列(`toBeGreaterThan(0)`),否則測試沒意義
  - 弄壞驗證(第 1 種:改既有樣式):暫時把 `.fields` 的 `padding-right` 改回 84px 跑一次,要看到失敗;不會失敗就換成標籤較多的範例 `S-20260920-090000` 或寬度 320 再試,直到改回 84px 會失敗為止
- [x] **E2E-07** 自助刊登那則也有三個點(子類型)— 自動 — ✅ 自助刊登 `S-20260920-090000` 也有三項、預填該則網址(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:`locator.click` 逾時
  - 前置:範例資料「已處理」分頁 A 列那則自助刊登 `/p/S-20260920-090000`(T-016 加的,勾通過)
  - 預期:同 E2E-01 的三項,`entry.1338877597` 是那則的網址
  - 判斷:同 E2E-01
- [x] **E2E-08** 收錄與下架頁:盡快處理、導到貼文右上角「⋯」、沒有下架表單按鈕(AC-3、AC-8)— 自動 — ✅ 卡片含第 19 步原文與「確認後我們會直接下架。」,卡內連結 0(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:卡片文字是舊的半形版
  - 前置:`/about`
  - 預期:「這是我的貼文,我想下架或修改」卡片含第 19 步第一句與三點原文;「看到可疑內容」卡片含「到那則貼文右上角的「⋯」，選「檢舉這則內容」告訴我們，確認後我們會直接下架。」;兩張卡片內連結數 0;整頁沒有名稱「填寫下架／修改申請」的連結
  - 判斷:`toContainText`、`toHaveCount(0)`
- [x] **E2E-09** 免責聲明「五、檢舉與下架」改成右上角與盡快處理(AC-9、AC-13)— 自動 — ✅ 免責聲明含右上角「⋯」與盡快處理,不含三天、填表,沒有連結(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:找不到卡片／舊文字
  - 前置:`/disclaimer`
  - 預期:那張卡片含「右上角的「⋯」」和「盡快處理」,不含「三天」
  - 判斷:`toContainText`、`not.toContainText`

- [x] **E2E-10** 離站提醒的文字指向右上角「⋯」— 自動 — ✅ 離站提醒含「回來按右上角「⋯」檢舉」(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:等不到離站提醒的新文字
  - 前置:`/p/SAMPLE01`,點「看原貼文,在 Threads 聯絡對方」開出離站提醒(攔掉外部請求)
  - 預期:提醒裡含「回來按右上角「⋯」檢舉」,不含「按「檢舉」」
  - 判斷:`toContainText`、`not.toContainText`

### 迴歸(自動)

- [x] **REG-01** 頁首「⋯ 更多」選單照舊:打開、Esc 關閉焦點回按鈕、點外面關、點「收錄與下架」換頁後關 — 自動 — ✅ 頁首選單兩種寬度 Esc 關閉、點空白處關閉、換頁關閉照舊(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:迴歸,改前就會過(抽 usePopupMenu、`.popmenu` 後照跑全過)
  - 前置:既有 `tests/e2e/shell.spec.ts` UI-07(兩種寬度打開、Esc 關閉焦點回按鈕)、`tests/e2e/info.spec.ts` INFO-01(點選單換頁)照跑;另在 `shell.spec.ts` 補一條「點頁面空白處關閉」(寬 1280,`/`,打開後點 `h1` 以外的 `main` 空白處,選單 `toBeHidden`)
  - 判斷:既有斷言不改、全過
- [x] **REG-02** 分享、收藏按鈕照舊(點分享出提示、點收藏切換)— 自動,既有 detail e2e 全過 — ✅ 分享、收藏照舊;share.spec UI-03 改成「⋯」在最右邊後通過(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:迴歸

- [x] **UNIT-06** logo 的 idle 動畫在減少動態效果時關閉 — 自動 — ✅ reduced-motion 區塊含 `.idle .pp`、`.idle .pb`(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:一寫就過(第 15 步先做了);弄壞驗證:拿掉那兩個選擇器 → `prefers-reduced-motion 區塊含 .idle .pp 與 .idle .pb` 失敗,已還原
  - 前置:讀 `app/components/common/PopjioLogo.vue`
  - 預期:`@media (prefers-reduced-motion: reduce)` 區塊內含 `.idle .pp` 與 `.idle .pb`
  - 判斷:`toContain`
- [x] **E2E-11** 首頁「依類別逛」下方有刊登那一行,按鈕開自助刊登表單(AC-15)— 自動 — ✅ 首頁 `.browse` 有問句、免費刊登連結 TEST-POST、`svg.plogo.idle`(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:`.browse` 找不到問句
  - 前置:`/`(e2e 設定 `NUXT_PUBLIC_FORM_URL_POST=https://docs.google.com/forms/d/e/TEST-POST/viewform`)
  - 預期:`.browse` 內有文字「你也在招生、徵模特或出租空間？」;連結「免費刊登」`href` 等於 TEST-POST 網址、`target="_blank"`、`rel` 含 `noopener`;裡面有 `svg.plogo.idle`
  - 判斷:`toContainText`、`toHaveAttribute`、`toHaveCount(1)`
- [x] **E2E-12** 手機版刊登那一行:logo 與文字同一行、按鈕在下一行、置中、不超出畫面(AC-17)— 自動 — ✅ 手機 logo 與文字同列、按鈕在下一行置中、不超出 390(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:`locator.boundingBox` 逾時
  - 前置:viewport 390×844,`/`
  - 預期:logo 與文字的 `boundingBox` 垂直範圍重疊(同一行);按鈕的 top ≥ 文字的 bottom;按鈕水平中心與 `.browse` 中心相差 ≤ 2px;按鈕 right ≤ 390
  - 判斷:數值比較
- [x] **E2E-13** P 會動、減少動態效果時不動(AC-18)— 自動 — ✅ 一般 animationName 不是 none、reduce 時是 none(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:`locator.evaluate` 逾時,元素不存在
  - 前置:`/`;第一段 `page.emulateMedia({ reducedMotion: 'no-preference' })`,第二段 `page.emulateMedia({ reducedMotion: 'reduce' })` 後重新整理(前例 `tests/e2e/splash.spec.ts:10`)
  - 預期:第一段 `.idle .pb` 的 `getComputedStyle(el).animationName` 不是 `none`;第二段是 `none`
  - 判斷:`not.toBe('none')`、`toBe('none')`
- [x] **E2E-14** 列表、詳情、收藏、說明頁頁首有「我要刊登」,首頁沒有(AC-15)— 自動 — ✅ 列表、詳情、收藏、說明頁頁首各 1 個「我要刊登」,首頁 0(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:四頁 Expected 1、Received 0
  - 前置:`/course`、`/p/SAMPLE01`、`/favorites`、`/about`、`/`
  - 預期:前四頁 `header` 內 `aria-label="我要刊登"` 的連結 1 個、`href` 等於 TEST-POST 網址;首頁 0 個
  - 判斷:`toHaveCount`、`toHaveAttribute`
- [x] **E2E-15** 平板、手機版頁首「我要刊登」只留加號、跟收藏同大小同一列(AC-15)— 自動 — ✅ 375、900 寬「我要刊登」42×42 只有加號、與收藏同列(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:`boundingBox` 逾時
  - 前置:viewport 375×800 與 900×800,`/course`
  - 預期:「我要刊登」連結寬高都是 42px、不顯示文字;它跟「我的收藏」的 `boundingBox` top 相差 ≤ 2px
  - 判斷:數值比較
- [x] **E2E-16** 收錄與下架頁文案(AC-14、AC-16)— 自動 — ✅ 收錄與下架頁新文案、無「檢舉」「下次更新」(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:比對到舊文字
  - 前置:`/about`
  - 預期:「這是我的貼文」卡片含「想下架：我們會直接下架。」「自己刊登的想修改：」「我們整理收錄的貼文想修改：」,不含「檢舉」;「我想自己刊登」卡片含「通常在每週更新時出現。」「可以附最多 5 張圖」;整頁不含「下次更新」
  - 判斷:`toContainText`、`not.toContainText`
- [x] **E2E-17** 刊登入口先跳提示框(AC-19)— 自動 — ✅ 首頁與列表頁刊登入口先跳「要前往刊登表單」;先不要不開分頁、焦點回入口;前往表單送出 TEST-POST 網址(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:拿掉提示框時 5 條 `toBeVisible` 失敗,已還原
  - 前置:`/course` 頁首「我要刊登」、`/` 首頁「免費刊登」各測一次;先 `context.route('https://docs.google.com/**', r => r.abort())`
  - 步驟:點入口 → 看到 `dialog` 標題「要前往刊登表單」→ 按「先不要」;再點一次 → 按「前往表單」
  - 預期:按「先不要」後對話框關閉、沒有新分頁、焦點回到入口;按「前往表單」開出新分頁,網址以 TEST-POST 開頭
  - 判斷:`toBeVisible`、`toBeHidden`、`toBeFocused`、`context.waitForEvent('page')` 的網址
- [x] **E2E-18** 「⋯」三項先跳提示框,前往後帶入預填(AC-20)— 自動 — ✅ 「⋯」檢舉先跳「要前往申請表單」,前往後網址帶兩個預填參數;先不要焦點回「⋯」(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:拿掉提示框時 `toBeVisible` 失敗,已還原
  - 前置:`/p/SAMPLE01`,攔掉 docs.google.com
  - 步驟:打開「這則的更多選項」→ 點「檢舉這則內容」→ 看到標題「要前往申請表單」→ 按「前往表單」
  - 預期:新分頁網址的 `entry.912360268` 是「檢舉不當內容或疑似詐騙」、`entry.1338877597` 是 `https://popjio.com/p/SAMPLE01`
  - 判斷:解析網址 `toBe`
- [x] **E2E-19** 列表卡片帳號顯示官方標誌(AC-22)— 自動 — ✅ 卡片帳號有官方標誌、不帶 @(list.spec、self-post.spec)(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:`Expected "sample.list001", Received "@sample.list001"`
  - 前置:`/course` 範例資料第一張(`@sample.list001`,只有 Threads);自助刊登卡片 `S-20260920-090000` 所在列表
  - 預期:第一張卡片 `.foot .account` 內有 `svg.brand`、文字含 `sample.list001`、不含 `@`;既有 `list.spec.ts:276`、`self-post.spec.ts:40` 的 `@帳號` 斷言改成「不帶 @ 的帳號 + 有標誌」
  - 判斷:`toHaveCount(1)`、`toContainText`、`not.toContainText('@')`
- [x] **REG-05** 抽共用前後畫面一樣:頁首選單、詳情「⋯」選單、離站提醒、前往表單提示框,電腦與手機各一張改前改後並排比對 — 手動(截圖 `sandbox/T-017/reg-改前-*`、`reg-改後-*`) — ✅ 頁首選單、詳情「⋯」選單、前往表單提示框改前改後逐像素 0 差異;離站提醒只差附註那句改成全形(刻意)(佐證:`sandbox/T-017/reg-對照-*.png`)(佐證:讀檔與截圖;來源:本機打包正本資料／讀檔)
- [x] **REG-03** 頁首 logo 頂球、進站遮罩動畫照舊 — 自動,既有 `tests/e2e/shell.spec.ts`、`tests/e2e/splash.spec.ts` 全過 — ✅ 頁首頂球、進站遮罩照舊(shell、splash.spec 全過)(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:迴歸
- [x] **REG-04** 頁首在 375、768、1280 三種寬度不溢出、三顆同一列 — 自動(新增在 `tests/e2e/shell.spec.ts`) — ✅ /course 375、768、1280 不溢出、三顆同列(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:`boundingBox` 逾時(按鈕還沒做)
  - 前置:`/course`
  - 預期:`document.documentElement.scrollWidth <= innerWidth`;「我要刊登」「我的收藏」「更多」三顆 `boundingBox` top 相差 ≤ 2px
  - 判斷:數值比較
- [x] **UNIT-07** 網站文字沒有「下次更新時出現」(AC-16)— 自動 — ✅ app/ 沒有「下次更新時出現」(佐證:2026-12-15 `npx vitest run` 259 全過、`npm run test:e2e:dev` 全套 183 過(只剩 UI-08 讀打包產物,合併前打包版跑)+ share.spec 修正後 9 過;來源:範例資料／本機打包)。先失敗:`about.vue` 含「下次更新時出現」
  - 前置:讀 `app/` 底下 `.vue`、`.ts`(寫法同 UNIT-05,放 `tests/unit/copy.test.ts`)
  - 預期:不含 `下次更新時出現`
  - 判斷:`not.toContain`

### 表單與上線(手動,等使用者發布表單後)

- [x] **ACT-01** 沒登入 Google 打開表單 → 要先登入(AC-1)— 手動 — ✅ 沒登入的內建瀏覽器開正式填寫網址,跳「登入帳戶以繼續使用／你必須登入才能填寫這份表單」(佐證:內建瀏覽器截圖;來源:真表單)
  - 前置:使用者發布表單後,用無痕視窗開表單網址
  - 預期:Google 登入頁
  - 佐證:截圖
- [x] **ACT-02** 三種預填在真的表單上生效、按繼續到對的分岔頁(AC-2)— 手動 — ✅ 從本機打包版詳情頁「⋯」三項各點一次、按「前往表單」:新分頁申請類型分別勾「檢舉不當內容或疑似詐騙」「修改我的貼文」「下架我的貼文」,是哪一則都帶 https://popjio.com/p/Dfl66KqjxfG;按繼續後檢舉與下架到「下架或檢舉的原因」頁,修改到「這則是你自己用刊登表單刊登的嗎」頁(佐證:Chrome 讀勾選值與欄位值、截圖;來源:真表單)
  - 前置:表單已發布;本機設 `NUXT_PUBLIC_FORM_URL_REPORT=<真網址>` 打包,開詳情頁點三項
  - 預期:檢舉、下架 → 第一頁類型已選好、是哪一則已填好,按繼續到「下架或檢舉的原因」;修改 → 到「修改我的貼文」
  - 佐證:每項一張截圖
- [x] **ACT-03** 送出一筆 → 試算表「下架申請」分頁多一列(AC-4)— 手動 — ✅ 送出檢舉一筆、修改一筆,「下架申請」分頁從只有標題變成 3 列,欄位對得上(時間、信箱、類型、網址、原因／是否自己刊登);測完兩列與表單回覆都已刪除(佐證:試算表 API 讀列;來源:真試算表)
  - 預期:那列有時間戳記、申請類型、是哪一則、原因
  - 佐證:讀分頁結果;測完刪那列
- [x] **ACT-04** 必填沒填擋下(AC-6)、修改+是自己刊登沒填要改成什麼擋下(AC-10)、原因與要改成什麼輸入 501 字擋下(需求 2)— 手動 — ✅ 是哪一則清空按繼續 →「這是必填問題」;修改+是自己刊登、要改成什麼空白按提交 →「這是必填問題」;要改成什麼、原因各輸入 501 字按提交 →「最多 500 字」,都沒送出(佐證:Chrome 截圖與頁面文字;來源:真表單)
  - 佐證:每種一張截圖
- [x] **ACT-05** 修改+不是自己刊登 → 看到說明和自助刊登連結,送出後那列看得出走這條(AC-11)— 手動 — ✅ 修改+不是 → 出現「揪學整理收錄的貼文沒辦法直接修改」說明和自助刊登表單網址;送出後那列「這則是你自己用刊登表單刊登的嗎」欄是「不是,是揪學整理收錄的…」(佐證:頁面文字、試算表 API 讀列;來源:真表單)
  - 佐證:截圖、讀分頁那列
- [ ] **ACT-06** 預覽站詳情頁看得到三個點、/about 沒有下架表單按鈕(AC-5)— 手動(測不到:GitHub 變數已設好,等這條分支推上預覽站後驗;推送要使用者同意)
  - 佐證:兩頁各一張截圖
- [x] **ACT-07** 表單第一頁說明含三種處理規則原文;送出後確認畫面有自助刊登表單連結(AC-8、需求 2)— 手動 — ✅ 第一頁說明含「檢舉或要求下架:我們會直接下架」「我們整理收錄的貼文想修改:請先申請下架…」「自己刊登的內容想修改:在下面寫要改成什麼…」三條;送出後確認畫面「收到了,我們會盡快處理…」附自助刊登表單網址(佐證:頁面文字;來源:真表單)
  - 佐證:兩張截圖
- [ ] **ACT-08** 正式站詳情頁看得到三個點、/about 沒有下架表單按鈕(AC-5)— 手動(測不到:等合進 main、正式站部署後驗;合併要使用者同意)
  - 佐證:兩頁各一張截圖

### 文件(手動)

- [x] **DOC-01** `docs/operations.md` 第 12 段三種申請各一段、第 13 段表單設定(AC-7)— 手動,讀檔對照 — ✅ `docs/operations.md` 第 12 段三種申請各一段、第 13 段表單設定(佐證:讀檔與截圖;來源:本機打包正本資料／讀檔)
- [x] **DOC-02** 技術設計、資料夾 README 寫的是右上角「⋯」與 `reportFormLink` — 手動,讀檔對照 — ✅ `app/README.md`、`shared/README.md`、`docs/architecture.md`、`docs/tech-v1.md` 寫的是右上角「⋯」、`reportFormLink`、提示框與選單共用(佐證:讀檔與截圖;來源:本機打包正本資料／讀檔)

## 防呆對照

- 自助刊登表單網址沒設定或不是 https:首頁刊登那一行、頁首「我要刊登」都不顯示 → UNIT-02(`reportLink` 回 null)

- 申請類型必填、是哪一則必填、原因與要改成什麼 500 字:表單本身設定 → ACT-04
- 表單網址沒設定:入口照舊隱藏 → UNIT-02(`reportFormLink` 回 null,`v-if="reportUrl"`)
- 表單網址不是 https:不顯示 → UNIT-02
- 換了表單、題目代號變了:預填失效但表單照樣能填(對方自己選、自己貼)→ 寫進 operations 第 13 段

## 修改檔案

- `shared/constants/form.ts`
- `shared/rules/links.ts`
- `app/composables/usePopupMenu.ts`(新)
- `app/components/layout/HeaderMenu.vue`
- `app/components/detail/DetailMoreMenu.vue`(新)
- `app/pages/p/[id].vue`
- `app/pages/about.vue`
- `app/pages/disclaimer.vue`
- `.github/workflows/deploy.yml`
- `docs/product.md`
- `docs/operations.md`
- `app/README.md`
- `shared/README.md`
- `tests/unit/rules/links.test.ts`
- `tests/unit/deploy-config.test.ts`
- `tests/unit/copy.test.ts`(新)
- `tests/e2e/detail.spec.ts`
- `tests/e2e/info.spec.ts`
- `tests/e2e/shell.spec.ts`
- `tests/e2e/home.spec.ts`
- `app/composables/useFormLeave.ts`(新)
- `app/components/common/FormLeaveDialog.vue`(新)
- `app/app.vue`
- `app/layouts/default.vue`
- `app/components/layout/HeaderPostButton.vue`(新)
- `app/components/common/ConfirmDialog.vue`(新)
- `app/assets/css/base.css`
- `shared/rules/listing-card.ts`
- `tests/unit/rules/listing-card.test.ts`
- `docs/architecture.md`
- `docs/tech-v1.md`
- `[不進這張]` `README.md`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `docs/pitfalls.md`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `docs/sheet.md`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `nuxt.config.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `server/README.md`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `server/sample/sheet.json`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `server/services/listings-build.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `server/services/review-writeback-file.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `server/services/self-images.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `server/services/sheet-source.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `shared/constants/sheet.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `shared/rules/publish.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `shared/rules/review-writeback.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `shared/rules/sheet-merge.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `shared/rules/summary.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `shared/types/listing.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `tests/unit/rules/publish.test.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `tests/unit/rules/review-writeback.test.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `tests/unit/rules/sheet-merge.test.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `tests/unit/rules/summary.test.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `tests/unit/server/review-writeback-file.test.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `tests/unit/server/self-images.test.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `tests/unit/server/sheet-source.test.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `tools/ops/README.md`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `tools/ops/review-writeback.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `tools/ops/sheets-api.ts`(T-016 已 commit 的改動,比對起點是 dev 才被算進來)
- `[不進這張]` `design/threads/avatar-a.html`(Threads 頭貼設計稿,不是這張單的東西,檔案不動)
- `[不進這張]` `design/threads/avatar-b.html`(Threads 頭貼設計稿,不是這張單的東西,檔案不動)
- `[不進這張]` `design/threads/compare.html`(Threads 頭貼設計稿,不是這張單的東西,檔案不動)
- `[不進這張]` `design/threads/popjio-threads-avatar-a.png`(Threads 頭貼設計稿,不是這張單的東西,檔案不動)
- `[不進這張]` `design/threads/popjio-threads-avatar-b.png`(Threads 頭貼設計稿,不是這張單的東西,檔案不動)
- `[不進這張]` `design/threads/頭貼對照.png`(Threads 頭貼設計稿,不是這張單的東西,檔案不動)
- `app/components/listing/ListingCard.vue`
- `tests/e2e/list.spec.ts`(已列則略)
- `tests/e2e/self-post.spec.ts`
- `tests/e2e/share.spec.ts`(UI-03 寫死「收藏在最右邊」,改成「⋯」在最右邊;plan 影響範圍原本漏列)
- `app/components/detail/DetailLeaveDialog.vue`
- `tests/README.md`
- `app/components/common/PopjioLogo.vue`
- `app/components/home/PostCta.vue`(新)
- `app/pages/index.vue`
- `app/components/layout/AppHeader.vue`

## 自己決定的事

- S4 實作(sonnet):單元測試 describe 標題加「T-017」前綴,避免跟檔內既有編號重複。錯了的代價:只是測試名稱。
- S4 實作(sonnet):E2E-04「點外面」點的是標題「刊登內容」。錯了的代價:只是測試點的位置。
- S4(主對話):既有 `detail.spec.ts` ERR-04(所有外部連結格式)撞到新選單的隱藏連結;改成先打開「這則的更多選項」再檢查,並允許預填的表單網址格式。影響範圍原本沒列這條。錯了的代價:選單連結少一層格式檢查(E2E-01 仍會驗)。

## 要使用者做的事(上線前)

- 表單題目、說明、確認訊息已照需求 2、7 設好(2026-12-15 由開發帳號在表單編輯頁做完,使用者確認過);分享編輯權限給開發帳號(已做)。
- 用專案帳號發布「下架與檢舉」表單;回覆連到揪學試算表,新分頁名稱「下架申請」。
- GitHub 變數 `FORM_URL_REPORT` 設成表單填寫網址(使用者同意後可由開發端用 `gh variable set` 設)。

## 測試結果

結果直接勾在上面的「測試項目」;驗證版本:tree:99951fb99705。合回前打包版全套(2026-12-15):單元 259 過、畫面 210 過。沒勾的:ACT-06(推上預覽站後)、ACT-08(合進 main 後)。

## 驗收把關

第 1 次把關(2026-12-15),把關版本 tree:99951fb99705cf9d0712b740e75380fbc2a250c5;依據:過程中有 🔴、審查後改過單和 plan、有自己決定的事 → 派 acceptance-reviewer。

結論:有待確認的。沒有未達成的條件。AC-5 要等推上預覽站和正式站才能驗;另外有幾條的佐證只證明了條件的一部分。

| 驗收條件 | 結果 | 對應測試 | 改在哪 | 說明 |
|---|---|---|---|---|
| AC-1 | ✅ 達成 | ACT-01 | 表單設定 | 沒登入的瀏覽器打開表單,畫面跳「你必須登入才能填寫這份表單」 |
| AC-2 | ✅ 達成 | UNIT-01、E2E-01、ACT-02 | `shared/rules/links.ts`、`DetailMoreMenu.vue`、`p/[id].vue` | 在真表單上三項各點一次:預填正確,分岔頁也對 |
| AC-3 | ✅ 達成 | E2E-08 | `about.vue` | 填寫下架／修改申請按鈕 0 個;卡片寫到右上角「⋯」 |
| AC-4 | ✅ 達成 | ACT-03 | 表單與試算表設定 | 試算表 API 讀到新的列;測完已刪 |
| AC-5 | ⚠️ 待確認 | UNIT-04、E2E-01、ACT-06(測不到)、ACT-08(測不到) | `deploy.yml` | 預覽站、正式站要推上去／合進正式站才能驗 |
| AC-6 | ⚠️ 待確認 | ACT-04 | 表單設定 | 只有「是哪一則清空 → 必填」佐證;「申請類型沒選 → 擋下」沒佐證 |
| AC-7 | ✅ 達成 | DOC-01 | `docs/operations.md` 第 12 段 | 三種申請各一段,含排除名單 |
| AC-8 | ✅ 達成 | E2E-08、ACT-07 | `about.vue`、表單說明 | 兩邊都有三條規則原文 |
| AC-9 | ✅ 達成 | UNIT-05、E2E-09 | `docs/product.md`、`about.vue`、`disclaimer.vue` | 決策紀錄保留「三天內」是使用者決定,測試只排除那段 |
| AC-10 | ✅ 達成 | ACT-04 | 表單設定 | 要改成什麼空白 → 必填擋下 |
| AC-11 | ✅ 達成 | ACT-05 | 表單設定 | 看得到說明與刊登網址;那列寫「不是,是揪學整理收錄的…」 |
| AC-12 | ✅ 達成 | E2E-06 | `p/[id].vue` | 寬 360 標籤沒被壓到;弄壞驗證有效 |
| AC-13 | ✅ 達成 | E2E-09 | `disclaimer.vue` | 有「右上角的「⋯」」「盡快處理」 |
| AC-14 | ⚠️ 待確認 | E2E-16 | `about.vue` | 文案驗到;「排版跟原本一樣」沒測試也沒截圖 |
| AC-15 | ⚠️ 待確認 | E2E-11、E2E-14、E2E-15 | `index.vue`、`AppHeader.vue` | 「網址沒設定時都看不到」沒測試證明 |
| AC-16 | ✅ 達成 | E2E-16、UNIT-07 | `about.vue` | 搜過沒有「下次更新時出現」 |
| AC-17 | ⚠️ 待確認 | E2E-12 | `PostCta.vue` | 第一行(logo 加文字)置中沒驗 |
| AC-18 | ⚠️ 待確認 | E2E-13、UNIT-06 | `PopjioLogo.vue` | P 會晃只讀樣式檔;「彈三下」沒測試或錄影 |
| AC-19 | ✅ 達成 | E2E-17 | `HeaderPostButton.vue`、`PostCta.vue` | 收錄與下架頁的刊登按鈕接同一套,沒單獨測 |
| AC-20 | ✅ 達成 | E2E-18、E2E-05、ACT-02 | `DetailMoreMenu.vue` | 三項都先跳提示框 |
| AC-21 | ⚠️ 待確認 | E2E-06 | `p/[id].vue` | 「三顆按鈕靠在一起」沒測試也沒截圖 |
| AC-22 | ⚠️ 待確認 | E2E-19 | `ListingCard.vue` | 只驗了只有 Threads、自助刊登;IG、兩個都有、都沒有沒測試或截圖 |

- 多做的:沒有。
- 超出範圍:沒有(以 T-016 分支為基準比對;`app/app.vue` plan 有列但實際沒改)。
- 寫死、影響範圍少列:大改動不在這裡查。
- 兩段判定不一樣:沒有。
- 單寫得不清楚:AC-9 建議改成「產品規劃(決策紀錄以外)」。

## 審查結果

- 改動審查(三份):沒有 🔴;🟡 全採納、四題照建議,其中「兩份抄寫」改成這張就抽共用(使用者決定,2026-12-15),見 `T-017-review.md`。

- 第二次 plan 審查(範圍擴大後):🔴 8、🟡 5 全採納;三題決定照建議(使用者決定,2026-12-15),見 `T-017-review.md`。

- plan 審查:🔴 4、🟡 5,全部照建議改(使用者決定,2026-12-15),見 `T-017-review.md`。

## 階段紀錄

- S1 開工:從 `feat/T-016-review-writeback` 切到 `feat/T-017-report-form`(使用者指定,讓本機能跟 T-016 一起跑完整流程);陪跑(單上大改動)。
- S2 釐清:大(sizeRules「外人送資料進來」)。現況:詳情頁、收錄與下架頁的入口程式已經有,只是表單網址沒設定、部署設定也沒接 `FORM_URL_REPORT`,所以藏起來。入口位置使用者定案:右上角「分享、收藏、⋯」,⋯ 三項;單改需求 4、5、AC-2、規格「顯示」,新增 AC-12(使用者同意,2026-12-15)。
- S3 plan:plan 審查 🔴 4、🟡 5 全採納,產品規劃舊決策紀錄不改寫、另加一條(使用者決定,2026-12-15);status approved。
- S4 實作:主對話做第 5 步(【難】)與 ERR-04 既有測試調整;sonnet 做其餘步驟。停下來問 1 次(ERR-04)、自己決定 2 次、升級 0 次。快速檢查:`npm run check` 過、單元 258 全過、開發模式 e2e(detail、info、shell)51 過 1 失敗(UI-08 讀打包產物,開發模式沒有,既有問題)。E2E-06 弄壞驗證:padding 改回 84px 時失敗(`Expected <= 213, Received 234.28`)。
- S2(範圍擴大):單加需求 10～12、AC-14～18、實作大小改大(使用者同意,2026-12-15);plan 補作法第 15～19 步與測試 UNIT-06、E2E-11～16、REG-03、04,狀態回 planned。
- S3(第二次):plan 審查 🔴 8、🟡 5 全採納,三題照建議(看到可疑內容補「確認後直接下架」、頁首按鈕白底、手機加號 42×42);status approved(使用者同意,2026-12-15)。
- S4(第二輪):主對話做第 15 步;sonnet 做第 7、10、12、16～19 步與測試。停下來問 0 次、自己決定 3 次(都只影響測試寫法:同一行用垂直範圍重疊判斷、寬高 toBe(42)、三顆 y 差 ≤ 2)、升級 0 次。快速檢查:check 過、單元 260 全過、開發模式 e2e 81 過 1 失敗(UI-08 讀打包產物,既有)。
- S4(追加):使用者看畫面後要求右上角三顆靠緊、刊登與檢舉入口先跳提示框(每次都跳);單加需求 13、AC-19～21,plan 加第 20～22 步與 E2E-17、18(使用者決定,2026-12-15)。
- S4(追加):列表卡片帳號改官方標誌;單加需求 14、AC-22,plan 加第 23 步與 E2E-19(使用者決定放進 T-017,2026-12-15)。
- S6 改動審查:三份都沒有 🔴;使用者決定全部照建議,並把提示框外殼與選單外觀抽成共用(作法第 24～26 步)(2026-12-15)。

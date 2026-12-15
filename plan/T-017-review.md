# T-017 審查紀錄

## 2026-12-15 plan 審查
審的版本:plan(當時還沒有程式)

### plan-reviewer
結論:修正後可做。大方向和範圍都對得上單。但有一條自動測試照現在的寫法一定會失敗,表單本身的幾項驗收也沒有對應的測試。

超出範圍
- 作法第 3、4 步:把頁首「⋯ 更多」選單的開關邏輯抽成共用函式,會動到全站頁首。plan 已在「範圍對照」寫明為什麼避不開,也有 REG-01 守住,可以接受。收斂做法:維持現狀,不用改。

🔴 必修(不改會出錯)
- [現在] 第 10 步和 UNIT-05 互相打架:第 10 步把 product.md 第 262、271 行改成「盡快處理(2026-12-15 由三天內改)」,文字裡還留著「三天內」,UNIT-05 會失敗,AC-9 也不算過。證據:docs/product.md:262、271。建議改成「盡快處理(2026-12-15 改,原本訂固定天數)」。
- [現在] AC-8 的「表單說明看得到三種申請各怎麼處理」沒有任何測試;需求 2 的「送出後的畫面附自助刊登表單連結」、原因和「要改成什麼」最多 500 字也沒人測(ACT-04 只測必填)。建議新增 ACT-07(表單第一頁說明含三種處理規則原文、送出後確認畫面有自助刊登連結,截圖);ACT-04 補 501 字擋下;「要使用者做的事」補表單題目、說明、確認訊息由誰照需求 2、7 設好,及分享編輯權限給開發用帳號(需求 1)。
- [現在] E2E-06(AC-12)沒寫標籤選擇器,也沒確認 SAMPLE01 第一列標籤夠長會排到按鈕那邊,排不到的話量不出問題。證據:app/components/detail/DetailFields.vue(標籤是 `.tags` 裡的 `.badge`)。建議:選擇器 `.fields .tags > *`;先把 padding-right 暫時改回 84px 跑一次要看到失敗;不會失敗就換一則標籤會排滿的範例,或 viewport 縮到 360。
- [現在] 第 12 步要改 tech-v1,但搜「檢舉」「formUrlReport」只找到第 390 行,而那行本來就對,實作者得自己決定寫在哪。證據:docs/tech-v1.md:390、63。建議寫明「第 63 行不動;第 390 行不改」或指定加在哪一行。

🟡 建議
- [送出前] 離站提醒還寫「回來按「檢舉」告訴我們」,詳情頁已沒有寫著「檢舉」的按鈕。證據:app/components/detail/DetailLeaveDialog.vue:50。建議改「回來按右上角「⋯」檢舉」,補 e2e 斷言。
- [送出前] 第 6 步用 `/p/${listing.id}` 自己拼網址,沒用現成會編碼的 `listingPath`。證據:shared/rules/links.ts:14。建議改 `absoluteUrl(siteUrl, listingPath(listing.id))`。
- [送出前] AC-5 要正式站和預覽站的詳情頁、收錄與下架頁都看得到,ACT-06 只看預覽站詳情頁。建議 ACT-06 加 /about,另加「合進 main 後正式站兩頁截圖」。
- [送出前] 第 14 步和「修改檔案」沒列 `tests/e2e/shell.spec.ts`,第 14 步沒列 `tests/README.md`。
- [送出前] 實作清單第 7 步「沒有就加」留給實作者判斷;實際沒有既有樣式。建議改「加 scoped `.info-page ul{margin:0; padding-left:1.2em}`」。

⚪ 可略:E2E-05 開新分頁會真的連到 Google,可先攔掉 docs.google.com 請求;點進 Threads 嵌入框時選單不會自動關(頁首選單也是);詳情頁上用 `getByRole('button',{name:'更多'})` 找頁首按鈕會部分比對到「這則的更多選項」,新 e2e 要加 `exact: true` 或限定 `header`;product.md 第 48 行「要求下架或修改」是欄名,可不改。

驗收條件對照:AC-1 ACT-01;AC-2 UNIT-01、E2E-01、E2E-05、ACT-02;AC-3 E2E-08;AC-4 ACT-03;AC-5 UNIT-04、E2E-01、E2E-08、ACT-06(正式站與預覽站的收錄與下架頁沒有手動驗證);AC-6 ACT-04;AC-7 DOC-01;AC-8 E2E-08(表單說明那半沒有作法與測試);AC-9 UNIT-05、E2E-08、E2E-09(UNIT-05 會失敗);AC-10 ACT-04;AC-11 ACT-05;AC-12 E2E-06(怎麼比、用哪份資料沒寫清楚)。

照做檢查:模糊詞腳本沒抓到;要實作者自己決定的:第 12 步、E2E-06、實作清單第 7 步。第 10 步照做會讓 UNIT-05 失敗。

需要你決定:第 10 步要不要改寫產品規劃裡的舊決策紀錄:① 舊紀錄原句不動,決策紀錄最後加一條「2026-12-15:下架處理由固定天數改為盡快處理」,UNIT-05 檢查 product.md 時跳過決策紀錄那段(建議,保留歷史) ② 直接改寫兩條舊紀錄的文字。

已查證:HeaderMenu 開關邏輯只在 AppHeader 用;reportLink 只在 about.vue、p/[id].vue;130px 邊距夠用;deploy.yml 只接了 FORM_URL_POST;e2e 已設測試表單網址、siteUrl 預設 https://popjio.com;範例資料有 S-20260920-090000;詳情頁卡片裡沒有元件會蓋住選單。

### 處理
- 🔴 product.md 舊紀錄:採選項 ①(使用者決定,2026-12-15)。第 33、86 行改,決策紀錄舊句不動、加一條 2026-12-15(T-017);UNIT-05 只檢查決策紀錄之前那段。
- 🔴 表單部分沒測到:新增 ACT-07,ACT-04 補 501 字;「要使用者做的事」補表單文字設定與編輯權限(都已完成)。
- 🔴 E2E-06:寫明 viewport 360、選擇器 `.fields .tags > *`、至少一個標籤同列,加弄壞驗證。
- 🔴 tech-v1:寫明第 63、390 行不改。
- 🟡 離站提醒文字:新增作法 12b、E2E-10。
- 🟡 listingPath:作法第 6 步改用。
- 🟡 AC-5:ACT-06 加 /about,新增 ACT-08 正式站。
- 🟡 修改檔案補 shell.spec.ts、DetailLeaveDialog.vue;第 14 步補 tests/README.md。
- 🟡 ul 樣式:寫死 `.info-page ul{margin:0; padding-left:1.2em}`。
- ⚪ E2E-05 攔 docs.google.com、頁首按鈕用 exact:採納寫進實作清單;其餘不改。
- 使用者決定(2026-12-15):都照建議。

## 2026-12-15 plan 審查(第二次,範圍擴大後)
審的版本:plan(第 1～14 步已實作,第 15～19 步還沒有程式)

### plan-reviewer
結論:修正後可做。第 15～19 步方向對,但頁首那一步有三個寫法照做會出錯;plan 第 7 步和幾條測試還停在第一輪的舊說法,跟單、跟已做好的程式對不上。

超出範圍:沒有新增的多做。頁首「我要刊登」會改到全站頁首的排法(收藏按鈕往右推的方式),範圍對照要補一句。

🔴 必修
- 第 18 步把 `push` 從收藏移到「我要刊登」,首頁或網址沒設時收藏和「⋯」會掉到入口旁(`AppHeader.vue:54`、`:181-183`)。建議 `showPost` 計算值、收藏 `:class="{ push: !showPost }"`。
- 手機尺寸 44 與 `.fav` 實際 42 矛盾(`AppHeader.vue:156-158`、`:200-204`)。建議統一 42×42。
- 平板 768～1099 沒寫怎麼排,收藏已縮成圖示,「我要刊登」帶文字可能擠壓。建議平板也只留圖示 42px。
- REG-04 前提不成立:既有頁首測試只開首頁、寬度 375/900/1280(`shell.spec.ts:37-61`)。建議新增 `/course` 375、768、1280 量不溢出、三顆同列。
- 頁首 `.btn` 會蓋掉 `.btn.primary` 粉底,且定案截圖是白底(`AppHeader.vue:156-173`、`base.css:131-141`)。建議 `class="btn post"` 白底。
- 第 19 步改三點,但既有 E2E-08 比對舊三點,一改就失敗。建議第 19 步一併改 E2E-08。
- 第 19 步沒寫第一句留不留、標點(`about.vue:35`)。建議保留並改全形,E2E-16 一起比對。
- plan 第 7 步、E2E-08、ACT-06、ACT-08 還寫「按鈕照舊」「/about 看得到填寫下架／修改申請」,跟需求 4 和已做的程式相反。建議改成「不放表單按鈕」「卡片內沒有連結」「/about 沒有下架表單按鈕」。

🟡 建議
- E2E-13 第一段要 `emulateMedia({ reducedMotion: 'no-preference' })`(`splash.spec.ts:10` 前例)。
- AC-16 整站沒有「下次更新時出現」,E2E-16 只查 /about;建議 `copy.test.ts` 加一條掃 `app/`。
- 防呆對照補「自助刊登網址沒設定或不是 https → 首頁那行、頁首按鈕都不顯示 → UNIT-02」。
- README 補 `PostCta`、`PopjioLogo` 的 `idle`、頁首「我要刊登」(`app/README.md:22`、`:25-26`)。
- 產品規劃第 72 行與決策紀錄補這次的刊登入口(`docs/product.md:72`)。

⚪ 可略:E2E-14 加 /disclaimer;REG-03 寫明 `tests/e2e/splash.spec.ts`;E2E-12 也量第一行置中;`reportLink` 名稱借用維持。

需要你決定:
- 「這是我的貼文」拿掉檢舉後,AC-8 的「檢舉怎麼處理」沒地方寫:① 「看到可疑內容」補一句「確認後我們會直接下架。」(建議)② AC-8 改成只要求下架和修改。
- 頁首「我要刊登」顏色:① 白底跟收藏一樣(建議)② 粉色主要按鈕。
- 手機「+」大小:① 42×42 跟收藏一樣(建議)② 44×44,收藏也改 44。

### 處理
- 🔴 push 移法:採納,第 18 步改 `showPost` + 收藏 `:class="{ push: !showPost }"`。
- 🔴 尺寸 42/44:採納 42×42(使用者決定)。
- 🔴 平板寬度:採納,1099 以下只留加號。
- 🔴 REG-04:採納,改成新增 `/course` 三種寬度實量。
- 🔴 按鈕顏色:採納白底 `btn post`(使用者決定)。
- 🔴 E2E-08 舊斷言:採納,改成新文字與無連結。
- 🔴 第一句:採納,保留並改全形。
- 🔴 第 7 步、ACT-06、08 舊說法:採納,改成不放按鈕。
- 決定題「檢舉怎麼處理」:採 ①,「看到可疑內容」補「確認後我們會直接下架。」
- 🟡 E2E-13 no-preference、UNIT-07、防呆對照、README、product.md:全部採納。
- ⚪ REG-03 寫明 splash.spec.ts:採納;其餘不改。
- 使用者決定(2026-12-15):全部照建議。

## 2026-12-15 改動審查
審的版本:tree:de3e7ba3accb8325e34792a8db7952ecb66bdda6(只審 T-017:`git diff 0c78bad` 加新檔)

### arch-reviewer
結論:分層和引用方向都沒問題。結構上有兩處要處理:「前往表單」提示框掛錯了地方,在錯誤頁上不會出現;頁首檔案超過架構文件寫的 300 行警戒線。

🟡 建議
- 提示框 `CommonFormLeaveDialog` 掛在 `app/app.vue`,但 404、下架頁時 Nuxt 用 `error.vue` 整個取代 `app.vue`(`nuxt-root.vue` 第 4、16 行),錯誤頁一樣帶出頁首,按「我要刊登」點擊被擋下、提示框卻不存在,什麼事都不會發生。證據:`app/app.vue:13`、`app/error.vue`、`AppHeader.vue:68`。架構出處:`docs/architecture.md`「新東西放哪」全站浮層掛在 `app/layouts/default.vue`。建議:移到 `layouts/default.vue` 的 `<CommonToast />` 前面,`FormLeaveDialog.vue` 第 1 行說明與 plan 第 20 步一起改。
- `AppHeader.vue` 從 264 行變 301 行,超過「單一檔案超過 300 行」警戒線。建議抽成 `app/components/layout/HeaderPostButton.vue`(自己讀網址、判斷首頁、呼叫 `useFormLeave`,帶走 `.post` 相關樣式);`AppHeader.vue` 只留元件、收藏的 `push` 判斷、手機 `order`。

⚪ 可略:`FormLeaveKind` 手寫 `'post' | 'report'`,沒從 `FORM_LEAVE` 推;`p/[id].vue` 用 `:deep(.iconbtn)` 改子元件按鈕寬度。

需要你決定:頁首是第一個自己讀站台設定的元件(`AppHeader.vue:29`)。① 接受,架構文件「共用的寫法」補一句「版面元件可以自己讀公開設定」(建議)② 另開 `useFormUrls.ts` 統一讀兩個表單網址。

建議更新架構文件:「新東西放哪」加「前往外部表單的提示框」「彈出選單的開關 usePopupMenu」兩列;`docs/tech-v1.md` 模組表補 `useFormLeave.ts`、`FormLeaveDialog.vue`、`DetailMoreMenu.vue`。

### diff-blind-reviewer
結論:程式能做的需求都有做到;另外多了一組跟需求無關的新檔(Threads 頭貼設計稿)。

🟡 建議
- [送出前] 多改:新增的 `design/threads/`(avatar-a.html、avatar-b.html、compare.html、兩張頭貼 png、頭貼對照.png)是 Threads 帳號頭貼比較稿,14 條需求都沒提到(`design/threads/compare.html:10-13`)。建議:這張單 commit 時不要加這個資料夾。

⚪ 可略:頁首「更多」選單開關搬到 `usePopupMenu`(行為照舊);平板頁首「我要刊登」只剩「+」;免責聲明寫「那則刊登」與需求「那則貼文」意思相同;表單網址若設成 forms.gle 短網址,預填參數可能在轉址時丟失(推測),用完整 viewform 網址沒問題(實跑 `reportFormLink` 正確)。

需要你決定
- 「⋯」畫的是直的三點,文字寫橫的「⋯」(`DetailMoreMenu.vue:41-45`)。① 保留直的、文字照舊(建議)② 改橫排。
- 新寫句子用半形逗號:`disclaimer.vue:32`、`DetailLeaveDialog.vue:50`。① 維持,只有收錄與下架頁全形(建議)② 這兩句也改全形。

高風險改動(請人工再看):`app.vue` 全站提示框;`usePopupMenu` 共用;`AppHeader.vue` 每頁出現;`deploy.yml` 的 `FORM_URL_REPORT` 正式站與預覽站都要設。

已查證:第 4～14 條需求逐條對過程式;第 1、2、3 條與第 7 條表單說明是表單與試算表設定,程式判斷不了。

### diff-convention-reviewer
結論:大致照專案慣例寫,沒有資安問題,也沒踩到踩雷紀錄裡的坑。有幾處沒照慣例:一處留下用不到的程式、一處說明文件過時、一處掛載位置跟架構文件不一致,另外有兩份重複寫的程式要決定怎麼處理。

🟡 建議
- [送出前] 提示框掛在 `app.vue`,架構文件規定全站浮層掛 `layouts/default.vue`(`app/app.vue:13`、`app/layouts/default.vue:11`)。建議移過去,`app/README.md:25`、plan 第 20 步一起改。
- [送出前] `describeListing` 的 `account` 欄位已沒有畫面在用(`shared/rules/listing-card.ts:19`、`:63`;`tests/unit/rules/listing-card.test.ts:60-62`)。建議刪掉型別、回傳與測試。
- [送出前] `app/README.md:11` 還寫收錄與下架頁用 `formUrlReport` 顯示按鈕;`ListingCard.vue` 說明沒寫帳號改官方標誌。建議改。

⚪ 可略:三處各寫 `reportLink(useRuntimeConfig().public.formUrlPost)`;`copy.test.ts` 第一個測試沒用 `appFiles()`;`shell.spec.ts` 兩段各寫 `POST_URL`;`FormLeaveKind` 手寫;`tests/README.md` 對 `copy.test.ts` 說明不全;不完整網址 `new URL` 報錯會讓打包失敗(看得到);`PostCta.vue` 虛線色寫死 rgba(plan 指定)。

碰到 plan 影響範圍沒列的:`design/threads/` 跟這張無關,commit 不帶。

需要你決定:提示框照離站提醒整份抄(焦點處理與樣式兩份:`FormLeaveDialog.vue:11-29`、`:69-125` 與 `DetailLeaveDialog.vue`),選單樣式照頁首抄(`DetailMoreMenu.vue:79-108` 對 `HeaderMenu.vue`)。① 這張不動,`docs/architecture.md` 寫「兩邊要一起改」(建議)② 另開單抽共用。

建議補進專案知識:`docs/architecture.md`「新東西放哪」加 usePopupMenu、FormLeaveDialog 兩列;共用寫法加「離站提醒與前往表單提示框兩份一樣,改一邊要一起改」。

已查證:資安掃過,沒有 v-html、外連都有 noopener、window.open 帶 noopener,noreferrer、表單網址只收 https、部署新加的是一般變數、沒有新套件、沒有除錯輸出或吞錯 catch。

### 處理
- 提示框掛載位置(架構、慣例):採納,移到 `layouts/default.vue`。
- 頁首超過 300 行(架構):採納,拆出 `HeaderPostButton.vue`。
- `describeListing` 的 `account`(慣例):採納,刪掉與測試。
- README 過時(慣例):採納,改 `app/README.md`。
- 技術設計模組表(架構):採納,補 `docs/tech-v1.md`。
- `design/threads/`(盲審、慣例):不帶進這張 commit,檔案不動。
- 決定 1 版面元件讀公開設定:採 ①,`docs/architecture.md` 共用寫法補一句。
- 決定 2「⋯」方向:維持直的三點。
- 決定 3 兩句半形:改全形(`disclaimer.vue`、`DetailLeaveDialog.vue` 附註)。
- 決定 4 兩份抄寫:改成這張就抽共用:`ConfirmDialog.vue`、`.popmenu`(使用者決定)。
- ⚪ 其餘不改。
- 使用者決定(2026-12-15):全部照建議,第四項抽成共用。


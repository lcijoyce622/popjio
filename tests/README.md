# tests/

- `unit/`:Vitest 單元測試(`npm run test:unit`)。`deploy-config.test.ts` 檢查部署設定:`popjio.com` 只綁在正式站、部署設定不另外寫正式網址、沒有每天自動更新、審核寫回只在正式站部署之後。`copy.test.ts` 檢查網站文字與產品規劃沒有寫固定天數。`layout.test.ts` 測斷點常數,`rules/` 下每個檔對應一份規則函式的測試(含 `pending.test.ts`:待審清單一列轉成刊登、送出時間轉 id、圖片格與貼文網址)(含 `labels.test.ts` 代碼查名稱)。`listing.test.ts` 測入口類型、細項、類別、縣市常數與總表欄位對照。
  - `rules/`:`date`、`account`、`text`、`permalink`、`sheet`、`parse`、`publish`、`summary`、`filter`、`listing-card`、`listings-view`、`links`(含 `contactButtons`、`isListingPath`)、`detail`、`leave-confirm`、`id-list`、`favorites`、`share`、`seo`、`review-writeback`(審核寫回:每列該寫的狀態、對試算表要做的操作、清單格式檢查)各一個測試檔;`sheet-merge` 另測 `quoteSheet`、`parseUpdatedRows`。
  - `server/sheet-source.test.ts`:範例資料日期換算、讀不到試算表的錯誤、缺分頁與找不到「已處理」。
  - `server/review-writeback-file.test.ts`:有設定路徑才寫審核寫回清單檔。
  - `server/prerender-once.test.ts`:打包期間只跑一次、失敗重用、非打包每次都跑。
  - `server/image-convert.test.ts`:轉檔縮到長邊 1200、拿掉照片資訊、不是圖片的處理。
  - `server/self-images.test.ts`:範例資料的圖片下載、雲端硬碟回錯誤或逾時時進跳過清單。
  - `form.test.ts`:表單選項對得到程式代碼。
- `e2e/`:Playwright,只跑 Chromium。`npm run test:e2e` 對 `npm run generate` 後用 `wrangler dev` 起的站測試(會套用 `_headers`,合併前的全套);`npm run test:e2e:dev` 接開發伺服器(`nuxt dev --port 3101 --envName e2e`,不打包,平常開發用)。
  - `shell.spec.ts`:頁首頁尾連結、三種寬度、主色與標題字型、手機按鈕可點範圍至少 44px。
  - `headers.spec.ts`:CSP 標頭、注入程式被擋、嚴格 CSP 下頁面正常。
  - `font.spec.ts`:粉圓體只載入用到的切片。
  - `listings.spec.ts`:`/data/listings.json` 的內容與沒有內部欄位。
  - `home.spec.ts`:首頁四個入口與區塊、本週新收錄(四種各最新一則)、泡泡滑過回饋、依類別逛、關掉 JavaScript 仍有卡片、三種寬度排法、每頁只帶需要的資料、首頁資料下載失敗(ERR-07;首頁資料要在打開列表頁前就擋,否則會被 logo 連結預先下載)。
  - `list.spec.ts`:列表頁篩類別與縣市、網址直接開、換入口保留條件、找空間細項、關鍵字、沒結果、分批載入、返回位置(含 CPU 調慢 4 倍)、只看本週新增、鍵盤操作、網址參數亂填、卡片欄位順序、往下滑的目前條件列、卡片鍵盤焦點框、手機篩選列只能左右滑與捲軸(REG-04)、手機頁首入口列不顯示捲軸(REG-05)、電腦上滑鼠滾輪與拖曳(ACT-13、ACT-14)。自動測試的瀏覽器不畫捲軸,捲軸粗細改查樣式表。
  - `detail.spec.ts`:詳情頁欄位、嵌入、聯絡按鈕與離站提醒、嵌入失敗備用內容、自助刊登、外部連結格式、打包產物(noindex、只帶一則資料、每則都有頁)。
  - `favorites.spec.ts`:卡片愛心、收藏頁(分批、下架自動移除並提示、沒有收藏、讀不到資料時不清收藏)、看過、儲存停用或寫入失敗、儲存內容壞掉、打包結果不含刊登資料。
  - `share.spec.ts`:分享這一則、分享篩選結果(電腦複製、手機系統分享、取消與連按)、提示條兩秒消失、複製失敗。
  - `not-found.spec.ts`:已下架網址、不存在的網址、錯誤頁按鈕。
  - `dialog-og.spec.ts`:離站提醒打開時的焦點(點擊放在對話框本身、鍵盤放在「我知道了,前往」)、頁面與分享預覽標題帶站名(讀打包產物)。
  - `self-post.spec.ts`:自助刊登從待審清單到網站(通過、退回、排除名單、帳號正規化、有圖的卡片與詳情、圖是縮過的 JPEG、貼文嵌入、圖片壞掉照常上架、圖片網址亂打、分享預覽圖)。
  - `info.spec.ts`:收錄與下架、免責聲明(段落、表單入口新分頁、三種寬度)、每頁標題描述、分享預覽標籤、sitemap 與 robots(後三項讀打包產物,只在打包版跑)。
  - `splash.spec.ts`:進站全畫面動畫(播完消失、站內換頁不播、點一下跳過、減少動態效果不播、關掉 JavaScript 不擋內容)、首頁頁首 logo 頂球、空狀態哭臉、「去逛逛」沒底線。
  - `helpers/test.ts`:所有 spec 的 `test`、`expect` 都從這裡引入;`page.goto`、`page.reload` 開完頁面後等畫面接上互動(hydration)才往下。`buildOnly(reason?)`:開發模式跑時略過、只在打包版跑。選項 `splash`(預設 `false`):為 `false` 時進站全畫面動畫一開始就關掉(看到 `<html>` 有 `has-splash` 就拿掉),測動畫的測試用 `test.use({ splash: true })`。
  - `helpers/storage.ts`:`seedStorage`(第一次載入前放好 localStorage,重新整理不覆蓋)、`blockStorage`(讀取就丟 SecurityError)、`failStorageWrite`(寫入丟 QuotaExceededError)。
  - `helpers/threads.ts`:攔截 threads.com／threads.net,換成假的 `embed.js`(iframe 高度 300 或 0)或全部擋掉,並記錄 `embed.js` 請求次數。

## 改的時候要注意

- e2e 打包一律用範例資料(`playwright.config.ts` 的 `webServer.env` 帶 `NUXT_LISTINGS_SOURCE=sample`)。
- `npm run test:e2e` 會先打包再起站,第一次較慢;已有站在跑時會沿用,改了程式要先關掉。平常改程式用 `npm run test:e2e:dev`。
- 只有上線版才有的行為(CSP 與標頭、打包產物、靜態站回 404、自助刊登靠 404 頁補畫面、網址補斜線),測試開頭加 `buildOnly()`;開發模式本身做不到的情境(儲存停用時 Vue 除錯工具會出錯)加 `buildOnly(STORAGE_BLOCKED_IN_DEV)`。
- 開發模式的 e2e 用自己的暫存資料夾 `.nuxt-e2e/`(`nuxt.config.ts` 的 `$env.e2e`)並關掉開發工具面板,平常的開發站(3001)開著也能跑。
- 新寫的 spec 從 `./helpers/test` 引入 `test`、`expect`,不直接從 `@playwright/test` 引入。
- e2e 不打真的 Threads:詳情頁的測試一律用 `helpers/threads.ts` 攔截。
- 字型切片總數靠數 `.output/public` 的檔,打包前不會有。

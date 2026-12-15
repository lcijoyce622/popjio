# 揪學 Popjio 技術設計 v1

更新:2026-12-14(T-007)。對應產品規劃:`docs/product.md`(v1)。架構文件:`docs/architecture.md`。

## 總覽

Nuxt 產生靜態網站,放在 Cloudflare。資料在 Google 試算表:每次打包時讀試算表、篩出可以上架的內容、產生每一頁和一份資料檔。打包由 GitHub Actions 執行,兩種時機會觸發:推程式、營運者按「更新網站」(電腦或 GitHub 手機 App)。網站本身不存資料、不寫資料;正式站部署成功後,由營運指令把自助刊登的審核狀態寫回試算表(T-016)。營運者的日常操作(每週寫入、下架、檢查失效連結)由本機的營運工具代為改試算表並觸發更新;營運者也可以自己在手機上改試算表、按「更新網站」。自助刊登用 Google 表單。

## 品質屬性

| 排序 | 品質 | 情境(可以檢查) | 怎麼做到 | 刻意不做 |
|---|---|---|---|---|
| 1 | 下架不用開電腦 | 營運者在手機上把某列改成「已下架」並按「更新網站」,10 分鐘內網站的列表、詳情、收藏都看不到它 | 打包時只放「上架、不在排除名單」的列;「更新網站」是 GitHub Actions 的手動觸發 | 不做即時同步、不做後台 |
| 2 | 安全 | 自助刊登的說明寫了 `<script>`、網址或電話,那則不會上網站;就算漏過,畫面也只當純文字顯示 | 打包時逐欄檢查,不合格的列不放;畫面一律文字插值,lint 禁用 `v-html`;外部連結只由檢查過的帳號名稱與貼文網址組出 | 不做內容自動審查(營運者人工審) |
| 3 | 搜尋引擎看得到 | 不執行 JavaScript 抓首頁和四個入口的列表頁,HTML 裡就有卡片內容、標題和描述 | 靜態產生;每頁有自己的標題與描述 | 詳情頁不給搜尋引擎收錄(內容是別人的貼文、會下架) |

沒排進前三:效能(資料量小,目標見「效能」段)、多人同時編輯(營運者一人)、高可用(打包失敗時舊版網站照常上線)。

## 領域

| 名詞 | 程式裡 | 意思 |
|---|---|---|
| 刊登 | `Listing` | 網站上的一則內容,不分來源 |
| 來源 | `source` | `curated`(營運者整理的公開貼文)、`self`(自助刊登) |
| 入口(類型) | `type` | `course` 找老師(老師招生)、`model` 徵模特、`seeking` 找學生(想學的人發文)、`space` 找空間;試算表「類型」欄照舊填我想學、徵模特、有人想學、找空間(`sheetLabel`) |
| 細項 | `subtype` | course:`class` 課程、`trial` 體驗課;seeking:`teacher` 想找老師、`apprentice` 想當學徒(網站顯示成學生、學徒,試算表照舊填想找老師、想當學徒,即 `sheetLabel`);space:`desk` 桌位分租、`hourly` 時租、`share` 合租、`whole` 整間、`wanted` 有人求租;model 沒有細項 |
| 類別 | `categories` | 美甲、美睫、按摩美體、美容護膚、霧眉紋繡、熱蠟除毛、彩妝新秘(代碼集中定義) |
| 縣市、行政區 | `county`、`district` | 縣市為全台 22 縣市或「未提」;行政區選填 |
| 開頭一小段 | `excerpt` | 整理的貼文:原文開頭;自助刊登:本人寫的說明 |
| 原貼文 | `permalink` | 只有整理的貼文有 |
| 收錄日 | `listedAt` | 自助刊登的收錄日是營運者勾選通過的日期;內容不自動到期 |
| 發文日 | `postedOn` | 整理的貼文同收錄日;自助刊登是送出表單那天;只在詳情右下角顯示(2026-12-15) |
| 機構 | `isOrg` | 補習班或學校 |
| 狀態 | `status` | 只在試算表:待審、上架、退回、已下架、失效 |
| 排除名單 | — | 確認可疑的帳號;打包時排除 |
| 更新網站 | — | 觸發一次打包與部署 |

不變的規則:

- `id` 建了就不改;收藏和分享連結靠它。整理的貼文用貼文網址最後一段的代碼;自助刊登用 `S-` 加表單送出時間(`S-20261211-153045`),不用列號。
- 日期一律以台北時間計算,格式 `YYYY-MM-DD`。
- 網站上只放「狀態為上架、帳號不在排除名單」的內容;內部欄位(備註、退回原因、按讚數、留言數)不會出現在打包結果裡。
- 網站上可點的外部連結只有三種:原貼文(`https://www.threads.com/@<帳號>/post/<代碼>` 或同格式的 `threads.net`)、`https://www.threads.com/@<帳號>`、`https://www.instagram.com/<帳號>/`。帳號只能有英文小寫、數字、底線、點,最多 30 字,不能用點開頭或結尾。

## 領域事件

不做。狀態的變化(送出、審核、上架、下架、失效)全部發生在試算表裡;網站只在打包時讀一次,沒有要在模組之間傳遞的事件。

## 模組

| 模組 | 做什麼 | 對應故事地圖的活動 | 位置 | 新增／沿用／要改 |
|---|---|---|---|---|
| 試算表讀取 | 用服務帳號、只要唯讀範圍讀總表、待審清單、排除名單,依欄位標題取值 | 共用(打包時) | `server/services/sheet-source.ts` | 新增 |
| 刊登資料檔 | 打包時呼叫試算表讀取與規則,輸出 `/data/listings.json`,並列出被跳過的列 | 共用(打包時) | `server/routes/data/listings.json.ts` | 新增 |
| 規則 | 純函式:列解析與檢查、可上架判斷(狀態、排除名單)、篩選、「新」標記、帳號正規化、連結組裝、日期 | 共用 | `shared/rules/` | 新增 |
| 常數與型別 | 類型、細項、類別、縣市、上限、逾時、儲存鍵名 | 共用 | `shared/constants/`、`shared/types/` | 新增 |
| 首頁與列表 | 入口、依類別逛、本週新收錄;篩選、搜尋、只看本週新增、沒結果 | 選入口、篩選 | `app/pages/index.vue`、`app/pages/[type]/index.vue` | 新增 |
| 詳情與聯絡 | 詳情頁、Threads 嵌入、聯絡區、警語、右上角「⋯」檢舉與申請下架(T-017,`DetailMoreMenu.vue`、`usePopupMenu.ts`) | 看內容、聯絡、要求下架 | `app/pages/p/[id].vue`、`app/components/detail/` | 新增 |
| 錯誤頁 | 下架、找不到頁面、讀不到資料三種畫面 | 共用 | `app/error.vue` | 新增 |
| 打包只讀一次 | 打包期間同一份資料只讀一次試算表 | 共用(打包時) | `server/services/prerender-once.ts` | 新增 |
| 離站提醒 | 按聯絡按鈕先跳提醒,同一天只跳第一次;前往 Google 表單前也先跳提示框(每次都跳,T-017) | 聯絡、刊登、要求下架 | `app/composables/useLeaveConfirm.ts`、`useFormLeave.ts`、`app/components/common/ConfirmDialog.vue`、`FormLeaveDialog.vue` | 新增 |
| 收藏與分享 | 收藏與看過存在瀏覽器;分享目前網址;底部提示條 | 再回來 | `app/composables/useFavorites.ts`、`useSeen.ts`、`useShare.ts`、`useToast.ts`、`useFavoriteListings.ts`、`app/pages/favorites.vue`、`app/components/common/Toast.vue`、`ShareButton.vue`、`app/components/listing/FavoriteButton.vue` | 新增 |
| 說明頁 | 收錄與下架、免責聲明、表單入口 | 發現被收錄、要求下架 | `app/pages/about.vue`、`app/pages/disclaimer.vue` | 新增 |
| 統計 | cookie 同意提示;同意後才載入 GTM／GA4;送事件 | 看成效 | `app/plugins/analytics.client.ts`、`app/composables/useAnalytics.ts` | 新增 |
| 打包與部署 | GitHub Actions:推程式、手動「更新網站」→ 打包 → 部署到 Cloudflare → 正式站寫回審核狀態(T-016);正式站用 `wrangler.jsonc` 的 `env.production`(接上 `popjio.com`),預覽站 `--env "" --name popjio-dev`(不帶網域,打包時 `NUXT_PUBLIC_SITE_URL` 換成預覽站網址)(T-006) | 上線 | `.github/workflows/deploy.yml`、`wrangler.jsonc` | 新增 |
| 營運工具 | 本機指令:寫入每週資料、下架、檢查失效連結、觸發更新網站 | 審核整理、處理申請 | `tools/ops/` | 新增 |
| 自助刊登圖片 | 打包時下載刊登者上傳的圖、轉成網頁用的 JPEG,由網站自己提供 `/images/self/<id>-<第幾張>.jpg` | 填表、看內容 | `server/services/image-convert.ts`、`self-images.ts`、`listings-build.ts`、`server/routes/images/self/[file].ts` | 新增(T-007) |
| 收資料工具 | 呼叫 Threads 關鍵字搜尋 API,輸出待整理清單 | 收資料 | `tools/collect/` | 新增 |
| 審核寫回 | 打包時算寫回清單;正式站部署成功後寫待審清單的狀態、把處理完的列搬到「已處理」 | 自助刊登 | `shared/rules/review-writeback.ts`、`server/services/review-writeback-file.ts`、`tools/ops/review-writeback.ts`、`tools/ops/sheets-api.ts` | 新增(T-016) |
| 試算表與表單 | 總表、排除名單、Google 表單與待審清單、已處理;操作說明 | 審核整理、填表、等審核 | 不在程式裡;操作說明 `docs/operations.md` | 新增 |

營運工具、收資料工具只在本機跑,不被網站引用;它們和網站共用 `shared/`。

## 資料流

```mermaid
flowchart LR
  F[自助刊登表單] --> P[待審清單 勾選通過]
  C[收資料工具] --> OP[營運工具] --> M[總表]
  U[營運者 手機] --> M
  X[排除名單]
  M --> B[打包 讀取+規則]
  P --> B
  D[已處理] --> B
  X --> B
  B --> J[listings.json 與各頁 HTML] --> V[瀏覽器畫面]
  B -. 正式站部署成功後寫回 .-> P
  P -. 處理完的列搬過去 .-> D
  V --> GA[GA4 同意後]
```

- 網站畫面只讀打包產生的資料檔,不讀試算表、不寫試算表。
- 營運工具只寫總表與觸發更新,不讀網站;寫回審核狀態的指令只寫待審清單與已處理(T-016)。

## 共用接口

```ts
// shared/constants/listing.ts(T-001 建立):入口類型代碼與顯示名稱的唯一來源
// LISTING_TYPES = [{ code: 'course', label: '找老師', sheetLabel: '我想學' }, { code: 'model', label: '徵模特', sheetLabel: '徵模特' },
//   { code: 'seeking', label: '找學生', sheetLabel: '有人想學' }, { code: 'space', label: '找空間', sheetLabel: '找空間' }] as const
// label 是網站上顯示的名稱,sheetLabel 是試算表「類型」欄的寫法(讀試算表時用它對照)
// LISTING_SUBTYPES 每一項同樣有 label、sheetLabel:seeking 的 label 是學生、學徒,sheetLabel 是想找老師、想當學徒;其他細項兩者相同
// type ListingType = (typeof LISTING_TYPES)[number]['code']

// shared/types/listing.ts(T-002 建立;實際欄位以檔案為準)
type Source = 'curated' | 'self'

interface Listing {
  id: string
  source: Source
  type: ListingType
  subtype: string | null        // 必須屬於該 type 的細項清單
  categories: string[]          // 1～3 個類別代碼
  county: string                // 22 縣市代碼或 'unknown'
  district: string | null
  excerpt: string               // 純文字
  permalink: string | null      // 只有 curated;已通過格式檢查
  threads: string | null        // 帳號名稱,已正規化
  ig: string | null
  fee: string | null
  isOrg: boolean
  listedAt: string              // YYYY-MM-DD,台北時間
  postedOn: string              // YYYY-MM-DD 發文日:整理的貼文 = listedAt;自助刊登 = 送出表單那天
  images: ListingImage[]        // T-007:自助刊登的圖(網站自己的路徑),最多 5 張;沒圖或整理的貼文是空陣列
}

// T-007:一張圖,src 是 /images/self/<id>-<第幾張>.jpg,寬高是轉檔後的實際大小
interface ListingImage { src: string; width: number; height: number }

// /data/listings.json(打包產生,畫面唯一的資料來源)
interface ListingsFile {
  items: Listing[]
  updatedOn: string | null      // 放進資料檔的列中收錄日最大值,畫面顯示「本週更新」用;沒有任何一則時為 null
  builtAt: string
}

type SheetResult =
  | { ok: true; rows: SheetRows; warnings: string[] }   // T-016 起多 warnings:不擋打包、寫進摘要的提醒
  | { ok: false; error: BuildError }

type RowResult =
  | { ok: true; listing: Listing }
  | { ok: false; skipped: { sheet: string; row: number; id: string | null; reason: string } }

// server/services/sheet-source.ts:source 為 'sample' 讀 server/sample/sheet.json,其他讀 Google 試算表
interface SheetSourceConfig { source: string; sheetId: string; credentialsJson: string; now: Date }
function readSheet(config: SheetSourceConfig): Promise<SheetResult>

// server/services/build-summary.ts:印到打包輸出;summaryPath(runtimeConfig.buildSummaryPath)有值時追加寫進 Actions 執行摘要
function writeBuildSummary(text: string, summaryPath: string): Promise<void>

// shared/rules/sheet.ts:第一列當標題、依標題取值;缺必要欄位回 SHEET_FORMAT
function mapSheetTable(values: string[][], columns: readonly SheetColumn[], sheetName: string):
  { ok: true; rows: SheetRecord[] } | { ok: false; error: BuildError }

// shared/rules/parse.ts:逐列檢查(不檢查狀態)
function parseMainRow(record: SheetRecord, sheet: string, today: string): RowResult

// shared/rules/publish.ts:狀態、排除名單、id 重複;函式不讀系統時間,now 由呼叫端傳入
// T-007 起:總表之後再處理待審清單(勾通過、退回原因空白的列),回傳多一個 imageRequests(要下載的圖);兩邊共用排除名單與 id 重複檢查
function buildListingsFile(input: { rows: SheetRows; now: Date }): { file: ListingsFile; summary: BuildSummary; imageRequests: ImageRequest[] }

// T-007 shared/rules/publish.ts:把下載成功的圖照原順序放進對應那則;失敗的那張跳過、後面的往前補;回新的資料檔,不改原物件
function attachImages(file: ListingsFile, requests: readonly ImageRequest[], images: ReadonlyMap<string, { width: number; height: number }>): ListingsFile

// T-007 shared/types/listing.ts
interface ImageRequest { id: string; index: number; fileId: string; row: number; sheet: string }   // 第 index 張(從 1 起算)、雲端硬碟檔案代碼、列號、哪個分頁(sheet 為 T-016 加)
type PendingRowResult =
  | { ok: true; listing: Listing; imageFileIds: string[]; postProblem: string | null }   // postProblem 有值表示貼文網址沒放(那則照常上架)
  | { ok: false; skipped: SkippedRow }
// SheetRows 多 pending: SheetRecord[](待審清單);BuildSummary 多 partialSkipped: SkippedRow[](那則上架了、但圖片或貼文沒放的,原因前面帶「第 N 張:」或「貼文:」)

// T-007 shared/rules/pending.ts:待審清單(Google 表單回應)一列轉成刊登,不碰網路
interface SubmittedAt { date: string; time: string }                 // YYYYMMDD、HHmmss
function parseSubmittedAt(raw: string): SubmittedAt | null           // 2026/12/11 下午 3:30:45、2026/12/11 15:30:45、2026-12-11 15:30:45 都收;不合法回 null
function selfListingId(submittedAt: SubmittedAt): string             // S-20261211-153045
function parseDriveFileIds(cell: string): string[]                   // 圖片格(逗號分開的雲端硬碟網址)取檔案代碼:只收 https 的 drive.google.com,不合格略過,最多前 5 個
function parsePendingRow(record: SheetRecord, sheet: string, today: string): PendingRowResult   // 逐欄檢查;貼文網址要跟 Threads 帳號同一人才放,否則不放並回 postProblem
function selfImagePath(id: string, index: number): string   // /images/self/<id>-<第幾張>.jpg
function isSelfImageFile(file: string): boolean   // 圖片路由檢查檔名格式

// T-007 shared/rules/text.ts:自助刊登的說明只看字數(SELF_EXCERPT_LENGTH,10～500)與禁止內容,換行不限
function checkSelfExcerpt(text: string): 'selfExcerptLength' | 'excerptForbidden' | null

// T-007 server/services/image-convert.ts:依照片方向轉正、長邊最多 1200、JPEG 品質 80;不保留照片資訊(含拍攝地點);不是圖片或超過像素上限回 notImage
function convertImage(input: Buffer): Promise<{ ok: true; jpeg: Buffer; width: number; height: number } | { ok: false; reason: 'notImage' }>

// T-007 server/services/self-images.ts:一張一張依序下載(雲端硬碟唯讀範圍,每張 10 MB 以下)並轉檔;source 為 'sample' 讀 server/sample/images/<檔案代碼>.jpg;失敗的進 skipped,不丟例外,訊息不含金鑰
function loadSelfImages(config: { source: string; credentialsJson: unknown }, requests: readonly ImageRequest[], fetchImpl?: typeof fetch):
  Promise<{ images: Map<string, { jpeg: Buffer; width: number; height: number }>; skipped: SkippedRow[] }>   // Map 的鍵是 /images/self/<id>-<第幾張>.jpg

// T-016 shared/types/listing.ts
// SheetRows 多 processed: SheetRecord[](已處理;分頁不存在時是空陣列)、reviewState: { pending: SheetRecord[]; processed: SheetRecord[] }(每列目前的「狀態」「上架日期」)
// BuildSummary 多 blockedRows: SkippedRow[](排除名單擋下的列)、warnings: string[]
type ReviewSheet = 'pending' | 'processed'
interface ReviewWritebackEntry { sheet: ReviewSheet; id: string; row: number; action: 'status' | 'move' | 'dropLeftover'; status: string; listedOn: string | null }
interface ReviewWritebackPlan { builtOn: string; entries: ReviewWritebackEntry[]; unidentified: { sheet: ReviewSheet; row: number; reason: string }[] }

// T-016 server/services/sheet-source.ts:先讀分頁名稱;總表、排除名單、待審清單缺一個回 SHEET_FORMAT「找不到分頁「X」」;已處理可以沒有
function pickSheetRanges(titles: string[]): { ok: true; ranges: string[]; hasProcessed: boolean } | { ok: false; error: BuildError }

// T-016 shared/rules/publish.ts:總表 → 已處理 → 待審清單;已處理有同一個 id 時,待審清單那份不上架、跳過原因「跟已處理第 N 列重複」

// T-016 shared/rules/review-writeback.ts:打包時算每列該寫什麼(只放分頁、列號、id、狀態、日期)
function computeReviewWriteback(input: { rows: SheetRows; listedIds: ReadonlySet<string>; skipped: readonly SkippedRow[]; blockedRows: readonly SkippedRow[]; today: string }): ReviewWritebackPlan
// 寫回當下依目前兩個分頁內容算操作:依 id 重新找列、要補的標題格、要加到已處理的整列(依已處理欄序)、通過的勾選值、要寫的狀態格、要刪的列號(由大到小)、找不到的列
function planSheetOps(input: { pendingTable: string[][]; processedTable: string[][] | null; plan: ReviewWritebackPlan }): SheetOps
function isReviewWritebackPlan(value: unknown): value is ReviewWritebackPlan

// T-016 shared/rules/sheet-merge.ts:試算表位置小工具
function quoteSheet(sheet: string): string                            // 分頁名加單引號
function parseUpdatedRows(range: string): [number, number] | null     // append 回應的 updatedRange 取起訖列號

// T-016 server/services/review-writeback-file.ts:path(runtimeConfig.reviewWritebackPath)空白時不寫;打包時寫失敗不擋打包,摘要提醒
function writeReviewWriteback(plan: ReviewWritebackPlan, path: string): Promise<void>

// T-016 tools/ops/review-writeback.ts:正式站部署成功後執行;--plan <路徑> [--dry-run];只有 API 失敗以結束碼 1 結束

// T-007 server/services/listings-build.ts:打包時整份流程(讀試算表 → 檢查 → 下載轉檔圖片 → 寫執行摘要);資料檔與圖片路由共用同一份結果,包在 prerenderOnce 與 devCache 裡
function loadListingsBuild(): Promise<{ file: ListingsFile; images: Map<string, SelfImage> }>
// 路由 /images/self/<id>-<第幾張>.jpg(server/routes/images/self/[file].ts):檔名不合格式或沒有這張都是 404;圖片網址由列表頁 app/pages/[type]/index.vue 打包時一起登記

// shared/rules/summary.ts:執行摘要的 markdown 文字
function formatSummary(summary: BuildSummary): string
function formatBuildError(error: BuildError): string

interface BuildError {
  code: 'SHEET_UNREACHABLE' | 'SHEET_FORMAT'   // 讀不到、缺必要欄位
  message: string
}

// shared/types/listing.ts(T-003):列表頁的篩選條件
interface ListFilters {
  categories: CategoryCode[]    // 多選,任一符合即可;空陣列代表不限
  county: CountyCode | ''
  q: string                     // 關鍵字,最多 KEYWORD_MAX_LENGTH 個字
  subtype: string | ''          // 只有「找空間」用
  onlyNew: boolean              // 只看本週新增
}

// shared/rules/date.ts(T-003 新增)
function daysBetween(from: string, to: string): number           // 兩個 YYYY-MM-DD 相差天數(to - from)
function formatUpdatedOn(date: string | null): string | null     // 2026-12-07 → 12/7(一);null 回 null
function formatBuiltAt(iso: string): string | null               // 打包時間轉台北時間 MM/DD HH:mm;不合法回 null

// shared/rules/filter.ts(T-003):列表篩選,畫面與網址參數都用這一份
const EMPTY_FILTERS: ListFilters                                  // 不限的條件
function parseListQuery(query: Record<string, unknown>, type: ListingType): ListFilters  // 網址參數 → 條件;只收常數表內的值,subtype 只在 space 有效
function toListQuery(f: ListFilters): Record<string, string>      // 條件 → 網址參數(cat、county、q、sub、new);只寫有值的鍵
function sharedQuery(f: ListFilters): Record<string, string>      // 換入口時帶過去的參數:同 toListQuery 但不含 sub
function isNew(listedAt: string, today: string): boolean          // 收錄日離今天不到 NEW_WITHIN_DAYS 天(未來日期也算新)
function filterListings(items: readonly Listing[], type: ListingType, f: ListFilters, today: string): Listing[]
function sortListings(items: readonly Listing[]): Listing[]       // 收錄日新的在前;同一天照原順序
function latestPerType(items: readonly Listing[]): Listing[]      // 依 LISTING_TYPES 順序(找老師、徵模特、找學生、找空間)各取排序後最新一則;某入口沒有就跳過
function filterSubtypes(type: ListingType): readonly { code: string; label: string }[]  // 該入口可選的細項;只有 space 有,其他回空陣列

// shared/rules/labels.ts(T-003):代碼查名稱,畫面與規則共用
function typeLabel(code: string): string                            // 入口中文名;查不到回 ''
function subtypeLabel(code: string | null): string                  // 細項中文名;查不到回 ''
function categoryLabel(code: string): string                        // 類別中文名;查不到回 ''
function countyLabel(code: string): string                          // 縣市中文名;查不到(含 unknown)回 ''
function toListingType(value: unknown): ListingType | null          // 網址參數轉入口代碼;不是四個入口回 null

// shared/constants/listing.ts:LIST_BATCH_SIZE = 20(列表每批筆數)

// shared/rules/listings-view.ts(T-003):每頁只帶自己需要的資料與讀取狀態
type ListingsScope = 'meta' | 'latest' | ListingType              // meta 只留 builtAt、updatedOn,另帶 counts(每種入口的刊登數,頁首用);latest 是四種入口各最新一則(latestPerType)
type ListingsStatus = 'loading' | 'ready' | 'empty' | 'error'
function pickListings(file: ListingsFile, scope: ListingsScope): ListingsFile
function toListingsStatus(input: { pending: boolean; error?: unknown; data?: { items: readonly unknown[] } | null }): ListingsStatus

// shared/rules/listing-card.ts(T-003):卡片要顯示的文字,元件只負責排版
interface CardBadge { text: string; kind: 'new' | 'type' | 'org' | 'category' }
interface CardText { badges: CardBadge[]; place: string; ago: string; postedOn: string; account: string | null; isSelf: boolean }
function describeListing(listing: Listing, today: string): CardText   // place 無縣市時為「地區未提」;ago 為「今天收錄」或「N 天前收錄」;postedOn 為發文日 YYYY/MM/DD(讀 `Listing.postedOn`,卡片與詳情右下角都用);account 先用 Threads 帳號再用 IG 帳號

// app/composables/(T-003)
function useListings(scope: ListingsScope): { status: ComputedRef<ListingsStatus>; file: Ref<ListingsFile | undefined>; refresh: () => Promise<void> }  // 讀 /data/listings.json,打包時就只留 scope 要的部分
function useToday(builtAt: MaybeRefOrGetter<string | undefined>): ComputedRef<string>  // 打包出的畫面用打包當天,掛上後換成瀏覽器的台北今天
function useInfiniteList<T>(items: MaybeRefOrGetter<readonly T[]>, batchSize: number): { visible: ComputedRef<T[]>; hasMore: ComputedRef<boolean>; sentinel: Ref<HTMLElement | null> }  // 滑到底多顯示一批;已顯示筆數依網址記住
function useListFilters(type: MaybeRefOrGetter<ListingType>): ComputedRef<ListFilters>  // 目前網址的篩選條件;掛上前回 EMPTY_FILTERS

// shared/rules/links.ts(T-004):連結一律由這裡組出,每項重新檢查
interface ContactLinks { post: string | null; threads: string | null; ig: string | null }
function listingPath(id: string): string                           // /p/ + encodeURIComponent(id)
function contactLinks(listing: Pick<Listing, 'permalink' | 'threads' | 'ig'>): ContactLinks  // 不合格的項目回 null
function reportLink(url: string): string | null                    // 去前後空白後以 https:// 開頭才回,否則 null
function isListingPath(path: string): boolean                      // 網址是不是詳情頁(跟 listingPath 共用 /p/ 前綴)
interface ContactButtons { main: { href: string; kind: 'post' | 'threads' } | null; threads: string | null; ig: string | null }
function contactButtons(links: ContactLinks): ContactButtons       // 有原貼文以原貼文為主、threads 另給;沒有則以 Threads 為主、threads 為 null

// shared/rules/permalink.ts
function threadsProfileUrl(account: string): string                // https://www.threads.com/@<account>;permalink 與 links 共用

// shared/rules/detail.ts(T-004)
interface DetailField { label: string; value: string }
interface DetailText { badges: CardBadge[]; infoTags: string[]; postedOn: string; fee: string | null; isSelf: boolean }
function describeDetail(listing: Listing, today: string): DetailText  // infoTags:地區、來源;postedOn:發文日 YYYY/MM/DD(2026-12-15 改,取代收錄天數);帳號改由 links.ts 的 accountLinks 給

// shared/rules/leave-confirm.ts(T-004)
function needsLeaveConfirm(lastConfirmedOn: string | null, today: string): boolean  // lastConfirmedOn !== today

// shared/rules/listings-view.ts(T-004 新增)
interface ListingPick { builtAt: string; item: Listing | null }
type ListingStatus = 'loading' | 'ready' | 'missing' | 'error'
function pickListing(file: ListingsFile, id: string): ListingPick
function toListingStatus(input: { pending: boolean; error?: unknown; data?: ListingPick | null }): ListingStatus

// app/composables/(T-004)
function useListing(id: string): { status: ComputedRef<ListingStatus>; listing: ComputedRef<Listing | null>; builtAt: ComputedRef<string | undefined> }  // 打包時只留這一則
function useThreadsEmbed(container: Ref<HTMLElement | null>, permalink: MaybeRefOrGetter<string>): { status: Ref<'loading' | 'shown' | 'failed'>; reload: () => Promise<void> }  // 官方 embed.js 只載一次;容器內小視窗高度大於 0 算顯示,EMBED_TIMEOUT_MS 內沒有算失敗
function useLeaveConfirm(): { state: Ref<'closed' | 'open'>; pendingUrl: Ref<string | null>; request(url: string, trigger: HTMLElement): void; confirm(): void; cancel(): void }  // 今天(台北)確認過就直接開新分頁,沒有先跳提醒;儲存不能用時當作沒確認過
// useListings 另回 loaded(useAsyncData 的回傳值,可 await),給列表頁打包時登記詳情網址用

// shared/rules/id-list.ts(T-005)
type StoredIdsStatus = 'unknown' | 'ready' | 'unavailable'           // 還沒讀、讀到了、瀏覽器不給存取
function parseIdList(raw: string | null): string[]                 // null、壞掉的 JSON、不是陣列都回 [];只留非空字串,重複的留第一次出現的
function toggleId(list: readonly string[], id: string): string[]   // 有就拿掉、沒有放最前面
function addRecent(list: readonly string[], id: string, limit: number): string[]  // 放最前面(已有就移到最前面),只留 limit 個
function removeIds(list: readonly string[], ids: readonly string[]): string[]

// shared/rules/favorites.ts(T-005)
interface FavoriteSplit { listings: Listing[]; goneIds: string[] }  // goneIds = 資料裡找不到(已下架)
type FavoritesStatus = 'loading' | 'ready' | 'empty' | 'error'
function splitFavorites(ids: readonly string[], items: readonly Listing[]): FavoriteSplit  // 照收藏順序
function toFavoritesStatus(input: { storage: StoredIdsStatus; ids: readonly string[]; pending: boolean; error?: unknown; hasData: boolean }): FavoritesStatus  // 儲存未讀 → loading;沒收藏 → empty(不等資料);資料讀取中 → loading;失敗 → error

// shared/rules/share.ts(T-005)
type ShareMethod = 'system' | 'copy'
function shareMethod(env: { canShare: boolean; coarse: boolean }): ShareMethod  // 有系統分享而且是觸控螢幕才 system

// app/composables/(T-005)
function useStoredIds(key: StoredIdsKey): { status: ComputedRef<StoredIdsStatus>; ids: ComputedRef<string[]>; load(): void; save(next: string[]): boolean }  // load 只讀一次;save 失敗回 false 並改 unavailable
function useFavorites(): { status: ComputedRef<StoredIdsStatus>; ids: ComputedRef<string[]>; isFavorite(id: string): boolean; toggle(id: string): void; removeMany(ids: readonly string[]): void }  // 存不進去時提示「這個瀏覽器不能儲存收藏」
function useSeen(): { isSeen(id: string): boolean; markSeen(id: string): void }  // 最多 SEEN_LIMIT 則,存不進去不提示
function useToast(): { toast: Readonly<Ref<{ message: string; seq: number } | null>>; show(message: string): void }  // 顯示 TOAST_MS 毫秒,新的蓋掉舊的
function useShare(): { share(): Promise<void> }  // 手機系統分享、其他複製 window.location.href;進行中不重複觸發
function useFavoriteListings(): { status: ComputedRef<FavoritesStatus>; listings: ComputedRef<Listing[]>; removedCount: Readonly<Ref<number>>; dismissRemoved(): void; builtAt: ComputedRef<string | undefined> }  // 在瀏覽器端讀整份資料檔;已下架的自動從收藏移除,removedCount 記移除幾則(資料讀不到時不移除)

// server/services/prerender-once.ts(T-004)
function prerenderOnce<T>(key: string, fn: () => Promise<T>): Promise<T>  // 打包期間同一個 key 只跑一次(失敗也重用),否則每次跑
```

- 打包遇到 `BuildError` 就失敗,舊版網站繼續上線;Actions 的執行摘要顯示原因。
- 單列不合格只跳過那一列,跳過的清單寫進 Actions 的執行摘要。
- 規則函式只吃參數、回傳值,不碰網路和儲存。篩選只有 `shared/rules/filter.ts` 一份,畫面直接用它。
- 營運工具的指令(`tools/ops/`):`add`(寫入每週整理好的列)、`takedown <id|帳號|貼文網址>`(找到後先列出、確認才改成已下架)、`check-links`(原貼文打不開的改成失效)、`deploy`(觸發更新網站)。失敗時印出原因,不改任何一格。

## 狀態

- 資料檔讀取(畫面):`loading → ready | empty | error`。`error` 顯示出錯版 logo 加「重新整理」。
- Threads 嵌入:`loading → shown | failed`。8 秒內沒顯示就算失敗,換成說明 + 開頭一小段 + 「重新載入」「前往原貼文」。
- 離站提醒:`closed → open → (confirmed → 前往) | (cancelled → closed)`;今天確認過就直接前往。嵌入框裡的連結攔不到,所以嵌入框上方固定顯示一行警語。
- cookie 同意:`unknown → granted | denied`;只有 `granted` 才載入 GTM。
- 營運工具下架:`找到 → 確認 → 已改試算表 → 已觸發更新 → 已上線(確認詳情頁 404)`;任一步失敗就停,印出停在哪一步。

## 資料結構

試算表(範本由 T-002 建立):

- **總表**(不公開):公開欄位 + 狀態、退回原因、按讚數、留言數、備註(試算表標題與內容用中文,打包時轉成程式代碼)。
- **排除名單**(不公開):帳號、原因、日期。
- **待審清單**(接 Google 表單回覆,不公開):表單欄位 + 營運者勾選的 `通過`、`退回原因`、`通過日期`。打包時讀「勾選通過」的列,`id` 由送出時間產生。
- 試算表不發佈到網路。打包與營運工具共用一個服務帳號,試算表權限是「編輯者」;打包時程式只向 Google 要唯讀範圍(`spreadsheets.readonly`),只有營運工具寫入時才要寫入範圍(`spreadsheets`)。

欄位用標題名稱對應;多的欄位忽略;缺必要欄位就是 `SHEET_FORMAT`。打包只取公開欄位,內部欄位不會被帶出去。

瀏覽器儲存(`localStorage`,鍵名集中在常數檔):收藏的 `id`、看過的 `id`(最多 500 則)、離站提醒最後確認日期、cookie 同意結果。

## 擴充點

| 擴充點 | 為了哪張許願卡 | 現在怎麼做 | 之後怎麼換 |
|---|---|---|---|
| 類型、細項、類別集中在一份常數表(含顏色、圖示鍵) | W-002 揪同學、W-003 健身等領域、W-004 徵人、W-005 二手器材 | 類型 → 細項;類別一層 | 加類型或類別只改常數表與表單選項;W-003 再加「領域」一層 |
| 行政區獨立一欄 | W-001 地圖 | 只顯示 | 地圖以行政區聚合 |
| 靜態產生的路由 | 產品規劃「應該」:類別 × 地區固定頁 | 首頁、四個入口、詳情 | 加 `/[type]/[category]/[county]` 路由,沿用同一份資料檔 |

W-006 官方帳號、W-007 驗證本人不影響程式,不預留。

## 效能

- 資料量估計:每週新增約 100～200 則,內容不自動到期,在架數量會一直累積;`listings.json` 起初壓縮後約 100 KB,超過 5,000 則另開單拆檔。
- 目標:手機 4G 首屏 2.5 秒內;篩選 100 毫秒內反應;按「更新網站」到上線 5 分鐘內。
- 會變慢的地方:篩選在瀏覽器跑全部資料 → 900 則量級沒問題;超過 5,000 則時另開單改成依入口拆檔。

## 常數與設定

- `shared/constants/`:類型、細項、類別、縣市與行政區、一頁顯示筆數、說明字數(整理的貼文 10～200;自助刊登 10～500)、帳號格式、嵌入逾時(8 秒)、儲存鍵名、時區(`Asia/Taipei`)。
- GitHub Actions 祕密:`GOOGLE_SA_READONLY_JSON`(服務帳號金鑰,名稱沿用;打包與「匯入 Muse CSV」共用)、`SHEET_ID`、`CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID`。
- 公開設定:`NUXT_PUBLIC_GTM_ID`、`NUXT_PUBLIC_FORM_URL_*`(下架、檢舉、自助刊登)。
- 只放本機:`THREADS_ACCESS_TOKEN`。

## 出錯的情況

| 情況 | 怎麼處理 |
|---|---|
| 打包時試算表讀不到、缺必要欄位 | 打包失敗,舊版網站照常;Actions 發失敗通知 |
| 某一列不合格(類型不在清單、帳號格式錯、日期壞、貼文網址不對、說明含網址電話角括號或超過字數) | 跳過那一列,列在執行摘要 |
| `id` 重複 | 保留第一筆,列在執行摘要 |
| 帳號在排除名單 | 打包排除(包含已經上架的) |
| 原作者刪文 | `check-links` 每週把打不開的改成失效 |
| 收藏的 `id` 已不在 | 打開收藏頁時自動從收藏移除,提示「有 N 則收藏已經下架,已幫你從收藏移除」(T-005 使用者決定,2026-12-13);資料讀不到時不移除 |
| 詳情網址的 `id` 已不在 | 404 頁(出錯版 logo +「這則已下架」) |
| Threads 嵌入載不出來 | 見「狀態」 |
| GTM 被擋 | 網站功能不受影響 |
| 兩次更新網站同時觸發 | Actions 設同一時間只跑一次,後到的排隊 |
| 營運工具改到一半失敗 | 不觸發更新;印出停在哪一步,重跑同一指令結果相同 |

## 安全

- 外部資料入口:試算表(含自助刊登內容)、網址參數、Threads 嵌入。
- 試算表的每一列在打包時逐欄檢查,自助刊登的說明再驗一次字數、換行、網址、電話、LINE、信箱、角括號;不完全信任表單。
- 網址參數:類型、細項、類別、縣市只接受常數表裡的值;關鍵字最多 30 字,只當文字比對。
- 顯示一律文字插值,lint 禁用 `v-html`;外部連結加 `rel="noopener noreferrer"`。
- 內容安全政策:只允許自己、Threads 嵌入(兩個網域)、同意後的 GTM／GA4。GTM 帳號只給營運者並開兩步驟驗證。
- 金鑰:服務帳號金鑰放 GitHub 祕密(試算表權限是編輯者,打包只要唯讀範圍);Threads token 只放本機,不進 repo。
- 自助刊登擋機器人:Google 表單沒有次數限制,由人工審核把關。
- CI:workflow 寫最小 `permissions`、外掛鎖雜湊值;lock 檔鎖版本、開自動更新檢查。

## 紀錄與追查

- 每次打包在 Actions 執行摘要列出:讀到幾列、上架幾則、跳過的列(哪張表、第幾列、原因)。
- 營運者發現「改了沒出現」:先看最近一次打包有沒有成功,再看那列有沒有在跳過清單裡。寫進 `docs/operations.md`。
- 營運工具每次改試算表,在總表的 `note` 加上日期與動作。

## 相容與上線順序

- 試算表欄位用標題對應,加欄不影響;改名或刪欄要先改常數表再改試算表。
- `id` 不改,舊收藏與分享連結一直有效;下架後連到 404 頁。
- 上線順序:打包與資料讀取先上(用測試試算表),畫面陸續接;統計與 cookie 同意要在正式公開前上。

## 測試分層

- 單元測試(Vitest):`shared/rules/` 全部,含壞掉的列、時區邊界(台北半夜)、排除名單、自助刊登說明的各種違規寫法。
- e2e(Playwright):用範例資料打包後跑主要流程——首頁選入口 → 篩類別與縣市 → 開詳情 → 按聯絡跳提醒 → 確認前往;收藏後重新整理還在。
- 不用 mock 的一條:上線前用測試試算表跑一次「手機改成已下架 → 按更新網站 → 10 分鐘內詳情頁 404」。

## 要先試做

| 要驗證什麼 | 怎麼試 | 試不成功的備案 | 由哪張單先做 | 結果 |
|---|---|---|---|---|
| GitHub Actions 用唯讀服務帳號讀得到試算表,打包加部署 5 分鐘內完成;手機 App 按得到「更新網站」 | 建測試試算表,推一次、手機按一次,各計時 | 改用 Cloudflare 自己的打包 + 部署網址 | T-002 | 通過(2026-12-12):手機按「更新網站」38 秒、推程式 46 秒,都讀真試算表 |
| Threads 嵌入在站內換頁後能重新顯示;失敗時偵測得到 | 嵌入元件站內換頁五次、斷網一次 | 改用直接嵌入貼文的嵌入頁(小視窗) | T-004 | 通過(2026-12-13):官方嵌入程式 `embed.js` 只載一次,站內換頁後呼叫 `window.instgrm.Embeds.process()` 重新掃描,A、B 兩則來回五次都顯示;以「小視窗高度大於 0」判定顯示,擋掉 Threads 網路時 8 秒判定失敗;程式沒下載成功時要移掉標籤重抓,重新載入才會成功 |
| Google 表單能做到哪些檢查(分支、類別最多 3 個、帳號格式、說明字數) | 照產品規劃的欄位建表單,逐條試填違規內容 | 做不到的改由打包檢查與人工審核擋 | T-007 | 通過(2026-12-14):當時用腳本建好表單(2026-12-15 起表單以線上那份為準,腳本已拿掉,見決策紀錄)。擋得到:類型 → 細項與縣市 → 行政區的分支、類別最多 3 個、帳號格式(開頭可有 `@`,大小寫都收)、說明字數 10～500(含換行,自助說明不限換行);每題只能設一種檢查,所以網址電話 LINE 信箱角括號、Threads 和 IG 至少一個表單擋不到,由打包檢查擋(實測留電話、兩個帳號空白照樣送出)。上傳圖片題腳本做不出來,要手動加;有上傳題時填表要登入 Google。回應格式:時間戳記 `2026/12/14 下午 2:01:16`、複選以 `, ` 分開、圖片是 `https://drive.google.com/open?id=…`(多張是「, 」分開,2026-12-15 實測三張);預先放在「通過」欄的勾選框不影響新回覆從第 2 列往下寫。2026-12-15 補:「至少一個帳號」改用區段跳題擋得到(先問有沒有 Threads,再進各自必填的那一段),實測兩條路線帳號空白都送不出去 |
| GA4 在同意前完全不載入,同意後事件正常 | 預覽環境開 GA4 即時報表,拒絕/同意各試一次 | — | T-008 | 待試 |
| Threads 關鍵字搜尋 API 申請得到權限、搜得到美業貼文;權杖 60 天換新 | 建 Meta 應用程式、送審、用三個關鍵字試搜 | 改成手動搜尋 + 營運工具幫忙寫入 | T-010 | 待試 |

## 工作拆分

| 單 | 做技術設計裡的哪部分 | 依賴 |
|---|---|---|
| T-001 建骨架 | git 與 GitHub repo、Nuxt + TypeScript、型別檢查、lint(禁用 `v-html`、架構邊界)、Vitest、Playwright、打包與部署 workflow(三種觸發)、CSP、套件鎖定、設計規範轉成 CSS 變數、版面外框 | — |
| T-002 試算表與資料讀取 | 試算表範本、服務帳號、試算表讀取、列解析與可上架判斷、`listings.json`、執行摘要;試做 1 | T-001 |
| T-003 首頁與列表 | 文字樣式(字級用 rem、手機 767px 以下 20px 以上的大字縮一級,照設計規範的字級表)、入口、依類別逛、本週新收錄、篩選放網址、只看本週新增、卡片、沒結果 | T-002 |
| T-004 詳情與聯絡 | 詳情頁、嵌入元件(試做 2)、聯絡區、警語、離站提醒、404 | T-002 |
| T-005 收藏與分享 | 收藏、灰色失效列、分享連結 | T-003、T-004 |
| T-006 說明頁與 SEO | 收錄與下架、免責、表單入口、每頁標題描述、分享預覽圖、固定的 sitemap、詳情頁不收錄 | T-001 |
| T-007 自助刊登表單與審核 | Google 表單(試做 3)、待審清單、打包讀取通過的列、`docs/operations.md` | T-002 |
| T-008 統計 | cookie 同意、GTM、GA4、聯絡按鈕與篩選事件(試做 4) | T-004 |
| T-009 營運工具 | `add`、`takedown`、`check-links`、`deploy` | T-002 |
| T-010 收資料工具 | Threads 搜尋 API 申請與工具(試做 5) | T-009 |

T-010 的權限送審要等,可以跟 T-001 同時開始申請。

## 決策紀錄

- 2026-12-15(T-007):表單以線上那份為準,拿掉建表單的腳本產生器(`tools/form/`);`shared/constants/form.ts` 只留網站要對得上的題目名稱與選項文字,其他設定(說明、必填、回應驗證、跳題)記在 `docs/operations.md` 第 5 段。帳號用分支擋(有 Threads → Threads 必填、IG 選填;沒有 → 「你的 IG 帳號」必填),打包時「IG 帳號」「你的 IG 帳號」兩欄合併讀。不採用:繼續用腳本產生(營運者在表單上改的東西腳本跟不上,兩邊會對不上);一題放兩個帳號照格式填(寫法五花八門,程式判斷不了)。
- 2026-12-14(T-007):自助刊登表單用 Google 腳本從 `shared/constants/form.ts`、`districts.ts` 產生,改選項改常數後重建。刊登者可附最多 5 張圖,打包時用同一個服務帳號加雲端硬碟唯讀範圍下載,縮到長邊 1200、轉 JPEG、拿掉照片資訊(含拍攝地點),存成網站自己的 `/images/self/<id>-<第幾張>.jpg`;不直接連雲端硬碟(要把檔案公開、檔名帶上傳者名稱)。表單收集填表人的 Google 信箱,只在待審清單給營運者聯絡用,不進資料檔。說明與整理貼文的開頭一小段上限放寬到 200 字(營運者決定);自助刊登的說明另放寬到 10～500 字、不限換行(整理貼文仍 10～200 字、最多換行 2 次)。自助刊登最多收 5 張圖、每張 10 MB;表單由 `tools/form/build-form-script.ts` 產生的 Apps Script 建,上傳圖片題要手動加。選填 Threads 貼文網址,要跟填的 Threads 帳號同一人才嵌入;不是本人或格式錯時那則照常上架、不嵌入,並寫進執行摘要。卡片在標籤列右邊放 72×72 小方圖(營運者決定),詳情頁左右滑、一次一張。行政區用跟著縣市變的下拉,清單 `shared/constants/districts.ts`(368 個)。代價:填表要登入 Google;這把金鑰外流時對方也能讀上傳資料夾。
- 2026-12-14(T-006):正式網址集中在 `nuxt.config.ts` 的 `runtimeConfig.public.siteUrl`(預設 `https://popjio.com`),分享預覽、每頁網址、`sitemap.xml`、`robots.txt` 都從這裡組;部署設定不另外寫正式網址,只有預覽站打包時用環境變數換成預覽站網址。`popjio.com` 寫進 `wrangler.jsonc` 的正式站設定。不採用:在 Cloudflare 後台手動綁網域(設定不在程式碼裡,重建容易漏);sitemap 手寫在 `public/`(網址寫死)。
- 2026-12-11(T-001):入口類型 `ListingType` 由 `shared/constants/listing.ts` 的 `LISTING_TYPES` 推導,不另外在型別檔寫一份;頁首入口讀同一張表。
- 2026-12-11:資料放 Google 試算表,每次打包時讀取;營運者在手機改試算表並按「更新網站」,或由營運工具代改。不採用:執行時每 5 分鐘同步一份副本(多一套暫存與同步,免費方案運算時間可能不夠)、資料庫加管理後台(要多做登入、後台、備份)。重新考慮的時機:垃圾刊登多到人工審不完、營運者不只一人、或同時在架超過 5,000 則。
- 2026-12-11:Nuxt 靜態產生,放 Cloudflare;打包由 GitHub Actions 執行(推程式、手動、每天一次)。不採用:Vue 單頁網站(搜尋引擎看不到內容)、伺服器端即時產生(要處理暫存與運算時間上限)。重新考慮的時機:要求下架即時生效。
- 2026-12-11:打包用唯讀服務帳號讀試算表,不用「發佈到網路」。不採用:發佈 CSV(容易把內部欄位一起公開)。
- 2026-12-11:收資料先試 Threads 官方關鍵字搜尋 API。不採用:程式自動爬網頁(違反使用條款、易壞)。備案:手動搜尋 + 營運工具寫入。
- 2026-12-11:統計用 GTM + GA4,使用者同意 cookie 後才載入。不採用:GoatCounter(報表較陽春)。產品規劃「不追蹤個人的流量統計」改為「同意後才啟用的流量統計」。
- 2026-12-11:自助刊登用 Google 表單,表單做不到的檢查由打包檢查與人工審核補上。不採用:自己寫表單(要多一個寫入接口與防機器人)。重新考慮的時機:垃圾送出多到人工審不完。
- 2026-12-11:詳情頁不給搜尋引擎收錄。重新考慮的時機:做「類別 × 地區」固定頁時一併檢討。
- 2026-12-12(T-002):試算表的標題與內容用中文(「類型」欄填「我想學」、「狀態」欄填「已下架」),打包時轉成程式代碼。不採用:試算表填英文代碼(營運者在手機上填不方便)。
- 2026-12-12(T-002):讀試算表用 Google 官方登入小套件 `google-auth-library` 換通行證,再直接打試算表 API。不採用:`googleapis`(約 250 MB,安裝與上線變慢)、自己簽通行證(簽章寫錯會讀不到或有安全風險)。
- 2026-12-12(T-002):範例資料要明確指定才用(`NUXT_LISTINGS_SOURCE=sample`),沒設定又讀不到試算表就打包失敗。不採用:讀不到自動改用範例資料(試算表壞掉時網站會靜靜換成範例內容上線)。
- 2026-12-12(T-002):內容不自動到期,舊內容靠失效檢查與下架收起(使用者決定)。不採用:30 天到期。
- 2026-12-12(T-002):正式站與測試站先共用同一組 `SHEET_ID` 祕密;正式上線前另開單拆開。
- 2026-12-12:打包與營運工具共用一個服務帳號,試算表權限改成編輯者,金鑰放 GitHub 祕密 `GOOGLE_SA_READONLY_JSON`(名稱沿用);打包程式維持只要唯讀範圍,「匯入 Muse CSV」寫入時才要寫入範圍(專案負責人決定)。不採用:另建只放本機的編輯服務帳號(匯入要在 GitHub Actions 執行)。代價:這把金鑰外流時對方能改試算表。
- 2026-12-12(T-002 試做 1):打包與部署維持由 GitHub Actions 執行。實測手機按「更新網站」38 秒、推程式自動部署 46 秒跑完,遠低於 5 分鐘。不採用:改用 Cloudflare 自己的打包與部署網址(備案,不需要)。
- 2026-12-13(T-004 試做 2):Threads 嵌入用官方嵌入程式,站內換頁後呼叫 `window.instgrm.Embeds.process()` 重新掃描;顯示與否看程式插入的小視窗高度是否大於 0,8 秒內沒有就算失敗。不採用:直接放貼文的嵌入頁當小視窗(高度要自己猜,長貼文會被切掉或留白)。
- 2026-12-15(T-016):拿掉每天自動更新,官網只在推程式、營運者按「更新網站」時更新(使用者決定)。審核狀態在正式站部署成功後,照打包時算好的寫回清單寫回待審清單,上架或退回的列搬到「已處理」;寫回由 `tools/ops/` 的指令做,打包本身仍只要唯讀範圍。不採用:部署後重讀試算表重算(營運者在更新那幾分鐘改了試算表,寫回會跟網站實際內容不一致)、打包當下直接寫回(部署失敗時列已被搬走、標成已上架)。

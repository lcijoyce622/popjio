import type { ListingType } from './listing'

// 自助刊登 Google 表單:以線上那份表單為準(營運者直接在 Google 表單改)。
// 這裡只放網站要對得上的東西:題目名稱(= 待審清單的欄標題)和選項文字;
// 改線上表單的題目名稱或選項文字前,先改這裡。其他(說明、必填、檢查、區段跳題)見 docs/operations.md。

// 「你要刊登什麼」的選項 → 入口代碼(表單文字跟總表的 sheetLabel 不同,不能混用)
export const FORM_TYPE_CHOICES = [
  { label: '我在招生', type: 'course' },
  { label: '我要徵模特', type: 'model' },
  { label: '我想找老師或當學徒', type: 'seeking' },
  { label: '我有空間或想找空間', type: 'space' },
] as const satisfies readonly { label: string; type: ListingType }[]

// 各入口的細項選項 → 細項代碼(代碼沿用 LISTING_SUBTYPES)
export const FORM_SUBTYPE_CHOICES = {
  course: [
    { label: '課程', code: 'class' },
    { label: '體驗課', code: 'trial' },
  ],
  model: [],
  seeking: [
    { label: '想找老師', code: 'teacher' },
    { label: '想當學徒', code: 'apprentice' },
  ],
  space: [
    { label: '桌位分租', code: 'desk' },
    { label: '時租', code: 'hourly' },
    { label: '合租', code: 'share' },
    { label: '整間出租', code: 'whole' },
    { label: '想找空間', code: 'wanted' },
  ],
} as const satisfies Record<ListingType, readonly { label: string; code: string }[]>

// 題目標題 = 待審清單的欄標題;細項、行政區每個分支一題,標題不能重複
export const FORM_QUESTIONS = {
  submittedAt: '時間戳記',
  type: '你要刊登什麼',
  subtype: { course: '細項(招生)', seeking: '細項(想學)', space: '細項(空間)' },
  categories: '類別',
  county: '縣市',
  district: (countyLabel: string) => `行政區(${countyLabel})`,
  excerpt: '簡短說明',
  threads: 'Threads 帳號',
  ig: 'IG 帳號',
  // 選「沒有 Threads」的人填這題(必填);跟 IG 帳號是同一件事,打包時兩欄合併讀
  igOnly: '你的 IG 帳號',
  post: 'Threads 貼文網址',
  image: '圖片',
  // 營運者審核用的三欄(在待審清單最右邊手動加)
  approved: '通過',
  approvedAt: '通過日期',
  rejectReason: '退回原因',
} as const

export const IMAGE_LIMITS = {
  maxCount: 5,
  maxBytes: 10 * 1024 * 1024,
  maxSide: 1200,
  quality: 80,
} as const

// 每張圖的大小上限(MB),給摘要原因用
export const IMAGE_MAX_MB = IMAGE_LIMITS.maxBytes / 1024 / 1024

// 待審清單「通過」勾選框打勾時讀到的文字
export const APPROVED_VALUE = 'TRUE'
export const UNAPPROVED_VALUE = 'FALSE'

// 待審清單「退回原因」下拉的四個選項(寫回搬到已處理時照設下拉)
export const SELF_REJECT_REASONS = [
  '帳號查不到',
  '帳號太新或沒有內容',
  '內容不符',
  '疑似詐騙',
] as const

// 自助刊登圖片在網站上的路徑開頭
export const SELF_IMAGE_PREFIX = '/images/self/'

// 下架與檢舉表單:題目代號與選項文字要跟線上表單一致(換表單時代號會變,見 docs/operations.md 第 13 段)
export const REPORT_FORM = {
  entries: { type: 'entry.912360268', listing: 'entry.1338877597' },
  types: { report: '檢舉不當內容或疑似詐騙', takedown: '下架我的貼文', edit: '修改我的貼文' },
  menu: [
    { kind: 'report', label: '檢舉這則內容' },
    { kind: 'takedown', label: '申請下架這則' },
    { kind: 'edit', label: '申請修改這則' },
  ],
} as const
export type ReportKind = keyof typeof REPORT_FORM.types

// 前往 Google 表單前的提示框文字(T-017);每次點都跳
export const FORM_LEAVE = {
  post: {
    title: '要前往刊登表單',
    items: [
      '會開新分頁到 Google 表單，要登入 Google 才能填。',
      '填類型、類別、地區和一段說明，留下你的 Threads 或 IG 帳號。',
      '我們看過才會上架，通常在每週更新時出現。',
    ],
  },
  report: {
    title: '要前往申請表單',
    items: [
      '會開新分頁到 Google 表單，要登入 Google 才能填。',
      '「是哪一則」和申請類型已經幫你填好。',
      '我們會盡快處理。',
    ],
  },
  note: '網站上不會顯示你的 Google 信箱。',
  cancel: '先不要',
  go: '前往表單',
} as const
export type FormLeaveKind = 'post' | 'report'

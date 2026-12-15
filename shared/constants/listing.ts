// 配色:類型與類別共用四組漸層(淺色、深色)
const PALETTE = {
  pink: ['#FF9DB9', '#F0507F'],
  orange: ['#FFC98A', '#FF8A3D'],
  green: ['#7EDCC4', '#22B594'],
  blue: ['#8CCBFF', '#3E97F0'],
} as const

export const LISTING_TYPES = [
  { code: 'course', label: '找老師', sheetLabel: '我想學', icon: 'book', colors: PALETTE.pink },
  { code: 'model', label: '徵模特', sheetLabel: '徵模特', icon: 'hand', colors: PALETTE.orange },
  { code: 'seeking', label: '找學生', sheetLabel: '有人想學', icon: 'ask', colors: PALETTE.green },
  { code: 'space', label: '找空間', sheetLabel: '找空間', icon: 'home', colors: PALETTE.blue },
] as const

export type ListingType = (typeof LISTING_TYPES)[number]['code']
export type ListingTypeIcon = (typeof LISTING_TYPES)[number]['icon']

export const LISTING_SUBTYPES = {
  course: [
    { code: 'class', label: '課程', sheetLabel: '課程' },
    { code: 'trial', label: '體驗課', sheetLabel: '體驗課' },
  ],
  model: [],
  seeking: [
    { code: 'teacher', label: '學生', sheetLabel: '想找老師' },
    { code: 'apprentice', label: '學徒', sheetLabel: '想當學徒' },
  ],
  space: [
    { code: 'desk', label: '桌位分租', sheetLabel: '桌位分租' },
    { code: 'hourly', label: '時租', sheetLabel: '時租' },
    { code: 'share', label: '合租', sheetLabel: '合租' },
    { code: 'whole', label: '整間', sheetLabel: '整間' },
    { code: 'wanted', label: '有人求租', sheetLabel: '有人求租' },
  ],
} as const satisfies Record<
  ListingType,
  readonly { code: string; label: string; sheetLabel: string }[]
>

export const CATEGORIES = [
  { code: 'nail', label: '美甲', icon: 'nail', colors: PALETTE.pink },
  { code: 'lash', label: '美睫', icon: 'lash', colors: PALETTE.orange },
  { code: 'massage', label: '按摩美體', icon: 'massage', colors: PALETTE.green },
  { code: 'skincare', label: '美容護膚', icon: 'skincare', colors: PALETTE.blue },
  { code: 'brow', label: '霧眉紋繡', icon: 'brow', colors: ['#FFD76A', '#F2A51D'] },
  { code: 'wax', label: '熱蠟除毛', icon: 'wax', colors: ['#FFB199', '#F26A4B'] },
  { code: 'makeup', label: '彩妝新秘', icon: 'makeup', colors: ['#F7A8D8', '#D64FA6'] },
] as const

export type CategoryCode = (typeof CATEGORIES)[number]['code']

// 每則選 1 到 3 個類別
export const CATEGORIES_COUNT = { min: 1, max: 3 } as const

// 文字一律用「臺」;解析時把輸入的「台」換成「臺」
export const COUNTIES = [
  { code: 'taipei', label: '臺北市' },
  { code: 'new-taipei', label: '新北市' },
  { code: 'keelung', label: '基隆市' },
  { code: 'taoyuan', label: '桃園市' },
  { code: 'hsinchu-city', label: '新竹市' },
  { code: 'hsinchu-county', label: '新竹縣' },
  { code: 'miaoli', label: '苗栗縣' },
  { code: 'taichung', label: '臺中市' },
  { code: 'changhua', label: '彰化縣' },
  { code: 'nantou', label: '南投縣' },
  { code: 'yunlin', label: '雲林縣' },
  { code: 'chiayi-city', label: '嘉義市' },
  { code: 'chiayi-county', label: '嘉義縣' },
  { code: 'tainan', label: '臺南市' },
  { code: 'kaohsiung', label: '高雄市' },
  { code: 'pingtung', label: '屏東縣' },
  { code: 'yilan', label: '宜蘭縣' },
  { code: 'hualien', label: '花蓮縣' },
  { code: 'taitung', label: '臺東縣' },
  { code: 'penghu', label: '澎湖縣' },
  { code: 'kinmen', label: '金門縣' },
  { code: 'lienchiang', label: '連江縣' },
] as const

// 列表頁縣市下拉的分組
export const COUNTY_REGIONS = [
  {
    label: '北部',
    counties: [
      'taipei',
      'new-taipei',
      'keelung',
      'taoyuan',
      'hsinchu-city',
      'hsinchu-county',
      'yilan',
    ],
  },
  { label: '中部', counties: ['miaoli', 'taichung', 'changhua', 'nantou', 'yunlin'] },
  { label: '南部', counties: ['chiayi-city', 'chiayi-county', 'tainan', 'kaohsiung', 'pingtung'] },
  { label: '東部', counties: ['hualien', 'taitung'] },
  { label: '離島', counties: ['penghu', 'kinmen', 'lienchiang'] },
] as const

export const UNKNOWN_COUNTY = { code: 'unknown', label: '未提' } as const

export type CountyCode = (typeof COUNTIES)[number]['code'] | typeof UNKNOWN_COUNTY.code

// 字數一律用 Array.from(text).length 計算
// 2026-12-14 使用者決定放寬到 200 字(T-007)
export const EXCERPT_LENGTH = { min: 10, max: 200 } as const
// 自助刊登的說明:10 到 500 字、不限換行(2026-12-14 使用者決定)
export const SELF_EXCERPT_LENGTH = { min: 10, max: 500 } as const
export const EXCERPT_MAX_LINE_BREAKS = 2
export const FEE_MAX_LENGTH = 30
export const DISTRICT_MAX_LENGTH = 10

// 英文小寫、數字、底線、點,最多 30 字,不能用點開頭或結尾
export const ACCOUNT_PATTERN = /^(?!\.)(?!.*\.$)[a-z0-9._]{1,30}$/

export const THREADS_HOSTS = [
  'www.threads.com',
  'threads.com',
  'www.threads.net',
  'threads.net',
] as const

// 列表頁:每批顯示筆數、關鍵字上限、「新」的天數
export const LIST_BATCH_SIZE = 20
export const KEYWORD_MAX_LENGTH = 30
export const NEW_WITHIN_DAYS = 7

export const TIMEZONE = 'Asia/Taipei'

export const LISTING_TYPES = [
  { code: 'course', label: '我想學', icon: 'book' },
  { code: 'model', label: '徵模特', icon: 'hand' },
  { code: 'seeking', label: '有人想學', icon: 'ask' },
  { code: 'space', label: '找空間', icon: 'home' },
] as const

export type ListingType = (typeof LISTING_TYPES)[number]['code']
export type ListingTypeIcon = (typeof LISTING_TYPES)[number]['icon']

export const LISTING_SUBTYPES = {
  course: [
    { code: 'class', label: '課程' },
    { code: 'trial', label: '體驗課' },
  ],
  model: [],
  seeking: [
    { code: 'teacher', label: '想找老師' },
    { code: 'apprentice', label: '想當學徒' },
  ],
  space: [
    { code: 'desk', label: '桌位分租' },
    { code: 'hourly', label: '時租' },
    { code: 'share', label: '合租' },
    { code: 'whole', label: '整間' },
    { code: 'wanted', label: '有人求租' },
  ],
} as const satisfies Record<ListingType, readonly { code: string; label: string }[]>

export const CATEGORIES = [
  { code: 'nail', label: '美甲' },
  { code: 'lash', label: '美睫' },
  { code: 'massage', label: '按摩美體' },
  { code: 'skincare', label: '美容護膚' },
  { code: 'brow', label: '霧眉紋繡' },
  { code: 'wax', label: '熱蠟除毛' },
  { code: 'makeup', label: '彩妝新秘' },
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

export const UNKNOWN_COUNTY = { code: 'unknown', label: '未提' } as const

export type CountyCode = (typeof COUNTIES)[number]['code'] | typeof UNKNOWN_COUNTY.code

// 字數一律用 Array.from(text).length 計算
export const EXCERPT_LENGTH = { min: 10, max: 100 } as const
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

export const TIMEZONE = 'Asia/Taipei'

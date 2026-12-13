// Muse 匯出的 CSV 轉進總表用的常數;規則見 docs/sheet.md「整理資料的轉換規則」

// Muse CSV 的欄位標題(用標題對應,順序不拘)
export const MUSE_HEADERS = {
  batch: '批次',
  permalink: '貼文連結',
  postedAt: '發文日期',
  contentKind: '內容類型',
  content: '內容',
  needUnified: '需求類型_統一',
  needRaw: '需求類型_原始',
  domain: '領域',
  categories: '類別',
  region: '地區',
  fee: '費用',
  poster: '發文者身分',
  isRelevant: '主要內容是不是這個需求',
  spaceType: '空間類型',
  classFormat: '上課形式',
  likes: '愛心數',
  comments: '留言數',
  duplicate: '重複標記',
  postState: '貼文狀態',
} as const

// 貼文連結一定要有;內容與貼文狀態至少要有一欄(只有貼文狀態 = 只回報舊貼文有沒有被刪)
export const MUSE_REQUIRED_HEADERS = [MUSE_HEADERS.permalink] as const
export const MUSE_ONE_OF_HEADERS = [MUSE_HEADERS.content, MUSE_HEADERS.postState] as const

// 「貼文狀態」的寫法;空白視為存在
export const POST_STATES = { alive: '存在', deleted: '已刪除', unknown: '無法確認' } as const

// 總表的內部欄位(不上網站,但匯入會寫)
export const INTERNAL_HEADERS = {
  rejectReason: '退回原因',
  likes: '按讚數',
  comments: '留言數',
  note: '備註',
} as const

export const REJECT_REASONS = {
  hiring: 'v1 不收徵人',
  other: 'v1 不收其他',
  category: 'v1 不收此類別',
  categoryUnknown: '類別無法判斷',
  spaceType: '缺空間類型',
  contact: '說明含聯絡方式',
  irrelevant: '內容不是這個需求',
  needUnknown: '需求類型無法判斷',
  excerptShort: '開頭一小段不到 10 字',
  deleted: '貼文已刪除',
} as const

// 原始需求類型 → 總表類型;依序比對,先中先用
export const NEED_RULES = [
  { keywords: ['徵人', '招員工', '找合作', '合作夥伴', '徵才'], need: 'hiring' },
  { keywords: ['徵模特', '模特'], need: 'model' },
  { keywords: ['想找老師', '找老師'], need: 'seeking' },
  { keywords: ['老師招生', '找學生', '招生'], need: 'course' },
  { keywords: ['出租空間', '合租', '求租', '出租', '分租', '時租', '頂讓', '空間'], need: 'space' },
  { keywords: ['其他', '轉讓', '找工作'], need: 'other' },
] as const

export type MuseNeed = (typeof NEED_RULES)[number]['need']

export const NEED_TYPE_LABEL = {
  course: '我想學',
  model: '徵模特',
  seeking: '有人想學',
  space: '找空間',
} as const

// 空間類型(或內容)→ 細項;依序比對
export const SPACE_RULES = [
  { keywords: ['求租'], subtype: '有人求租' },
  { keywords: ['桌位', '床位', '分租'], subtype: '桌位分租' },
  { keywords: ['時租'], subtype: '時租' },
  { keywords: ['合租'], subtype: '合租' },
  { keywords: ['整間', '頂讓'], subtype: '整間' },
] as const

// 不收的類別
export const SPORT_KEYWORDS = ['運動', '身心', '健身', '皮拉提斯', '瑜伽', '瑜珈'] as const
export const HAIR_KEYWORD = '美髮'
export const HAIR_MAKEUP_KEYWORDS = ['新秘', '妝髮', '新娘'] as const
export const OTHER_CATEGORY = '其他'

// 類別寫法不在清單(或寫「其他」)時,用關鍵字歸到最接近的類別
export const CATEGORY_KEYWORDS = [
  { label: '美甲', keywords: ['美甲', '指甲', '凝膠', '光療'] },
  { label: '美睫', keywords: ['美睫', '睫毛', '接睫'] },
  { label: '按摩美體', keywords: ['按摩', '美體', '頭療', '芳療', 'SPA', 'spa', '經絡'] },
  { label: '美容護膚', keywords: ['護膚', '美容', '臉部', '皮膚管理', '保養'] },
  { label: '霧眉紋繡', keywords: ['霧眉', '紋繡', '繡眉', '飄眉', '眉毛'] },
  { label: '熱蠟除毛', keywords: ['除毛', '熱蠟', '蜜蠟'] },
  { label: '彩妝新秘', keywords: ['新秘', '彩妝', '妝髮', '化妝'] },
] as const

// 縣轄市 → 所屬的縣
export const COUNTY_CITIES = {
  彰化市: '彰化縣',
  宜蘭市: '宜蘭縣',
  苗栗市: '苗栗縣',
  屏東市: '屏東縣',
} as const

// 少了「市」「縣」也看得出來的縣市簡寫(新竹、嘉義分不出市或縣,不列)
export const COUNTY_SHORT = {
  臺北: '臺北市',
  新北: '新北市',
  基隆: '基隆市',
  桃園: '桃園市',
  臺中: '臺中市',
  臺南: '臺南市',
  高雄: '高雄市',
  苗栗: '苗栗縣',
  彰化: '彰化縣',
  南投: '南投縣',
  雲林: '雲林縣',
  屏東: '屏東縣',
  宜蘭: '宜蘭縣',
  花蓮: '花蓮縣',
  臺東: '臺東縣',
  澎湖: '澎湖縣',
  金門: '金門縣',
  連江: '連江縣',
} as const

export const ORG_POSTER_KEYWORDS = ['補習班', '學校', '學院', '大學', '高中', '職校'] as const

// 「主要內容是不是這個需求」填這些視為否
export const NO_VALUES = ['否', '不是', 'no', 'n', 'false', '0', 'x'] as const

// 「重複標記」填這些視為沒有重複(Muse 每週版填「無」)
export const NOT_DUPLICATE_VALUES = [...NO_VALUES, '無', '沒有', 'none', '-'] as const

// 「費用」填這些視為看不出來
// Muse 抓不到值時填的字(例如「摘要看不出來」「抓不到」):費用含這些就當看不出來
export const UNKNOWN_MARKERS = ['看不出來', '抓不到'] as const

export const FEE_UNKNOWN_VALUES = [
  '',
  '未提',
  '未知',
  '不明',
  '無',
  '-',
  '—',
  'n/a',
  'na',
  '私訊',
] as const

// 開頭一小段可以斷開的標點
export const EXCERPT_BREAK_CHARS = ['。', '！', '？', '!', '?', '，', ',', '；', ';'] as const
// 斷在這些標點時連標點一起留
export const EXCERPT_KEEP_CHARS = ['。', '！', '？', '!', '?'] as const

// 已下架、失效是營運者手動改的,匯入不改回來
export const LOCKED_STATUS = ['已下架', '失效'] as const
